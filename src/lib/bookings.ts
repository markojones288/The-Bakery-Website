import "server-only";
import Stripe from "stripe";
import { DateTime } from "luxon";
import { z } from "zod";
import { STUDIO, PRODUCTION_TYPES } from "./config";
import { canStart, holdFor, slotStart, type Hold } from "./availability";
import { quote } from "./pricing";
import { env, isDemo } from "./env";
import { store, newToken, SlotTakenError, type Booking } from "./store";
import { externalHolds } from "./ical";
import { sendCancellation, sendConfirmation } from "./email";

let stripeClient: Stripe | null = null;
export function stripe(): Stripe | null {
  if (!env.stripeSecret) return null;
  stripeClient ??= new Stripe(env.stripeSecret);
  return stripeClient;
}

/** Every reason a time is unavailable: bookings here plus anything blocked on PeerSpace. */
export async function allHolds(fromIso: string, toIso: string): Promise<Hold[]> {
  const [own, ext] = await Promise.all([store().holds(fromIso, toIso), externalHolds()]);
  return [...own, ...ext.filter((h) => h.start < toIso && h.end > fromIso)];
}

export const checkoutSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startHour: z.number().int().min(0).max(23),
  hours: z.number().int().min(STUDIO.minHours).max(STUDIO.maxHours),
  addons: z.array(z.string()).max(20),
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(200),
  phone: z.string().trim().min(7).max(40),
  company: z.string().trim().max(120).optional().default(""),
  productionType: z.enum(PRODUCTION_TYPES),
  crewSize: z.number().int().min(1).max(STUDIO.maxCrew),
  notes: z.string().trim().max(2000).optional().default(""),
  agreeTerms: z.literal(true),
  agreeDamage: z.literal(true),
});
export type CheckoutInput = z.infer<typeof checkoutSchema>;

export class BookingError extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}

/**
 * Creates a pending booking that holds the slot, then a Stripe Checkout Session for it.
 * Returns the URL to send the guest to. Price is always computed here, never trusted from the browser.
 */
export async function startCheckout(input: CheckoutInput): Promise<{ url: string; bookingId: string }> {
  const start = slotStart(input.date, input.startHour);
  const span = holdFor(start, input.hours);
  const q = quote(input.hours, input.addons);

  const holds = await allHolds(span.start!.toISO()!, span.end!.toISO()!);
  if (!canStart(start, input.hours, holds)) {
    throw new BookingError("That time is no longer available. Please pick another start time.", 409);
  }

  const expiresAt = DateTime.now().plus({ minutes: STUDIO.holdMinutes });
  let booking: Booking;
  try {
    booking = await store().createPending({
      reference: `BKR-${start.toFormat("MMdd")}-${Math.floor(1000 + Math.random() * 9000)}`,
      starts_at: start.toUTC().toISO()!,
      ends_at: start.plus({ hours: input.hours }).toUTC().toISO()!,
      hold_until: span.end!.toUTC().toISO()!,
      hours: input.hours,
      addons: q.addons.map((a) => ({ id: a.id, title: a.title, cents: a.cents! })),
      requested_addons: q.requested.map((a) => ({ id: a.id, title: a.title })),
      studio_cents: q.studioCents,
      discount_cents: q.discountCents,
      total_cents: q.totalCents,
      name: input.name,
      email: input.email.toLowerCase(),
      phone: input.phone,
      company: input.company || null,
      production_type: input.productionType,
      crew_size: input.crewSize,
      notes: input.notes || null,
      agreed_terms_at: new Date().toISOString(),
      expires_at: expiresAt.toUTC().toISO()!,
      cancel_token: newToken(),
    });
  } catch (err) {
    if (err instanceof SlotTakenError) throw new BookingError(err.message + " Please pick another start time.", 409);
    throw err;
  }

  const s = stripe();
  if (!s) {
    if (!isDemo) {
      await store().update(booking.id, { status: "expired" });
      throw new BookingError("Payments aren't set up yet. Please contact the studio to book.", 503);
    }
    // Demo mode: no payment provider. Confirm straight away so the flow can be tested.
    const confirmed = await confirmBooking(booking, { sessionId: `demo_${booking.id}`, paymentIntent: null });
    return { url: `/book/confirmed?ref=${confirmed.reference}&t=${confirmed.cancel_token}`, bookingId: booking.id };
  }

  const label = `${start.toFormat("ccc, LLL d")} · ${start.toFormat("h:mm a")}–${start.plus({ hours: input.hours }).toFormat("h:mm a")}`;
  const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = [
    {
      quantity: 1,
      price_data: {
        currency: "usd",
        unit_amount: q.studioCents - q.discountCents,
        product_data: {
          name: `Studio rental · ${input.hours} hrs`,
          description: label + (q.discountCents ? " · includes 10% off 8+ hours" : ""),
        },
      },
    },
    ...q.addons.map((a) => ({
      quantity: 1,
      price_data: { currency: "usd", unit_amount: a.cents!, product_data: { name: a.title } },
    })),
  ];

  try {
    const session = await s.checkout.sessions.create({
      mode: "payment",
      line_items: lineItems,
      customer_email: booking.email,
      client_reference_id: booking.id,
      metadata: { booking_id: booking.id, reference: booking.reference },
      // Save the card so damage can be charged later, as the guest agrees at checkout.
      customer_creation: "always",
      payment_intent_data: { setup_future_usage: "off_session", metadata: { booking_id: booking.id, reference: booking.reference } },
      expires_at: Math.floor(expiresAt.toSeconds()),
      success_url: `${env.siteUrl}/book/confirmed?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${env.siteUrl}/book?checkout=cancelled&booking=${booking.id}`,
    });
    await store().update(booking.id, { stripe_session_id: session.id });
    return { url: session.url!, bookingId: booking.id };
  } catch (err) {
    await store().update(booking.id, { status: "expired" });
    throw err;
  }
}

