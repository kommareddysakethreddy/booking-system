export const SERVICE_NAME = 'Customer Service Appointment'

export const UPCOMING_BOOKING_MESSAGE =
  'You already have an upcoming appointment. Please cancel it before booking another one.'

export function formatDate(isoString) {
  return new Date(isoString).toLocaleDateString(undefined, {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

export function formatTime(isoString) {
  return new Date(isoString).toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  })
}

function getOrdinalSuffix(day) {
  if (day >= 11 && day <= 13) return 'th'
  switch (day % 10) {
    case 1:
      return 'st'
    case 2:
      return 'nd'
    case 3:
      return 'rd'
    default:
      return 'th'
  }
}

export function formatDateShort(isoString) {
  const date = new Date(isoString)
  const month = date.toLocaleDateString(undefined, { month: 'long' })
  const day = date.getDate()
  return `${month} ${day}${getOrdinalSuffix(day)}`
}

export function getDisplayName(email) {
  if (!email) return 'there'
  const name = email.split('@')[0]
  return name.charAt(0).toUpperCase() + name.slice(1)
}

export function buildSuccessMessage(email, startTime, endTime) {
  const name = getDisplayName(email)
  const date = formatDateShort(startTime)
  const start = formatTime(startTime)
  const end = formatTime(endTime)
  return `Hi ${name}, your ${SERVICE_NAME} has been booked successfully for ${date} from ${start} to ${end}.`
}

export function isFutureAppointment(startTime) {
  return new Date(startTime) > new Date()
}

export async function userHasUpcomingBooking(supabase, userId) {
  const { data, error } = await supabase
    .from('bookings')
    .select('id, time_slots(start_time)')
    .eq('user_id', userId)

  if (error) throw error

  return (data ?? []).some(
    (booking) =>
      booking.time_slots?.start_time &&
      isFutureAppointment(booking.time_slots.start_time),
  )
}
