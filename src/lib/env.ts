import "server-only";

export const env = {
  siteUrl: (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, ""),
  stripeSecret: process.env.STRIPE_SECRET_KEY || "",
  stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET || "",
  supabaseUrl: process.env.SUPABASE_URL || "",
  supabaseServiceKey: process.env.SUPABASE_SERVICE_ROLE_KEY || "",
  resendKey: process.env.RESEND_API_KEY || "",
  emailFrom: process.env.EMAIL_FROM || "The Bakery <onboarding@resend.dev>",
  studioEmail: process.env.STUDIO_EMAIL || "grant@thebakery.com",
  adminPassword: process.env.ADMIN_PASSWORD || "",
  calendarToken: process.env.CALENDAR_FEED_TOKEN || "",
  peerspaceIcal: process.env.PEERSPACE_ICAL_URL || "",
};

/**
 * Demo mode: no database configured. Bookings live in memory and checkout skips Stripe,
 * so the whole flow can be clicked through locally. Never on in production.
 */
export const isDemo = !env.supabaseUrl || !env.supabaseServiceKey;

export function assertProductionReady() {
  if (process.env.NODE_ENV === "production" && process.env.VERCEL_ENV === "production") {
    const missing = [
      ["STRIPE_SECRET_KEY", env.stripeSecret],
      ["STRIPE_WEBHOOK_SECRET", env.stripeWebhookSecret],
      ["SUPABASE_URL", env.supabaseUrl],
      ["SUPABASE_SERVICE_ROLE_KEY", env.supabaseServiceKey],
    ].filter(([, v]) => !v).map(([k]) => k);
    if (missing.length) throw new Error(`Missing environment variables: ${missing.join(", ")}`);
  }
}