/** Marks a booking confirmed and sends emails. Safe to call twice (webhooks can repeat). */
export async function confirmBooking(b: Booking, pay: { sessionId: string; paymentIntent: string | null }): Promise<Booking> {
  if (b.status === "confirmed") return b;
  const updated = await store().update(b.id, {
    status: "confirmed",
    confirmed_at: new Date().toISOString(),
    stripe_session_id: pay.sessionId,
    stripe_payment_intent: pay.paymentIntent,
    expires_at: null,
  });
  await sendConfirmation(updated);
  return updated;
}

/** Releases a slot when the guest backs out of Stripe Checkout. */
export async function releaseCheckout(bookingId: string): Promise<void> {
  const b = await store().byId(bookingId);
  if (!b || b.status !== "pending") return;
  const s = stripe();
  if (s && b.stripe_session_id) {
    try {
      await s.checkout.sessions.expire(b.stripe_session_id);
    } catch {
      // Already completed or expired; the webhook decides.
      return;
    }
  }
  await store().update(b.id, { status: "expired" });
}

export function cancellationTerms(b: Booking, now = DateTime.now()) {
  const start = DateTime.fromISO(b.starts_at);
  const deadline = start.minus({ hours: STUDIO.cancelWindowHours });
  return { refundable: now < deadline, deadline, started: now >= start };
}

/** Cancels via the guest's emailed link. Full refund if 24+ hours before the start, otherwise none. */
export async function cancelBooking(token: string): Promise<Booking> {
  const b = await store().byCancelToken(token);
  if (!b) throw new BookingError("We couldn't find that booking.", 404);
  if (b.status === "cancelled") return b;
  if (b.status !== "confirmed") throw new BookingError("This booking isn't active.", 409);
  const terms = cancellationTerms(b);
  if (terms.started) throw new BookingError("This booking has already started.", 409);

  let refunded = 0;
  if (terms.refundable && b.total_cents > 0) {
    const s = stripe();
    if (s && b.stripe_payment_intent) {
      const refund = await s.refunds.create({ payment_intent: b.stripe_payment_intent, metadata: { booking_id: b.id } });
      refunded = refund.amount;
    } else if (isDemo) {
      refunded = b.total_cents;
    } else {
      throw new BookingError("We couldn't process the refund automatically. Please email the studio.", 500);
    }
  }
  const updated = await store().update(b.id, { status: "cancelled", cancelled_at: new Date().toISOString(), refunded_cents: refunded });
  await sendCancellation(updated);
  return updated;
}
