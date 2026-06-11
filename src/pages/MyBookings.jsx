import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import AppointmentDetails from '../components/AppointmentDetails'
import ConfirmationModal from '../components/ConfirmationModal'
import { useAuth } from '../context/AuthContext'
import {
  SERVICE_NAME,
  formatDate,
  formatTime,
  isFutureAppointment,
} from '../lib/bookingHelpers'
import { supabase } from '../lib/supabase'

function MyBookings() {
  const { user, loading: authLoading } = useAuth()
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [cancelBooking, setCancelBooking] = useState(null)
  const [cancellingId, setCancellingId] = useState(null)

  const loadBookings = useCallback(async () => {
    if (!user) {
      setBookings([])
      setLoading(false)
      return
    }

    setLoading(true)
    setError('')

    const { data, error: queryError } = await supabase
      .from('bookings')
      .select('id, created_at, time_slots(start_time, end_time)')
      .eq('user_id', user.id)

    if (queryError) {
      setError(queryError.message)
      setBookings([])
    } else {
      const sorted = [...(data ?? [])].sort((a, b) => {
        const aStart = a.time_slots?.start_time ?? ''
        const bStart = b.time_slots?.start_time ?? ''
        return aStart.localeCompare(bStart)
      })
      setBookings(sorted)
    }

    setLoading(false)
  }, [user])

  useEffect(() => {
    if (authLoading) return
    loadBookings()
  }, [authLoading, loadBookings])

  async function handleConfirmCancel() {
    if (!cancelBooking) return

    setCancellingId(cancelBooking.id)
    setError('')

    const { error: deleteError } = await supabase
      .from('bookings')
      .delete()
      .eq('id', cancelBooking.id)

    setCancellingId(null)
    setCancelBooking(null)

    if (deleteError) {
      setError(deleteError.message)
      return
    }

    await loadBookings()
  }

  if (authLoading) {
    return (
      <div className="page">
        <h1>My Bookings</h1>
        <p>Loading…</p>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="page">
        <h1>My Bookings</h1>
        <p>
          Please log in to view your bookings. <Link to="/login">Go to login</Link>
        </p>
      </div>
    )
  }

  const isCancelling = cancellingId === cancelBooking?.id

  return (
    <div className="page">
      <h1>My Bookings</h1>
      <p>Your upcoming and past {SERVICE_NAME}s.</p>

      {error && <p className="form-message error">{error}</p>}

      {loading ? (
        <p>Loading your bookings…</p>
      ) : bookings.length === 0 ? (
        <p>You do not have any bookings yet.</p>
      ) : (
        <ul className="slot-list">
          {bookings.map((booking) => {
            const startTime = booking.time_slots?.start_time
            const endTime = booking.time_slots?.end_time
            const isFuture = startTime && isFutureAppointment(startTime)

            return (
              <li key={booking.id} className="slot-item">
                <div className="slot-details">
                  <span className="slot-date">
                    {startTime ? formatDate(startTime) : 'Unknown date'}
                  </span>
                  <span className="slot-time">
                    {startTime && endTime
                      ? `${formatTime(startTime)} – ${formatTime(endTime)}`
                      : 'Time unavailable'}
                  </span>
                  <span className={`slot-status ${isFuture ? 'upcoming' : 'past'}`}>
                    {isFuture ? 'Upcoming' : 'Past appointment'}
                  </span>
                </div>
                {isFuture ? (
                  <button
                    type="button"
                    className="slot-cancel-button"
                    onClick={() => setCancelBooking(booking)}
                    disabled={cancellingId === booking.id}
                  >
                    Cancel Appointment
                  </button>
                ) : (
                  <span className="slot-status past">Completed</span>
                )}
              </li>
            )
          })}
        </ul>
      )}

      {cancelBooking && (
        <ConfirmationModal
          title="Cancel Appointment"
          titleId="cancel-booking-title"
          message="Are you sure you want to cancel this appointment?"
          confirmText="Confirm Cancel"
          loadingText="Cancelling…"
          cancelText="Keep Appointment"
          onConfirm={handleConfirmCancel}
          onCancel={() => setCancelBooking(null)}
          loading={isCancelling}
          danger
        >
          <AppointmentDetails appointment={cancelBooking} combineTime />
        </ConfirmationModal>
      )}
    </div>
  )
}

export default MyBookings
