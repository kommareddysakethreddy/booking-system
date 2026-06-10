# Booking System

A customer appointment booking app. Users sign up, log in, view available time slots, book one upcoming appointment, and manage bookings including cancellation.

## Stack

| Layer | Technology |
|-------|------------|
| Frontend | React + Vite + React Router |
| Auth | Supabase Auth (`auth.users`) |
| Database | Supabase Postgres |
| Serverless | Netlify Functions |
| AI (optional) | Claude API via `ANTHROPIC_API_KEY` |

## Architecture

```
Browser (React)
  ├── Supabase Auth     → signup, login, session
  ├── Supabase Postgres → time_slots, bookings (via RLS + RPC)
  └── Netlify Function  → Claude confirmation (server-side only)
```

**Pages**

- `/login`, `/signup` — authentication
- `/book` — view available slots and book
- `/my-bookings` — view and cancel future appointments

**Auth state**

`AuthContext` reads the Supabase session once and shares `user` across pages. Supabase Auth remains the source of truth.

## Database design

Intentionally simple — no `services` table, no `is_booked` column.

| Table | Purpose |
|-------|---------|
| `auth.users` | Managed by Supabase Auth |
| `time_slots` | Available appointment windows (`start_time`, `end_time`) |
| `bookings` | Links `user_id` → `time_slot_id` |

**Availability** is derived from `bookings`: a slot is available when no row exists with that `time_slot_id`.

**SQL scripts** (run in Supabase SQL Editor, in order):

1. `supabase/get_available_slots.sql` — RPC for globally accurate availability
2. `supabase/booking_rules.sql` — cancellation DELETE policy + one-upcoming trigger

## Supabase RLS

| Policy | Effect |
|--------|--------|
| Authenticated users can view `time_slots` | Anyone logged in sees slots |
| Users can view own `bookings` | My Bookings shows only your rows |
| Users can insert own `bookings` | `user_id` must match `auth.uid()` |
| Users can delete own future `bookings` | Cancel only before `start_time` |

`get_available_slots()` uses `SECURITY DEFINER` to check all bookings for availability without exposing other users' booking details.

## Double-booking prevention

Two independent protections:

1. **Slot-level** — `UNIQUE (bookings.time_slot_id)` prevents two users from booking the same slot.
2. **User-level** — `BEFORE INSERT` trigger blocks a user from holding more than one upcoming appointment. Past appointments do not block new bookings.

## Cancellation

- Future appointments show **Cancel Appointment** on My Bookings.
- Past appointments show **Completed** with no cancel option.
- Deleting a booking row makes the slot available again via `get_available_slots()`.

## Environment variables

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

| Variable | Where used | Required |
|----------|------------|----------|
| `VITE_SUPABASE_URL` | React app | Yes |
| `VITE_SUPABASE_ANON_KEY` | React app | Yes |
| `ANTHROPIC_API_KEY` | Netlify Function only | No |

**Security rules**

- Never commit `.env` (listed in `.gitignore`)
- Never prefix `ANTHROPIC_API_KEY` with `VITE_`
- Never hardcode secrets in source code

## Local development

```bash
npm install
npm run dev
```

`npm run dev` runs the Vite frontend only. Netlify Functions are not available at this URL.

### Testing Netlify Functions locally

```bash
npm install -g netlify-cli
netlify dev
```

Set `ANTHROPIC_API_KEY` in `.env` to test live Claude responses.

## Claude API confirmation

After a successful booking insert, the app POSTs to `/.netlify/functions/generate-confirmation`.

| Scenario | Success message shown |
|----------|----------------------|
| `ANTHROPIC_API_KEY` set and Claude responds | AI-generated confirmation |
| No API key configured | Custom message (`Hi Name, your Customer Service Appointment...`) |
| Function unreachable (local `npm run dev`) | Custom message |
| Claude API error | Function returns fallback; app shows custom message |

The booking insert always succeeds independently of the AI call.

## Deployment (Netlify)

1. Connect the repository to Netlify.
2. Build settings are in `netlify.toml`:
   - Build: `npm run build`
   - Publish: `dist`
   - Functions: `netlify/functions`
   - SPA redirect: all routes → `index.html` (React Router support)
3. Set environment variables in the Netlify dashboard:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `ANTHROPIC_API_KEY` (optional)

```bash
npm run build   # verify locally before deploy
```

## Project structure

```
src/
  components/     Navbar
  context/        AuthContext
  lib/            supabase client, booking helpers
  pages/          Login, Signup, Booking, MyBookings
netlify/
  functions/      generate-confirmation.js
supabase/         SQL scripts for Supabase setup
```

## Documentation

- `PROMPT_LOG.md` — interpretation, prompts, tradeoffs, and design decisions
- `PROJECT_PLAN.md` — original phased plan
