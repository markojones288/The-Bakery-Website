import type { Metadata } from "next";
import { DateTime } from "luxon";
import { STUDIO } from "@/lib/config";
import { formatMoney } from "@/lib/pricing";
import { store } from "@/lib/store";
import { env, isDemo } from "@/lib/env";

export const metadata: Metadata = { title: "Bookings", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const bookings = await store().upcoming(DateTime.now().minus({ days: 1 }).toISO()!);
  const live = bookings.filter((b) => b.status !== "expired");
  const feed = env.calendarToken ? `${env.siteUrl}/api/calendar.ics?token=${env.calendarToken}` : null;

  return (
    <main className="wrap" style={{ padding: "48px var(--gutter) 96px", display: "grid", gap: 32 }}>
      <div>
        <p className="kicker">THE BAKERY / ADMIN{isDemo ? " (DEMO DATA)" : ""}</p>
        <h1 className="display-l" style={{ marginTop: 12 }}>Upcoming bookings</h1>
        <p className="small muted" style={{ marginTop: 12 }}>
          Payments and refunds are managed in the Stripe dashboard. {feed ? <>Calendar feed for PeerSpace: <code>{feed}</code></> : "Set CALENDAR_FEED_TOKEN to publish a calendar feed."}
        </p>
      </div>
      {live.length === 0 ? (
        <p className="lead">No upcoming bookings.</p>
      ) : (
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 15 }}>
            <thead>
              <tr style={{ textAlign: "left", borderBottom: "1px solid var(--ink)" }}>
                {["When", "Ref", "Status", "Guest", "Crew", "Add-ons", "Total", "Notes"].map((h) => (
                  <th key={h} className="caps" style={{ padding: "10px 12px 10px 0", fontWeight: 500 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {live.map((b) => {
                const s = DateTime.fromISO(b.starts_at, { zone: STUDIO.timezone });
                return (
                  <tr key={b.id} style={{ borderBottom: "1px solid var(--line)", verticalAlign: "top", opacity: b.status === "cancelled" ? 0.5 : 1 }}>
                    <td style={{ padding: "12px 12px 12px 0", whiteSpace: "nowrap" }}>{s.toFormat("ccc LLL d")}<br />{s.toFormat("h:mm a")} – {s.plus({ hours: b.hours }).toFormat("h:mm a")}</td>
                    <td style={{ padding: "12px 12px 12px 0" }}>{b.reference}</td>
                    <td style={{ padding: "12px 12px 12px 0" }}>{b.status}</td>
                    <td style={{ padding: "12px 12px 12px 0" }}>{b.name}{b.company ? ` (${b.company})` : ""}<br /><a href={`mailto:${b.email}`}>{b.email}</a><br />{b.phone}</td>
                    <td style={{ padding: "12px 12px 12px 0" }}>{b.crew_size} · {b.production_type}</td>
                    <td style={{ padding: "12px 12px 12px 0" }}>{[...b.addons.map((a) => a.title), ...b.requested_addons.map((a) => `${a.title} (requested)`)].join(", ") || "—"}</td>
                    <td style={{ padding: "12px 12px 12px 0" }}>{formatMoney(b.total_cents)}{b.refunded_cents ? <><br />refunded {formatMoney(b.refunded_cents)}</> : null}</td>
                    <td style={{ padding: "12px 0", maxWidth: 260 }}>{b.notes || "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
