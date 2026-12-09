import { ADDONS, STUDIO, type Addon } from "./config";

export interface QuoteLine {
  label: string;
  cents: number;
}

export interface Quote {
  hours: number;
  studioCents: number;
  discountCents: number;
  addons: Addon[];
  /** Add-ons that are on request (no price yet). */
  requested: Addon[];
  lines: QuoteLine[];
  totalCents: number;
}

export class PricingError extends Error {}

export function isValidHours(hours: number): boolean {
  return Number.isInteger(hours) && hours >= STUDIO.minHours && hours <= STUDIO.maxHours;
}

/** The single source of truth for what a booking costs. Runs on the server for checkout. */
export function quote(hours: number, addonIds: string[]): Quote {
  if (!isValidHours(hours)) {
    throw new PricingError(`Bookings are ${STUDIO.minHours} to ${STUDIO.maxHours} whole hours.`);
  }
  const unique = [...new Set(addonIds)];
  const chosen: Addon[] = [];
  for (const id of unique) {
    const addon = ADDONS.find((a) => a.id === id);
    if (!addon) throw new PricingError(`Unknown add-on: ${id}`);
    chosen.push(addon);
  }
  const priced = chosen.filter((a) => a.cents !== null);
  const requested = chosen.filter((a) => a.cents === null);

  const studioCents = hours * STUDIO.hourlyCents;
  const discountCents = hours >= STUDIO.discountHours ? Math.round(studioCents * STUDIO.discountRate) : 0;

  const lines: QuoteLine[] = [
    { label: `Studio · ${hours} hrs × ${formatMoney(STUDIO.hourlyCents)}`, cents: studioCents },
  ];
  if (discountCents) lines.push({ label: `${Math.round(STUDIO.discountRate * 100)}% off ${STUDIO.discountHours}+ hours`, cents: -discountCents });
  for (const a of priced) lines.push({ label: a.title, cents: a.cents! });

  const totalCents = studioCents - discountCents + priced.reduce((s, a) => s + a.cents!, 0);
  return { hours, studioCents, discountCents, addons: priced, requested, lines, totalCents };
}

/** What the guest would save by booking up to the discount threshold. */
export function discountNudge(hours: number): { extraHours: number; savingCents: number } | null {
  if (hours >= STUDIO.discountHours) return null;
  const extraHours = STUDIO.discountHours - hours;
  const savingCents = Math.round(STUDIO.discountHours * STUDIO.hourlyCents * STUDIO.discountRate);
  return { extraHours, savingCents };
}

export function formatMoney(cents: number): string {
  const sign = cents < 0 ? "−" : "";
  const abs = Math.abs(cents);
  const dollars = abs / 100;
  return sign + "$" + (abs % 100 === 0 ? dollars.toFixed(0) : dollars.toFixed(2));
}
