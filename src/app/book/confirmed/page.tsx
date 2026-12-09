import type { Metadata } from "next";
import Link from "next/link";
import { DateTime } from "luxon";
import { PageShell, PhotoBandWithHost } from "@/components/site";
import { STUDIO } from "@/lib/config";
import { formatMoney } from "@/lib/pricing";
import { store, type Booking } from "@/lib/store";
import { ClearSavedBooking } from "./clear";
import s from "./confirmed.module.css";

export const metadata: Metadata = { title: "You’re booked", robots: { index: false } };
export const dynamic = "force-dynamic";

async function find(params: { session_id?: string; ref?: string; t?: string }): Promise<Booking | null> {
  if (params.session_id) return store().bySession(params.session_id);
  if (params.t) {
    const b = await store().byCancelToken(params.t);
    return b && b.reference === params.ref ? b : null;
  }
  return null;
}

function gcalLink(b: Booking) {
  const f = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const p = new URLSearchParams({
    action: "TEMPLATE",
    text: `The Bakery studio (${b.reference})`,
    dates: `${f(b.starts_at)}/${f(b.ends_at)}`,
    details: `Booking ${b.reference}. A 30-minute reset follows your booking.`,
    location: "The Bakery, Barrio Logan, San Diego",
  });
  return `https://calendar.google.com/calendar/render?${p}`;
}

export default async function ConfirmedPage({ searchParams }: { searchParams: Promise<{ session_id?: string; ref?: string; t?: string }> }) {
  const params = await searchParams;
  const b = await find(params);

  if (!b) {
    return (
      <PageShell>
        <section className="wrap page-intro" style={{ paddingBottom: 160 }}>
          <p className="kicker">THE BAKERY / BOOKING</p>
          <h1 className="display-xl">We can’t find that booking.</h1>
          <p className="lead">If you paid, your confirmation email has everything. Otherwise, <Link href="/book">start a new booking</Link>.</p>
        </section>
      </PageShell>
    );
  }

  const start = DateTime.fromISO(b.starts_at, { zone: STUDIO.timezone });
  const end = DateTime.fromISO(b.ends_at, { zone: STUDIO.timezone });
  const pending = b.status === "pending";
  const failed = b.status === "expired" || b.status === "cancelled";

  return (
    <PageShell>
      {pending && <meta httpEquiv="refresh" content="3" />}
      <ClearSavedBooking />
      <div style={{ height: 78 }} />
      <hr className="divider" />
      <section className="wrap page-intro">
        <p className="kicker">THE BAKERY / {pending ? "CONFIRMING PAYMENT" : failed ? "BOOKING " + b.status.toUpperCase() : "BOOKING CONFIRMED"}</p>
        <div className="cols" style={{ alignItems: "end" }}>
          <h1 className="display-xl">{pending ? "One moment…" : failed ? `Booking ${b.status}.` : "You’re booked."}</h1>
          <p className="lead">
            {pending
              ? "We’re waiting for Stripe to confirm your payment. This page refreshes on its own."
              : failed
                ? "This booking isn’t active. If you were charged, a refund has been issued automatically."
                : `Payment went through and the studio is yours. Your receipt and booking details are on their way to ${b.email}.`}
          </p>
        </div>
      </section>

      {!pending && !failed && (
        <div className="wrap">
          <ol className={s.steps}>
            {["Date & time", "Add-ons", "Details & pay", "Confirmed"].map((n, i) => (
              <li key={n} className={i === 3 ? s.now : ""}>
                <span className="caps">{String(i + 1).padStart(2, "0")} / {i === 3 ? "now" : "done"}</span>
                <span>{n}</span>
              </li>
            ))}
          </ol>
        </div>
      )}

      <section className={`wrap ${s.body}`}>
        <div className={s.card}>
          <div className={s.cardTop}><span className="caps">BOOKING {b.reference}</span><span className="caps">{b.status === "confirmed" ? "PAID" : b.status.toUpperCase()}</span></div>
          <p className={s.date}>{start.toFormat("cccc, LLLL d")}</p>
          <p className="display-s" style={{ fontSize: 36 }}>{start.toFormat("h:mm a")} – {end.toFormat("h:mm a")} · {b.hours} hours</p>
          <hr />
          <dl className={s.rows}>
            <div><dt>Where</dt><dd>The Bakery, Barrio Logan, San Diego. Address TBD.</dd></div>
            <div><dt>Add-ons</dt><dd>{b.addons.map((a) => a.title).join(", ") || "None"}{b.requested_addons.length ? ` · Requested: ${b.requested_addons.map((a) => a.title).join(", ")}` : ""}</dd></div>
            <div><dt>Crew</dt><dd>{b.crew_size} {b.crew_size === 1 ? "person" : "people"} · {b.production_type}</dd></div>
            <div><dt>Paid</dt><dd>{formatMoney(b.total_cents)}</dd></div>
            <div><dt>Reset</dt><dd>30 minutes after your end time</dd></div>
          </dl>
        </div>
        {b.status === "confirmed" && (
          <div className={s.side}>
            <p className="caps">KEEP IT HANDY</p>
            <a className="action pink block" href={gcalLink(b)} target="_blank" rel="noreferrer"><span>Add to calendar</span><span className="arrow">↗</span></a>
            <a className="action outline block" href="https://maps.google.com/?q=Barrio+Logan+San+Diego" target="_blank" rel="noreferrer"><span>Get directions</span><span className="arrow">↗</span></a>
            <a className="action outline block" href={`mailto:${STUDIO.contactEmail}?subject=Booking ${b.reference}`}><span>Email the studio</span><span className="arrow">↗</span></a>
            <div className={s.cancel}>
              <p className="caps"><i /> NEED TO CANCEL?</p>
              <p className="body-r">Full refund until {start.minus({ hours: STUDIO.cancelWindowHours }).toFormat("ccc, LLL d 'at' h:mm a")}. After that, no refund. The cancel link is also in your confirmation email.</p>
              <Link className="textlink" href={`/book/cancel?token=${b.cancel_token}`}>Cancel this booking</Link>
            </div>
          </div>
        )}
      </section>

      {b.status === "confirmed" && (
        <section className={`wrap ${s.next}`}>
          <p className="caps">WHAT HAPPENS NEXT</p>
          <h2 className="display-l" style={{ marginTop: 12 }}>From booked to wrapped.</h2>
          <ol className={s.nextGrid}>
            <li><span className="numeral" style={{ fontSize: 72 }}>01.</span><h3 className="display-s">Check your inbox</h3><p className="muted body-r">Your receipt and booking details are there now. Keep the email: it has your cancel link.</p></li>
            <li><span className="numeral" style={{ fontSize: 72 }}>02.</span><h3 className="display-s">Arrival details</h3><p className="muted body-r">The day before, the studio sends door access, parking and load-in notes.</p></li>
            <li><span className="numeral" style={{ fontSize: 72 }}>03.</span><h3 className="display-s">Shoot, then reset</h3><p className="muted body-r">Arrive at {start.toFormat("h:mm a")} and wrap by {end.toFormat("h:mm a")} so the 30-minute reset can start on time.</p></li>
          </ol>
        </section>
      )}
      <PhotoBandWithHost />
    </PageShell>
  );
}
