import "server-only";
import { env } from "./env";
import type { Hold } from "./availability";
import type { Booking } from "./store";

/** Minimal iCal reader: enough for the DTSTART/DTEND pairs a booking platform exports. */
export function parseIcal(text: string): Hold[] {
  const unfolded = text.replace(/\r?\n[ \t]/g, "");
  const holds: Hold[] = [];
  for (const block of unfolded.split("BEGIN:VEVENT").slice(1)) {
    const start = readDate(block, "DTSTART");
    const end = readDate(block, "DTEND");
    if (start && end && end > start) holds.push({ start: start.toISOString(), end: end.toISOString() });
  }
  return holds;
}

function readDate(block: string, key: string): Date | null {
  const m = block.match(new RegExp(`^${key}(;[^:\\r\\n]*)?:([0-9TZ]+)`, "m"));
  if (!m) return null;
  const v = m[2];
  const params = m[1] || "";
  const y = +v.slice(0, 4), mo = +v.slice(4, 6) - 1, d = +v.slice(6, 8);
  if (v.length === 8) {
    // All-day event: block the whole local day.
    return new Date(Date.UTC(y, mo, d, 8));
  }
  const h = +v.slice(9, 11), mi = +v.slice(11, 13), s = +v.slice(13, 15);
  if (v.endsWith("Z")) return new Date(Date.UTC(y, mo, d, h, mi, s));
  // Floating or TZID time: treat as studio-local (Los Angeles). Offset approximated via Intl.
  const tz = /TZID=([^;:]+)/.exec(params)?.[1] || "America/Los_Angeles";
  const guess = new Date(Date.UTC(y, mo, d, h, mi, s));
  const local = new Date(guess.toLocaleString("en-US", { timeZone: tz }));
  const utc = new Date(guess.toLocaleString("en-US", { timeZone: "UTC" }));
  return new Date(guess.getTime() - (local.getTime() - utc.getTime()));
}

let cache: { at: number; holds: Hold[] } | null = null;

/** Times blocked on PeerSpace, if its calendar URL is configured. Cached for 10 minutes. */
export async function externalHolds(): Promise<Hold[]> {
  if (!env.peerspaceIcal) return [];
  if (cache && Date.now() - cache.at < 10 * 60_000) return cache.holds;
  try {
    const res = await fetch(env.peerspaceIcal, { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const holds = parseIcal(await res.text());
    cache = { at: Date.now(), holds };
    return holds;
  } catch (err) {
    console.error("PeerSpace calendar fetch failed", err);
    return cache?.holds ?? [];
  }
}

const stamp = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

/** Feed of confirmed bookings (with reset time) for PeerSpace or Google Calendar to import. */
export function bookingsToIcal(bookings: Booking[]): string {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//The Bakery//Bookings//EN",
    "CALSCALE:GREGORIAN",
    "X-WR-CALNAME:The Bakery — direct bookings",
  ];
  for (const b of bookings) {
    lines.push(
      "BEGIN:VEVENT",
      `UID:${b.id}@thebakery`,
      `DTSTAMP:${stamp(b.created_at)}`,
      `DTSTART:${stamp(b.starts_at)}`,
      `DTEND:${stamp(b.hold_until)}`,
      `SUMMARY:Booked (${b.reference})`,
      "TRANSP:OPAQUE",
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return lines.join("\r\n") + "\r\n";
}
