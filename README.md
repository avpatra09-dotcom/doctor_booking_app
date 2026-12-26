# Doctor booking app

Patients book a 15-minute clinic slot (Mon–Sat, 9 am–5 pm, India time) from their phone.
Next.js + Supabase, deployed on Vercel. Project rules are in `CLAUDE.md`.

## Setup

1. Create a Supabase project. In **SQL Editor**, paste and run `supabase/migrations/0001_bookings.sql`.
2. Copy `.env.example` to `.env.local` and fill in `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`.
   Never commit `.env.local`.
3. `npm install`, then `npm run dev` and open http://localhost:3000.

## Checks

- `npm test`: slot/date rules (Vitest).
- `npm run race-test`: fires 10 bookings at the same slot at once. Exactly 1 must succeed.
- `npm run build`: production build.

## How double booking is prevented

The `bookings` table has `UNIQUE (slot_date, slot_time)`. Postgres rejects a second booking for the same
slot (error `23505`) no matter how the request arrives, and the app shows "someone just booked that time".

## Deploy (Vercel)

Import the GitHub repo in Vercel, then add `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` under
Settings → Environment Variables.
