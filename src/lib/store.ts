import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { env, isDemo } from "./env";
import type { Hold } from "./availability";

export type BookingStatus = "pending" | "confirmed" | "cancelled" | "expired";

export interface Booking {
  id: string;
  reference: string;
  status: BookingStatus;
  starts_at: string;
  ends_at: string;
  hold_until: string;
  hours: number;
  addons: { id: string; title: string; cents: number }[];
  requested_addons: { id: string; title: string }[];
  studio_cents: number;
  discount_cents: number;
  total_cents: number;
  name: string;
  email: string;
  phone: string;
  company: string | null;
  production_type: string;
  crew_size: number;
  notes: string | null;
  agreed_terms_at: string;
  stripe_session_id: string | null;
  stripe_payment_intent: string | null;
  expires_at: string | null;
  cancel_token: string;
  refunded_cents: number;
  created_at: string;
  confirmed_at: string | null;
  cancelled_at: string | null;
}

export type NewBooking = Omit<
  Booking,
  "id" | "status" | "stripe_session_id" | "stripe_payment_intent" | "refunded_cents" | "created_at" | "confirmed_at" | "cancelled_at"
>;

export class SlotTakenError extends Error {
  constructor() {
    super("That time was just booked by someone else.");
  }
}

export interface BookingStore {
  /** Live holds (confirmed, plus pending that haven't lapsed) overlapping [from, to). */
  holds(from: string, to: string): Promise<Hold[]>;
  /** Inserts a pending booking. Throws SlotTakenError if it overlaps a live one. */
  createPending(b: NewBooking): Promise<Booking>;
  update(id: string, patch: Partial<Booking>): Promise<Booking>;
  byId(id: string): Promise<Booking | null>;
  bySession(sessionId: string): Promise<Booking | null>;
  byCancelToken(token: string): Promise<Booking | null>;
  upcoming(fromIso: string): Promise<Booking[]>;
  confirmedSince(fromIso: string): Promise<Booking[]>;
}

const LIVE = ["pending", "confirmed"];

function isLive(b: Booking, nowMs: number): boolean {
  if (b.status === "confirmed") return true;
  return b.status === "pending" && (!b.expires_at || Date.parse(b.expires_at) > nowMs);
}

// ---------------------------------------------------------------- Supabase

class SupabaseStore implements BookingStore {
  constructor(private db: SupabaseClient) {}

  private async expireStale() {
    await this.db
      .from("bookings")
      .update({ status: "expired" })
      .eq("status", "pending")
      .lt("expires_at", new Date().toISOString());
  }

  async holds(from: string, to: string): Promise<Hold[]> {
    const { data, error } = await this.db
      .from("bookings")
      .select("starts_at, hold_until, status, expires_at")
      .in("status", LIVE)
      .lt("starts_at", to)
      .gt("hold_until", from);
    if (error) throw error;
    const now = Date.now();
    return (data as Booking[]).filter((b) => isLive(b, now)).map((b) => ({ start: b.starts_at, end: b.hold_until }));
  }

  async createPending(b: NewBooking): Promise<Booking> {
    await this.expireStale();
    const { data, error } = await this.db.from("bookings").insert({ ...b, status: "pending" }).select().single();
    if (error) {
      if (error.code === "23P01") throw new SlotTakenError(); // exclusion constraint
      throw error;
    }
    return data as Booking;
  }

  async update(id: string, patch: Partial<Booking>): Promise<Booking> {
    const { data, error } = await this.db.from("bookings").update(patch).eq("id", id).select().single();
    if (error) throw error;
    return data as Booking;
  }

  private async one(col: string, val: string): Promise<Booking | null> {
    const { data, error } = await this.db.from("bookings").select().eq(col, val).maybeSingle();
    if (error) throw error;
    return (data as Booking) ?? null;
  }
  byId(id: string) { return this.one("id", id); }
  bySession(s: string) { return this.one("stripe_session_id", s); }
  byCancelToken(t: string) { return this.one("cancel_token", t); }

  async upcoming(fromIso: string): Promise<Booking[]> {
    const { data, error } = await this.db
      .from("bookings")
      .select()
      .in("status", ["confirmed", "pending", "cancelled"])
      .gte("hold_until", fromIso)
      .order("starts_at")
      .limit(200);
    if (error) throw error;
    return data as Booking[];
  }

  async confirmedSince(fromIso: string): Promise<Booking[]> {
    const { data, error } = await this.db
      .from("bookings")
      .select()
      .eq("status", "confirmed")
      .gte("hold_until", fromIso)
      .order("starts_at");
    if (error) throw error;
    return data as Booking[];
  }
}

// ---------------------------------------------------------------- Demo (in memory)

class MemoryStore implements BookingStore {
  private rows = new Map<string, Booking>();

  async holds(from: string, to: string): Promise<Hold[]> {
    const now = Date.now();
    return [...this.rows.values()]
      .filter((b) => isLive(b, now) && b.starts_at < to && b.hold_until > from)
      .map((b) => ({ start: b.starts_at, end: b.hold_until }));
  }

  async createPending(b: NewBooking): Promise<Booking> {
    const now = Date.now();
    const s = Date.parse(b.starts_at), e = Date.parse(b.hold_until);
    for (const r of this.rows.values()) {
      if (isLive(r, now) && Date.parse(r.starts_at) < e && Date.parse(r.hold_until) > s) throw new SlotTakenError();
    }
    const row: Booking = {
      ...b,
      id: crypto.randomUUID(),
      status: "pending",
      stripe_session_id: null,
      stripe_payment_intent: null,
      refunded_cents: 0,
      created_at: new Date().toISOString(),
      confirmed_at: null,
      cancelled_at: null,
    };
    this.rows.set(row.id, row);
    return row;
  }

  async update(id: string, patch: Partial<Booking>): Promise<Booking> {
    const row = this.rows.get(id);
    if (!row) throw new Error("Booking not found");
    const next = { ...row, ...patch };
    this.rows.set(id, next);
    return next;
  }

  async byId(id: string) { return this.rows.get(id) ?? null; }
  async bySession(s: string) { return [...this.rows.values()].find((b) => b.stripe_session_id === s) ?? null; }
  async byCancelToken(t: string) { return [...this.rows.values()].find((b) => b.cancel_token === t) ?? null; }
  async upcoming(fromIso: string) {
    return [...this.rows.values()].filter((b) => b.hold_until >= fromIso && b.status !== "expired").sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  }
  async confirmedSince(fromIso: string) {
    return (await this.upcoming(fromIso)).filter((b) => b.status === "confirmed");
  }
}

// Keep one instance across hot reloads in dev.
const g = globalThis as unknown as { __bakeryStore?: BookingStore };

export function store(): BookingStore {
  if (!g.__bakeryStore) {
    g.__bakeryStore = isDemo
      ? new MemoryStore()
      : new SupabaseStore(createClient(env.supabaseUrl, env.supabaseServiceKey, { auth: { persistSession: false } }));
  }
  return g.__bakeryStore;
}

export function newToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  return Buffer.from(bytes).toString("base64url");
}
