import { NextResponse } from "next/server";
import { releaseCheckout } from "@/lib/bookings";

export const dynamic = "force-dynamic";

/** Called when the guest comes back from Stripe without paying, so the slot frees up at once. */
export async function POST(req: Request) {
  const { bookingId } = (await req.json().catch(() => ({}))) as { bookingId?: string };
  if (!bookingId || !/^[0-9a-f-]{36}$/i.test(bookingId)) return NextResponse.json({ ok: false }, { status: 400 });
  await releaseCheckout(bookingId).catch((e) => console.error(e));
  return NextResponse.json({ ok: true });
}
