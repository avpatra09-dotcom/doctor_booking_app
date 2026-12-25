# Clinic Booking App

## Stack
- Next.js (frontend + server routes)
- Supabase (Postgres database + auth)
- Deployed on Vercel

## What the app does
- Patients book appointment slots from their phone.
- Staff see today's queue.

## Rules

### 1. No double booking, enforced in the database
- Two people must never get the same slot.
- Enforce this in the database (for example a unique constraint or an exclusion constraint), not only in the UI.
- UI checks are only for a friendly message. The database is the source of truth and must reject a second booking for a slot even if the UI is bypassed or two requests arrive at the same moment.

### 2. Mobile first
- Design for phone screens first, then scale up to tablet and desktop.
- Buttons and tap targets must be big (at least 44x44 px).
- Text must be easy to read (body text at least 16px, good contrast).

### 3. No secrets in code
- Never put passwords, API keys, tokens or connection strings in the code or commit them to git.
- All secrets go in `.env` (`.env.local` for local dev) and in Vercel's environment variables for deploys.
- `.env*` files must be in `.gitignore`. Commit only a `.env.example` with empty placeholder values.

### 4. Plan first, then wait for a yes
- Before building any feature, show a short plan and wait for the user to say "yes".
- Do not write feature code until the plan is approved.

### 5. Explain trade-offs
- Before making a technical choice, give the trade-off in one line first, then go ahead with it.
- Example: "Postgres exclusion constraint: rock-solid against double booking, but harder to change later than an app-level check."
