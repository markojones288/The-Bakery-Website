import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { DateTime } from "luxon";
import { PageShell } from "@/components/site";
import { STUDIO } from "@/lib/config";
import { formatMoney } from "@/lib/pricing";
import { store } from "@/lib/store";
import { BookingError, cancelBooking, cancellationTerms } from "@/lib/bookings";

export const metadata: Metadata = { title: "Cancel booking", robots: { index: false } };
export const dynamic = "force-dynamic";

async function cancelAction(formData: FormData) {
  "use server";
  const token = String(formData.get("token") || "");
  let error = "";
  try {
    await cancelBooking(token);
  } catch (err) {
    error = err instanceof BookingError ? err.message : "Something went wrong. Please email the studio.";
    if (!(err instanceof BookingError)) console.error(err);
  }
  redirect(`/book/cancel?token=${encodeURIComponent(token)}${error ? `&error=${encodeURIComponent(error)}` : ""}`);
}

export default async function CancelPage({ searchParams }: { searchParams: Promise<{ token?: string; error?: string }> }) {
  const { token = "", error } = await searchParams;
  const b = token ? await store().byCancelToken(token) : null;

  if (!b) {
    return (
      <PageShell>
        <section className="wrap page-intro" style={{ paddingBottom: 160 }}>
          <p className="kicker">THE BAKERY / CANCEL</p>
          <h1 className="display-xl">Booking not found.</h1>
          <p className="lead">Use the link in your confirmation email, or email {STUDIO.contactEmail}.</p>
        </section>
      </PageShell>
    );
  }

  const start = DateTime.fromISO(b.starts_at, { zone: STUDIO.timezone });
  const terms = cancellationTerms(b);
  const when = `${start.toFormat("cccc, LLLL d")}, ${start.toFormat("h:mm a")} – ${start.plus({ hours: b.hours }).toFormat("h:mm a")}`;

  return (
    <PageShell>
      <div style={{ height: 78 }} />
      <hr className="divider" />
      <section className="wrap page-intro" style={{ paddingBottom: 140, maxWidth: 1000, marginInline: 0 }}>
        <p className="kicker">THE BAKERY / CANCEL BOOKING {b.reference}</p>
        {b.status === "cancelled" ? (
          <>
            <h1 className="display-xl">Cancelled.</h1>
            <p className="lead">
              Your booking on {when} is cancelled.{" "}
              {b.refunded_cents ? `A refund of ${formatMoney(b.refunded_cents)} is on its way. It can take 5–10 days to show on your card.` : "No refund applied."}
            </p>
            <Link className="action pink" href="/book" style={{ justifySelf: "start" }}><span>Book another time</span><span className="arrow">↗</span></Link>
          </>
        ) : b.status !== "confirmed" || terms.started ? (
          <>
            <h1 className="display-xl">Can’t cancel online.</h1>
            <p className="lead">This booking isn’t active or has already started. Email {STUDIO.contactEmail} if you need help.</p>
          </>
        ) : (
          <>
            <h1 className="display-xl">Cancel your booking?</h1>
            <p className="lead">{when}. Paid {formatMoney(b.total_cents)}.</p>
            <p className={`notice ${terms.refundable ? "ok" : ""}`}>
              {terms.refundable
                ? `You’ll get a full refund of ${formatMoney(b.total_cents)}, because you’re cancelling at least 24 hours before your start time.`
                : "Your start time is less than 24 hours away, so this cancellation is not refundable."}
            </p>
            {error && <p className="notice error" role="alert">{error}</p>}
            <form action={cancelAction} style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
              <input type="hidden" name="token" value={token} />
              <button className="action dark"><span>Yes, cancel{terms.refundable ? " and refund" : ""}</span><span className="arrow">↗</span></button>
              <Link className="action outline" href={`/book/confirmed?ref=${b.reference}&t=${token}`}><span>Keep my booking</span><span className="arrow">←</span></Link>
            </form>
          </>
        )}
      </section>
    </PageShell>
  );
}
