import "server-only";
import { Resend } from "resend";
import { DateTime } from "luxon";
import { env } from "./env";
import { STUDIO } from "./config";
import { formatMoney } from "./pricing";
import type { Booking } from "./store";

async function send(to: string, subject: string, html: string, replyTo?: string) {
  if (!env.resendKey) {
    console.info(`[email skipped — no RESEND_API_KEY] to=${to} subject="${subject}"`);
    return;
  }
  const resend = new Resend(env.resendKey);
  const { error } = await resend.emails.send({ from: env.emailFrom, to, subject, html, replyTo });
  if (error) console.error("Email failed", error);
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function when(b: Booking) {
  const s = DateTime.fromISO(b.starts_at, { zone: STUDIO.timezone });
  const e = DateTime.fromISO(b.ends_at, { zone: STUDIO.timezone });
  return {
    date: s.toFormat("cccc, LLLL d"),
    time: `${s.toFormat("h:mm a")} – ${e.toFormat("h:mm a")}`,
    cancelBy: s.minus({ hours: STUDIO.cancelWindowHours }).toFormat("ccc, LLL d 'at' h:mm a"),
  };
}

function layout(title: string, body: string) {
  return `<!doctype html><html><body style="margin:0;background:#f5f7eb;font-family:Helvetica,Arial,sans-serif;color:#323232">
<div style="max-width:560px;margin:0 auto;padding:32px 24px">
<p style="font-size:12px;letter-spacing:.05em;margin:0 0 24px">THE BAKERY / SAN DIEGO</p>
<h1 style="font-size:36px;line-height:1;letter-spacing:-.03em;margin:0 0 24px">${title}</h1>
${body}
<p style="font-size:13px;color:#53564e;margin-top:40px">The Bakery · Barrio Logan, San Diego · ${esc(STUDIO.contactEmail)}</p>
</div></body></html>`;
}

function details(b: Booking) {
  const w = when(b);
  const rows: [string, string][] = [
    ["Booking", b.reference],
    ["Date", w.date],
    ["Time", w.time],
    ["Add-ons", b.addons.map((a) => a.title).join(", ") || "None"],
    ...(b.requested_addons.length ? [["Requested", b.requested_addons.map((a) => a.title).join(", ")] as [string, string]] : []),
    ["Crew", `${b.crew_size} · ${b.production_type}`],
    ["Paid", formatMoney(b.total_cents)],
  ];
  return `<table style="width:100%;border-collapse:collapse;font-size:15px;background:#52b382;border:1px solid #323232">
${rows.map(([k, v]) => `<tr><td style="padding:10px 16px;font-weight:600;width:110px;vertical-align:top">${k}</td><td style="padding:10px 16px">${esc(v)}</td></tr>`).join("")}
</table>`;
}

export async function sendConfirmation(b: Booking) {
  const w = when(b);
  const cancelUrl = `${env.siteUrl}/book/cancel?token=${b.cancel_token}`;
  await send(
    b.email,
    `You're booked: ${w.date}, ${w.time}`,
    layout(
      "You’re booked.",
      `<p style="font-size:17px;line-height:1.4">Thanks, ${esc(b.name.split(" ")[0])}. The studio is yours. Here are your details.</p>
${details(b)}
<p style="font-size:15px;line-height:1.4;margin-top:24px">A 30-minute cleaning reset follows your booking, so please wrap on time. Arrival details (door access, parking, load-in) come the day before.</p>
<p style="font-size:15px;line-height:1.4"><strong>Need to cancel?</strong> Full refund until ${w.cancelBy}. After that, no refund.<br>
<a href="${cancelUrl}" style="color:#323232">Cancel this booking</a></p>`,
    ),
    env.studioEmail,
  );
  await send(
    env.studioEmail,
    `New booking ${b.reference}: ${w.date}, ${w.time}`,
    layout(
      "New booking.",
      `${details(b)}
<p style="font-size:15px;line-height:1.5;margin-top:24px">${esc(b.name)}${b.company ? ` (${esc(b.company)})` : ""}<br>${esc(b.email)} · ${esc(b.phone)}</p>
${b.notes ? `<p style="font-size:15px;line-height:1.5"><strong>Notes:</strong> ${esc(b.notes)}</p>` : ""}`,
    ),
    b.email,
  );
}

export async function sendCancellation(b: Booking) {
  const w = when(b);
  const refund = b.refunded_cents ? `A refund of ${formatMoney(b.refunded_cents)} is on its way to your card. It can take 5–10 days to appear.` : "No refund applies.";
  await send(b.email, `Booking cancelled: ${w.date}`, layout("Booking cancelled.", `<p style="font-size:17px;line-height:1.4">Your booking ${b.reference} on ${w.date}, ${w.time} is cancelled. ${refund}</p>`));
  await send(env.studioEmail, `Cancelled ${b.reference}: ${w.date}`, layout("Booking cancelled.", `${details(b)}<p>Refunded: ${formatMoney(b.refunded_cents)}</p>`));
}

export async function sendContact(m: { name: string; email: string; phone?: string; date?: string; message: string }) {
  await send(
    env.studioEmail,
    `Inquiry from ${m.name}`,
    layout(
      "New inquiry.",
      `<p style="font-size:15px;line-height:1.5">${esc(m.name)} · ${esc(m.email)}${m.phone ? ` · ${esc(m.phone)}` : ""}${m.date ? `<br>Preferred date: ${esc(m.date)}` : ""}</p>
<p style="font-size:16px;line-height:1.5;white-space:pre-wrap">${esc(m.message)}</p>`,
    ),
    m.email,
  );
}
