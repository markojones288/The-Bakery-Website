# The Bakery — website

Website and direct-booking system for The Bakery, a photo and video studio in Barrio Logan, San Diego.
Built from the Figma file "The Bakery (Website)".

- **Next.js 15** (App Router) on **Vercel**
- **Supabase** Postgres for bookings
- **Stripe Checkout** for payments (Stripe's hosted page, so card details never touch this site)
- **Resend** for confirmation and notification emails

## Run it locally

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # pricing + availability tests
```

With no keys set the site runs in **demo mode**: bookings are kept in memory, checkout skips Stripe
and emails are printed to the terminal. A yellow banner on /book says so. Demo mode turns off as soon
as `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are set.

## Going live: setup checklist

Copy `.env.example` to `.env.local` for local work, and add the same values in Vercel →
Project → Settings → Environment Variables.

1. **Supabase**: create a project. Open SQL Editor, paste `supabase/migrations/0001_bookings.sql`
   and run it. Copy Project URL → `SUPABASE_URL` and the `service_role` key → `SUPABASE_SERVICE_ROLE_KEY`.
   (The service-role key is secret. It only lives on the server.)
2. **Stripe**: Developers → API keys → secret key → `STRIPE_SECRET_KEY` (start with `sk_test_…`).
   Developers → Webhooks → Add endpoint `https://YOUR-DOMAIN/api/stripe/webhook`, events
   `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.expired`.
   Copy its signing secret → `STRIPE_WEBHOOK_SECRET`.
   For local testing: `stripe listen --forward-to localhost:3000/api/stripe/webhook`.
3. **Resend**: verify your sending domain, create an API key → `RESEND_API_KEY`.
   Set `EMAIL_FROM` (e.g. `The Bakery <bookings@yourdomain.com>`) and `STUDIO_EMAIL`.
4. **Admin**: set `ADMIN_PASSWORD`. The bookings list is at `/admin` (username `admin`).
5. **Calendar sync with PeerSpace**:
   - Set `CALENDAR_FEED_TOKEN` to a long random string. Import
     `https://YOUR-DOMAIN/api/calendar.ics?token=…` into PeerSpace (or Google Calendar).
   - If PeerSpace gives you an iCal export URL, put it in `PEERSPACE_ICAL_URL` so PeerSpace bookings block times here.
   - Not yet confirmed whether PeerSpace supports calendar import/export. Test before relying on it.
6. **Fonts**: put the licensed web fonts in `public/fonts/` with these exact names:
   `NeueHaasDisplay-Medium.woff2`, `Pangram-Regular.woff2`, `Pangram-Medium.woff2`,
   `PPNeueMontreal-Book.woff2`, `PPNeueMontreal-Medium.woff2`.
7. **Photos**: replace the placeholders in `public/images/` (same file names).
8. Set `NEXT_PUBLIC_SITE_URL` to the live domain, then switch Stripe to live keys when ready.

## How booking works

1. The guest picks a date, start time (hourly) and length (2–16 hours), then add-ons, then their details.
2. `POST /api/checkout` recalculates the price on the server (`src/lib/pricing.ts`), checks
   availability, and inserts a **pending** booking that holds the time for 30 minutes.
   A Postgres exclusion constraint refuses overlapping bookings, so two guests paying at the
   same moment can't both get the slot.
3. The guest pays on Stripe Checkout. The card is saved for possible damage charges, which the
   guest agrees to at checkout.
4. Stripe calls `/api/stripe/webhook`, which marks the booking **confirmed** and sends emails.
   The success page never confirms anything by itself.
5. If checkout is abandoned, the hold lapses after 30 minutes (or right away if the guest clicks back).
   If a payment somehow lands after the hold expired, it's refunded automatically.
6. Cancelling via the emailed link refunds in full if it's 24+ hours before the start; otherwise it's refused.

Every booking reserves a 30-minute cleaning reset after its end time.

## Where to change things

| What | File |
|---|---|
| Rates, minimums, discount, reset time, hold time, cancellation window | `src/lib/config.ts` (`STUDIO`) |
| Add-ons and their prices | `src/lib/config.ts` (`ADDONS`) |
| Studio rules shown at checkout | `src/lib/config.ts` (`STUDIO_RULES`) |
| Page copy, FAQ, nav | `src/content/site.ts` |
| Colors, type, buttons | `src/app/globals.css` |
| Email wording | `src/lib/email.ts` |

## Still TBD (shown as "TBD" on the site)

Studio address and parking, overtime terms, sales tax on add-ons (ask an accountant), social links,
real portfolio projects, and the Portfolio and Events pages, which had no Figma design.
