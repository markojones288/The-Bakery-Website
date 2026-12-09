import { DateTime, Interval } from "luxon";
import { STUDIO } from "./config";

/** A span of time the studio is unavailable. `end` already includes any reset time. */
export interface Hold {
  start: string; // ISO
  end: string; // ISO
}

export type DayStatus = "past" | "available" | "limited" | "booked" | "closed";

export function zoned(iso: string): DateTime {
  return DateTime.fromISO(iso, { zone: STUDIO.timezone });
}

/** Start of a given hour on a local calendar date, in studio time. Handles DST. */
export function slotStart(date: string, hour: number): DateTime {
  return DateTime.fromISO(date, { zone: STUDIO.timezone }).startOf("day").set({ hour });
}

/** The time the booking itself occupies plus the reset after it. */
export function holdFor(start: DateTime, hours: number): Interval {
  return Interval.fromDateTimes(start, start.plus({ hours, minutes: STUDIO.resetMinutes }));
}

function overlaps(a: Interval, holds: Hold[]): boolean {
  return holds.some((h) => a.overlaps(Interval.fromDateTimes(zoned(h.start), zoned(h.end))));
}

export function earliestStart(now: DateTime = DateTime.now()): DateTime {
  return now.setZone(STUDIO.timezone).plus({ hours: STUDIO.minLeadHours });
}

export function latestStart(now: DateTime = DateTime.now()): DateTime {
  return now.setZone(STUDIO.timezone).plus({ days: STUDIO.maxAdvanceDays }).endOf("day");
}

/** Can a booking of `hours` start here? Checks lead time, advance limit and every hold. */
export function canStart(start: DateTime, hours: number, holds: Hold[], now: DateTime = DateTime.now()): boolean {
  if (!start.isValid) return false;
  if (start < earliestStart(now) || start > latestStart(now)) return false;
  return !overlaps(holdFor(start, hours), holds);
}

export interface HourCell {
  hour: number;
  label: string;
  /** Some booking or reset covers part of this hour. */
  taken: boolean;
  /** A minimum-length booking can start here. */
  startable: boolean;
}

/** Hour-by-hour view of one day, used to draw the start-time grid. */
export function dayCells(date: string, holds: Hold[], hours: number, now: DateTime = DateTime.now()): HourCell[] {
  const cells: HourCell[] = [];
  for (let hour = 0; hour < 24; hour++) {
    const start = slotStart(date, hour);
    const hourSpan = Interval.fromDateTimes(start, start.plus({ hours: 1 }));
    cells.push({
      hour,
      label: start.toFormat("h:mm a"),
      taken: overlaps(hourSpan, holds),
      startable: canStart(start, hours, holds, now),
    });
  }
  return cells;
}

/** Month-view status for one day, based on minimum-length start times left. */
export function dayStatus(date: string, holds: Hold[], now: DateTime = DateTime.now()): { status: DayStatus; startsLeft: number } {
  const day = DateTime.fromISO(date, { zone: STUDIO.timezone });
  const today = now.setZone(STUDIO.timezone).startOf("day");
  if (day < today) return { status: "past", startsLeft: 0 };
  if (day > latestStart(now)) return { status: "closed", startsLeft: 0 };
  let startsLeft = 0;
  for (let hour = 0; hour < 24; hour++) {
    if (canStart(slotStart(date, hour), STUDIO.minHours, holds, now)) startsLeft++;
  }
  if (startsLeft === 0) return { status: day.hasSame(today, "day") ? "past" : "booked", startsLeft };
  if (startsLeft <= STUDIO.limitedThreshold) return { status: "limited", startsLeft };
  return { status: "available", startsLeft };
}

export function formatRange(start: DateTime, hours: number): string {
  const end = start.plus({ hours });
  return `${start.toFormat("h:mm a")} – ${end.toFormat("h:mm a")}`;
}
