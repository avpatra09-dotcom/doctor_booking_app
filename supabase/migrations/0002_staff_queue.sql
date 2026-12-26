-- Version 2: staff see today's queue and mark each patient's status.
-- Run once in Supabase: SQL Editor -> New query -> paste -> Run.

-- 1. Status for each booking.
alter table public.bookings
  add column status text not null default 'booked'
    check (status in ('booked', 'arrived', 'done', 'no_show')),
  add column status_updated_at timestamptz;

-- 2. Who counts as staff. Emails are stored lower-case.
create table public.staff (
  email    text primary key check (email = lower(email)),
  added_at timestamptz not null default now()
);
alter table public.staff enable row level security;
revoke all on public.staff from anon, authenticated;  -- nobody reads this list directly

-- 3. "Is the signed-in user on the staff list?"
-- security definer so it can read public.staff even though users can't.
create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.staff s
    where s.email = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;
revoke execute on function public.is_staff() from public, anon;
grant execute on function public.is_staff() to authenticated;

-- 4. Row Level Security: signed-in staff may read bookings and change status.
-- Everyone else (public, signed-in non-staff) still gets nothing.
create policy "staff can read bookings"
  on public.bookings for select
  to authenticated
  using ((select public.is_staff()));

create policy "staff can update bookings"
  on public.bookings for update
  to authenticated
  using ((select public.is_staff()))
  with check ((select public.is_staff()));

-- 5. Column permissions: staff may change ONLY status fields, never names,
-- phones, dates or times. Insert/delete stay server-only (secret key).
revoke insert, update, delete, truncate on public.bookings from anon, authenticated;
grant update (status, status_updated_at) on public.bookings to authenticated;

-- 6. Make the API notice the changes now.
notify pgrst, 'reload schema';

-- 7. Add yourself as staff (replace with your real email, lower-case):
-- insert into public.staff (email) values ('you@example.com');
