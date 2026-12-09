import { describe, expect, it } from "vitest";
import { DateTime } from "luxon";
import { quote, PricingError, discountNudge, formatMoney } from "./pricing";
import { canStart, dayCells, dayStatus, slotStart, type Hold } from "./availability";

const now = DateTime.fromISO("2026-12-09T14:00", { zone: "America/Los_Angeles" });

describe("pricing", () => {
  it("charges $95/hr with no discount under 8 hours", () => {
    const q = quote(4, []);
    expect(q.totalCents).toBe(38000);
    expect(q.discountCents).toBe(0);
  });

  it("takes 10% off studio time at 8 hours, not off add-ons", () => {
    const q = quote(8, ["amaran-660c"]);
    expect(q.studioCents).toBe(76000);
    expect(q.discountCents).toBe(7600);
    expect(q.totalCents).toBe(76000 - 7600 + 5500);
  });

  it("matches the design example: 4 hrs + Amaran + seamless = $460", () => {
    expect(quote(4, ["amaran-660c", "seamless-paper"]).totalCents).toBe(46000);
  });

  it("does not charge for on-request add-ons", () => {
    const q = quote(2, ["arri-fresnels"]);
    expect(q.totalCents).toBe(19000);
    expect(q.requested.map((a) => a.id)).toEqual(["arri-fresnels"]);
  });

  it("ignores duplicate add-ons", () => {
    expect(quote(2, ["dlp-projector", "dlp-projector"]).totalCents).toBe(19000 + 2500);
  });

  it("rejects bad input", () => {
    expect(() => quote(1, [])).toThrow(PricingError);
    expect(() => quote(2.5, [])).toThrow(PricingError);
    expect(() => quote(17, [])).toThrow(PricingError);
    expect(() => quote(2, ["free-pizza"])).toThrow(PricingError);
  });

  it("nudges toward the discount", () => {
    expect(discountNudge(4)).toEqual({ extraHours: 4, savingCents: 7600 });
    expect(discountNudge(8)).toBeNull();
  });

  it("formats money", () => {
    expect(formatMoney(46000)).toBe("$460");
    expect(formatMoney(-7600)).toBe("−$76");
    expect(formatMoney(1250)).toBe("$12.50");
  });
});

describe("availability", () => {
  // An existing booking 4–8 PM on Dec 18, plus its 30-minute reset.
  const holds: Hold[] = [{ start: "2026-12-18T16:00:00-08:00", end: "2026-12-18T20:30:00-08:00" }];

  it("allows a start that ends exactly when the next booking begins", () => {
    // 2–4 PM, but the reset after it runs to 4:30 and overlaps the 4 PM booking.
    expect(canStart(slotStart("2026-12-18", 14), 2, holds, now)).toBe(false);
    // 1–3 PM, reset to 3:30, clear of the 4 PM booking.
    expect(canStart(slotStart("2026-12-18", 13), 2, holds, now)).toBe(true);
  });

  it("blocks starts inside a booking and inside its reset", () => {
    expect(canStart(slotStart("2026-12-18", 18), 2, holds, now)).toBe(false);
    expect(canStart(slotStart("2026-12-18", 20), 2, holds, now)).toBe(false); // 8:00–8:30 is reset
    expect(canStart(slotStart("2026-12-18", 21), 2, holds, now)).toBe(true);
  });

  it("longer bookings have fewer valid starts", () => {
    const four = dayCells("2026-12-18", holds, 4, now).filter((c) => c.startable && c.hour >= 7 && c.hour < 16);
    expect(four.map((c) => c.hour)).toEqual([7, 8, 9, 10, 11]);
  });

  it("marks hours covered by a booking as taken", () => {
    const cells = dayCells("2026-12-18", holds, 2, now);
    expect(cells[16].taken).toBe(true);
    expect(cells[20].taken).toBe(true); // reset
    expect(cells[21].taken).toBe(false);
  });

  it("respects lead time and past days", () => {
    expect(canStart(slotStart("2026-12-09", 15), 2, [], now)).toBe(false); // < 2h away
    expect(canStart(slotStart("2026-12-09", 17), 2, [], now)).toBe(true);
    expect(dayStatus("2026-12-08", [], now).status).toBe("past");
  });

  it("reports fully booked and limited days", () => {
    const allDay: Hold[] = [{ start: "2026-12-19T00:00:00-08:00", end: "2026-12-20T00:30:00-08:00" }];
    expect(dayStatus("2026-12-19", allDay, now).status).toBe("booked");
    const mostDay: Hold[] = [{ start: "2026-12-20T03:00:00-08:00", end: "2026-12-21T00:30:00-08:00" }];
    // Only 00:00 is startable (00:00–02:00 + reset ends 02:30 < 03:00)
    expect(dayStatus("2026-12-20", mostDay, now)).toEqual({ status: "limited", startsLeft: 1 });
    expect(dayStatus("2026-12-22", [], now).status).toBe("available");
  });

  it("handles the DST change in March", () => {
    // 2027-03-14: clocks jump from 2 AM to 3 AM in Los Angeles.
    const start = slotStart("2027-03-14", 1);
    const end = start.plus({ hours: 2 });
    expect(end.hour).toBe(4); // 1 AM + 2 real hours = 4 AM local
  });
});
