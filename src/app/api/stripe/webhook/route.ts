import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { confirmBooking, stripe } from "@/lib/bookings";
import { env } from "@/lib/env";
import { store } from "@/lib/store";

export const dynamic = "force-dynamic";

/**
 * Stripe webhook. The ONLY place a paid booking becomes confirmed.
 * Subscribe to: checkout.session.completed, checkout.session.async_payment_succeeded, checkout.session.expired
 */
export async function POST(req: Request) {
  const s = stripe();
  if (!s || !env.stripeWebhookSecret) return NextResponse.json({ error: "Not configured" }, { status: 503 });

  const sig = req.headers.get("stripe-signature");
  const raw = await req.text();
  let event: Stripe.Event;
  try {
    event = s.webhooks.constructEvent(raw, sig ?? "", env.stripeWebhookSecret);
  } catch {
    return NextResponse.json({ error: "Bad signature" }, { status: 400 });
  }

  const session = event.data.object as Stripe.Checkout.Session;
  const bookingId = session.metadata?.booking_id || session.client_reference_id;
  if (!bookingId) return NextResponse.json({ received: true });

  const booking = await store().byId(bookingId);
  if (!booking) return NextResponse.json({ received: true });

  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded": {
      if (session.payment_status !== "paid") break;
      if (booking.status === "expired" || booking.status === "cancelled") {
        // Paid after the hold lapsed. Refund automatically rather than double-book.
        const pi = typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id;
        if (pi) await s.refunds.create({ payment_intent: pi, metadata: { booking_id: booking.id, reason: "hold_expired" } });
        console.warn(`Refunded late payment for expired booking ${booking.reference}`);
        break;
      }
      await confirmBooking(booking, {
        sessionId: session.id,
        paymentIntent: typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id ?? null,
      });
      break;
    }
    case "checkout.session.expired": {
      if (booking.status === "pending") await store().update(booking.id, { status: "expired" });
      break;
    }
  }
  return NextResponse.json({ received: true });
}
