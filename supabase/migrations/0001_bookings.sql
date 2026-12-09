-- The Bakery: bookings table.
-- Run this once in Supabase → SQL Editor (or with `supabase db push`).

create extension if not exists btree_gist;

create table if not exists public.bookings (
  id               uuid primary key default gen_random_uuid(),
  reference        text not null unique,
  status           text not null check (status in ('pending', 'confirmed', 'cancelled', 'expired')),

  starts_at        timestamptz not null,
  ends_at          timestamptz not null,
  -- Booking time plus the 30-minute cleaning reset. This is what can't overlap.
  hold_until       timestamptz not null,
  hours            integer not null check (hours between 2 and 16),

  addons           jsonb not null default '[]'::jsonb,   -- [{id, title, cents}]
  requested_addons jsonb not null default '[]'::jsonb,   -- on-request items, no charge
  studio_cents     integer not null,
  discount_cents   integer not null default 0,
  total_cents      integer not null,

  name             text not null,
  email            text not null,
  phone            text not null,
  company          text,
  production_type  text not null,
  crew_size        integer not null check (crew_size between 1 and 20),
  notes            text,
  agreed_terms_at  timestamptz not null,

  stripe_session_id     text unique,
  stripe_payment_intent text,
  expires_at       timestamptz,             -- when a pending hold lapses
  cancel_token     text not null unique,
  refunded_cents   integer not null default 0,

  created_at       timestamptz not null default now(),
  confirmed_at     timestamptz,
  cancelled_at     timestamptz,

  check (ends_at > starts_at),
  check (hold_until >= ends_at)
);

-- The database itself refuses two live bookings whose time (plus reset) overlaps,
-- even if two people pay at the same moment.
alter table public.bookings drop constraint if exists bookings_no_overlap;
alter table public.bookings add constraint bookings_no_overlap
  exclude using gist (tstzrange(starts_at, hold_until, '[)') with &&)
  where (status in ('pending', 'confirmed'));

create index if not exists bookings_starts_at_idx on public.bookings (starts_at);
create index if not exists bookings_status_idx on public.bookings (status);

-- Only the server (service-role key) touches this table. No public access.
alter table public.bookings enable row level security;
