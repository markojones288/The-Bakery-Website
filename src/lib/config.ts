/**
 * Business rules for The Bakery. Prices are in cents.
 * Change these values (not the code that uses them) to update the site.
 */
export const STUDIO = {
  name: "The Bakery",
  timezone: "America/Los_Angeles",
  hourlyCents: 9500,
  minHours: 2,
  maxHours: 16,
  /** Bookings of this many hours or more get the discount on studio time. */
  discountHours: 8,
  discountRate: 0.1,
  /** Cleaning reset held after every booking. */
  resetMinutes: 30,
  /** How long a started checkout holds the slot (Stripe's minimum is 30). */
  holdMinutes: 30,
  /** Full refund if cancelled at least this many hours before the start. */
  cancelWindowHours: 24,
  /** Earliest a booking can start, measured from now. */
  minLeadHours: 2,
  /** How far ahead guests can book. */
  maxAdvanceDays: 180,
  maxCrew: 20,
  /** Start times shown by default (24h clock). Overnight hours sit behind a toggle. */
  dayStartHour: 7,
  dayEndHour: 22,
  /** A day is "limited" when this many start times or fewer are left. */
  limitedThreshold: 3,
  contactEmail: "grant@thebakery.com",
  host: "Grant Baker",
} as const;

export type AddonGroup = "lighting" | "paper" | "request";

export interface Addon {
  id: string;
  group: AddonGroup;
  title: string;
  detail: string;
  /** null = price on request; not charged at checkout. */
  cents: number | null;
}

export const ADDONS: Addon[] = [
  { id: "amaran-660c", group: "lighting", title: "2 Amaran 660c RGB lights", detail: "Full-color LED pair with stands.", cents: 5500 },
  { id: "arri-skypanel", group: "lighting", title: "ARRI SkyPanel", detail: "Large soft LED panel.", cents: 4500 },
  { id: "strobes-600w", group: "lighting", title: "Kit of two 600W strobes", detail: "Stands and modifiers included.", cents: 2500 },
  { id: "strobes-200w", group: "lighting", title: "Kit of three 200W strobes", detail: "Compact kit for product and portrait.", cents: 2500 },
  { id: "seamless-paper", group: "paper", title: "Seamless paper backdrop", detail: "Pick a color from stock rolls on the day.", cents: 2500 },
  { id: "dlp-projector", group: "paper", title: "4K DLP projector", detail: "For projected backdrops and texture.", cents: 2500 },
  { id: "arri-fresnels", group: "request", title: "ARRI Fresnels 150–1000W", detail: "Price TBD. Tick to ask and the studio will confirm before your shoot.", cents: null },
];

export const INCLUDED_EQUIPMENT =
  "C-stands, combo stand, light stands, modifiers, umbrellas, tether station, camera stand, furniture and styling tools.";

export const PRODUCTION_TYPES = ["Photo", "Video", "Event", "Workshop", "Other"] as const;
export type ProductionType = (typeof PRODUCTION_TYPES)[number];

export const STUDIO_RULES: { title: string; text: string }[] = [
  { title: "Noise", text: "Not soundproof. Expect occasional street and neighbor noise." },
  { title: "Climate", text: "No AC. Fans are available; summer days can run warm." },
  { title: "Reset", text: "A 30-minute cleaning reset follows every booking. Leave the space as you found it." },
  { title: "Overtime", text: "Overtime terms — TBD." },
];
