-- Run after schema.sql and get_available_slots.sql in the Supabase SQL Editor.
-- Adds cancellation policy and one-upcoming-appointment-per-user protection.

-- A. Users can delete only their own future bookings
DROP POLICY IF EXISTS "Users can delete own future bookings" ON public.bookings;

CREATE POLICY "Users can delete own future bookings"
  ON public.bookings
  FOR DELETE
  TO authenticated
  USING (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1
      FROM public.time_slots ts
      WHERE ts.id = time_slot_id
        AND ts.start_time > now()
    )
  );

-- B. Prevent multiple upcoming bookings per user
CREATE OR REPLACE FUNCTION public.check_one_upcoming_booking()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM public.bookings b
    JOIN public.time_slots ts ON ts.id = b.time_slot_id
    WHERE b.user_id = NEW.user_id
      AND ts.start_time > now()
  ) THEN
    RAISE EXCEPTION 'You already have an upcoming appointment.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS enforce_one_upcoming_booking ON public.bookings;

CREATE TRIGGER enforce_one_upcoming_booking
  BEFORE INSERT ON public.bookings
  FOR EACH ROW
  EXECUTE FUNCTION public.check_one_upcoming_booking();
