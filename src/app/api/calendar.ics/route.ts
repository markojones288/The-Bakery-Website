import { DateTime } from "luxon";
import { env } from "@/lib/env";
import { bookingsToIcal } from "@/lib/ical";
import { store } from "@/lib/store";

export const dynamic = "force-dynamic";

/** iCal feed of confirmed direct bookings. Give this URL (with ?token=) to PeerSpace's calendar import. */
export async function GET(req: Request) {
  const token = new URL(req.url).searchParams.get("token");
  if (!env.calendarToken || token !== env.calendarToken) return new Response("Not found", { status: 404 });
  const bookings = await store().confirmedSince(DateTime.now().minus({ days: 7 }).toISO()!);
  return new Response(bookingsToIcal(bookings), {
    headers: { "Content-Type": "text/calendar; charset=utf-8", "Cache-Control": "no-store" },
  });
}
