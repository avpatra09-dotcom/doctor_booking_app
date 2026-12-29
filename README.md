# Doctor booking app

Patients book a 15-minute clinic slot (Mon–Sat, 9 am–5 pm, India time) from their phone.
Next.js + Supabase, deployed on Vercel. Project rules are in `CLAUDE.md`.

## Setup

1. Create a Supabase project. In **SQL Editor**, paste and run `supabase/migrations/0001_bookings.sql`.
2. Copy `.env.example` to `.env.local` and fill in `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`.
   Never commit `.env.local`.
3. `npm install`, then `npm run dev` and open http://localhost:3000.

## Staff queue (`/staff`)

Staff sign in with email + password and see any day's bookings (Prev / Next / Today / calendar),
marking each Arrived / Done / No-show. "Forgot password?" emails a reset link.

1. In SQL Editor, run `supabase/migrations/0002_staff_queue.sql`.
2. Add `SUPABASE_PUBLISHABLE_KEY` to `.env.local`.
3. Authentication → URL Configuration: set Site URL, and add `<site>/staff/reset` to Redirect URLs
   (for local dev: `http://localhost:3001/staff/reset`).
   Authentication → Emails → Reset Password: make the link
   `{{ .RedirectTo }}?token_hash={{ .TokenHash }}&type=recovery`
   so reset links work on any device (the page asks for a tap on Continue before using the link).
4. For each staff member: Authentication → Users → Add user (set a password, auto-confirm), then
   `insert into public.staff (email) values ('their@email');`

Access is enforced by Row Level Security: only emails in `staff` can read bookings, and they can change only
the status columns.

## Checks

- `npm test`: slot/date rules (Vitest).
- `npm run race-test`: fires 10 bookings at the same slot at once. Exactly 1 must succeed.
- `npm run staff-access-test`: proves non-staff can't read bookings and staff can change only status.
- `npm run build`: production build.

## How double booking is prevented

The `bookings` table has `UNIQUE (slot_date, slot_time)`. Postgres rejects a second booking for the same
slot (error `23505`) no matter how the request arrives, and the app shows "someone just booked that time".

## Deploy (Vercel)

Import the GitHub repo in Vercel, then add `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` and
`SUPABASE_PUBLISHABLE_KEY` under Settings → Environment Variables. Add the Vercel URL's
`/staff/reset` to Supabase's Redirect URLs.
