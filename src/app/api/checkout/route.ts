import { NextResponse } from "next/server";
import { BookingError, checkoutSchema, startCheckout } from "@/lib/bookings";
import { PricingError } from "@/lib/pricing";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = checkoutSchema.safeParse(body);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    const field = String(first?.path?.[0] ?? "");
    const msg = field === "agreeTerms" || field === "agreeDamage" ? "Please agree to the studio rules and the damage terms." : `Please check ${field || "your details"}.`;
    return NextResponse.json({ error: msg, field }, { status: 400 });
  }
  try {
    const { url } = await startCheckout(parsed.data);
    return NextResponse.json({ url });
  } catch (err) {
    if (err instanceof BookingError) return NextResponse.json({ error: err.message }, { status: err.status });
    if (err instanceof PricingError) return NextResponse.json({ error: err.message }, { status: 400 });
    console.error("Checkout failed", err);
    return NextResponse.json({ error: "We couldn't start checkout. Please try again." }, { status: 500 });
  }
}
