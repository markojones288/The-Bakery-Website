import { NextResponse } from "next/server";
import { DateTime } from "luxon";
import { STUDIO } from "@/lib/config";
import { dayStatus } from "@/lib/availability";
import { allHolds } from "@/lib/bookings";

export const dynamic = "force-dynamic";

/**
 * GET /api/availability?month=2026-12  → status of every day in the month
 * GET /api/availability?date=2026-12-18 → holds around that day (the browser works out valid start times)
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const month = url.searchParams.get("month");
  const date = url.searchParams.get("date");

  try {
    if (month && /^\d{4}-\d{2}$/.test(month)) {
      const first = DateTime.fromISO(`${month}-01`, { zone: STUDIO.timezone });
      if (!first.isValid) return NextResponse.json({ error: "Bad month" }, { status: 400 });
      const from = first.minus({ days: 1 });
      const to = first.plus({ months: 1, days: 1 });
      const holds = await allHolds(from.toISO()!, to.toISO()!);
      const days: Record<string, { status: string; startsLeft: number }> = {};
      for (let d = first; d < first.plus({ months: 1 }); d = d.plus({ days: 1 })) {
        days[d.toISODate()!] = dayStatus(d.toISODate()!, holds);
      }
      return NextResponse.json({ month, days }, { headers: { "Cache-Control": "no-store" } });
    }

    if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
      const day = DateTime.fromISO(date, { zone: STUDIO.timezone });
      if (!day.isValid) return NextResponse.json({ error: "Bad date" }, { status: 400 });
      // Look a day either side so bookings crossing midnight are counted.
      const holds = await allHolds(day.minus({ days: 1 }).toISO()!, day.plus({ days: 2 }).toISO()!);
      return NextResponse.json({ date, holds, now: DateTime.now().toISO() }, { headers: { "Cache-Control": "no-store" } });
    }
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Availability is unavailable right now." }, { status: 500 });
  }

  return NextResponse.json({ error: "Pass ?month=YYYY-MM or ?date=YYYY-MM-DD" }, { status: 400 });
}
