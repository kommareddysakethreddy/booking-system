-- Run first in the Supabase SQL Editor.
-- Creates tables, constraints, and base RLS policies for the booking app.

CREATE TABLE public.time_slots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  start_time timestamptz NOT NULL,
  end_time timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT time_slots_end_after_start CHECK (end_time > start_time)
);

CREATE TABLE public.bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  time_slot_id uuid NOT NULL REFERENCES public.time_slots (id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT bookings_one_booking_per_slot UNIQUE (time_slot_id)
);

CREATE INDEX bookings_user_id_idx ON public.bookings (user_id);
CREATE INDEX time_slots_start_time_idx ON public.time_slots (start_time);

ALTER TABLE public.time_slots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view time_slots"
  ON public.time_slots
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can view own bookings"
  ON public.bookings
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own bookings"
  ON public.bookings
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Example seed data (optional — adjust times before running):
-- INSERT INTO public.time_slots (start_time, end_time) VALUES
--   (now() + interval '1 day', now() + interval '1 day 1 hour'),
--   (now() + interval '2 days', now() + interval '2 days 1 hour');
