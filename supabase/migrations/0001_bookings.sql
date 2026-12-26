-- Version 1: patient bookings.
-- Run this once in the Supabase dashboard: SQL Editor -> New query -> paste -> Run.
--
-- slot_date and slot_time are clinic local time (India, IST).

create table public.bookings (
  id           uuid primary key default gen_random_uuid(),
  slot_date    date not null,
  slot_time    time not null,
  patient_name text not null check (char_length(trim(patient_name)) between 1 and 100),
  phone        text not null check (phone ~ '^\+?[0-9]{10,15}$'),
  created_at   timestamptz not null default now(),

  -- The double-booking guard. Postgres rejects a second row for the same
  -- date + time, even if two requests arrive at the same moment.
  constraint one_booking_per_slot unique (slot_date, slot_time),

  -- Slots start 09:00 ... 16:45 (the last one ends at 17:00).
  constraint within_hours check (slot_time between time '09:00' and time '16:45'),

  -- Only on the 15-minute grid: :00, :15, :30, :45.
  constraint on_15_min_grid check (
    extract(minute from slot_time)::int % 15 = 0
    and extract(second from slot_time) = 0
  ),

  -- Clinic is closed on Sundays (ISO day 7).
  constraint not_sunday check (extract(isodow from slot_date) <> 7)
);

-- Row Level Security on, with no policies: the public (anon) key can neither
-- read nor write this table. Only the server, using the secret key, can.
alter table public.bookings enable row level security;
