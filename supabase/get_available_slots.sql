-- Run after schema.sql in the Supabase SQL Editor.
-- Returns future time slots with no matching booking (globally accurate availability).

CREATE OR REPLACE FUNCTION public.get_available_slots()
RETURNS TABLE (
  id uuid,
  start_time timestamptz,
  end_time timestamptz,
  created_at timestamptz
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT ts.id, ts.start_time, ts.end_time, ts.created_at
  FROM public.time_slots ts
  WHERE ts.start_time >= now()
    AND NOT EXISTS (
      SELECT 1
      FROM public.bookings b
      WHERE b.time_slot_id = ts.id
    )
  ORDER BY ts.start_time;
$$;

GRANT EXECUTE ON FUNCTION public.get_available_slots() TO authenticated;
