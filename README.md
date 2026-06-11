# Booking System

A full-stack appointment booking app where users can sign up, log in, view available time slots, book one upcoming appointment, view their bookings, and cancel future appointments.

## Live Demo

Live URL: `https://aibookingsystem.netlify.app/login`

## Key Features

* User signup, login, and logout with Supabase Auth
* View globally available appointment slots
* Book an appointment with confirmation before submission
* Custom success message after booking
* View only the logged-in user's bookings
* Cancel future appointments
* Prevent two users from booking the same slot
* Prevent one user from holding multiple upcoming appointments
* Netlify serverless function for Claude-powered confirmation messages with fallback behavior
* Prompt log included to explain AI usage, design decisions, and tradeoffs

## Tech Stack

| Layer          | Technology                                           |
| -------------- | ---------------------------------------------------- |
| Frontend       | React, Vite, React Router                            |
| Auth           | Supabase Auth                                        |
| Database       | Supabase Postgres                                    |
| Backend Logic  | Supabase RLS, RPC, triggers                          |
| Serverless     | Netlify Functions                                    |
| AI Integration | Claude API through `ANTHROPIC_API_KEY` with fallback |

## Architecture

```text
Browser / React
  ├── Supabase Auth
  │     └── signup, login, session management
  ├── Supabase Postgres
  │     └── time_slots, bookings, RLS, RPC, triggers
  └── Netlify Function
        └── Claude confirmation message generation
```

## Database Structure

![Database structure diagram](docs/database-structure.png)

## Database Design

The schema is intentionally simple and focused on the core booking flow.

| Table        | Purpose                                 |
| ------------ | --------------------------------------- |
| `auth.users` | Managed by Supabase Auth                |
| `time_slots` | Stores appointment start and end times  |
| `bookings`   | Connects a user to a selected time slot |

I intentionally did not add a `services` table or `is_booked` column for the MVP. Availability is derived from the `bookings` table. A slot is available when no booking exists for that `time_slot_id`.

## Booking Rules

The app includes two levels of double-booking prevention:

1. **Slot-level protection**
   `UNIQUE(bookings.time_slot_id)` prevents two users from booking the same slot.

2. **User-level protection**
   A database trigger prevents one user from holding multiple upcoming appointments. Past appointments do not block future bookings.

## Supabase setup

Run these SQL scripts in the Supabase SQL Editor, in order:

1. `supabase/schema.sql`
2. `supabase/get_available_slots.sql`
3. `supabase/booking_rules.sql`

Then insert future rows into `time_slots` so users have slots to book.

## Local development

```bash
npm install
cp .env.example .env   # add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
npm run dev
```

| Variable | Required |
|----------|----------|
| `VITE_SUPABASE_URL` | Yes |
| `VITE_SUPABASE_ANON_KEY` | Yes |
| `ANTHROPIC_API_KEY` | No (Netlify Function only; optional for AI confirmation messages) |

## Project Structure

```text
src/
  components/     Navbar, AppointmentDetails, ConfirmationModal
  context/        AuthContext
  lib/            Supabase client and booking helpers
  pages/          Login, Signup, Booking, MyBookings

netlify/
  functions/      generate-confirmation.js

supabase/
  schema.sql
  get_available_slots.sql
  booking_rules.sql

docs/
  database-structure.png
```

## Tradeoffs and Future Improvements

Within the time-box, I prioritized a working and secure booking flow over extra features.

With more time, I would improve:

* UI polish and responsiveness
* More reusable components
* Stronger form validation
* Better loading and error states
* Automated tests
* Admin slot management
* Email/SMS reminders
* Natural-language booking with a chatbot

I did not implement the chatbot flow in the MVP because it would require more careful prompt engineering to ask follow-up questions, interpret dates and times, display valid available slots, and safely confirm the final booking.
