import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import {
  SERVICE_NAME,
  UPCOMING_BOOKING_MESSAGE,
  buildSuccessMessage,
  formatDate,
  formatTime,
  userHasUpcomingBooking,
} from '../lib/bookingHelpers'
import { supabase } from '../lib/supabase'

function Booking() {
  const { user } = useAuth()
  const [slots, setSlots] = useState([])
  const [loading, setLoading] = useState(true)
  const [hasUpcoming, setHasUpcoming] = useState(false)
  const [bookingSuccess, setBookingSuccess] = useState(false)
  const [confirmSlot, setConfirmSlot] = useState(null)
  const [bookingSlotId, setBookingSlotId] = useState(null)
  const [message, setMessage] = useState('')
  const [isError, setIsError] = useState(false)

  const loadAvailableSlots = useCallback(async () => {
    const { data, error } = await supabase.rpc('get_available_slots')

    if (error) {
      setIsError(true)
      setMessage(error.message)
      setSlots([])
      return false
    }

    setSlots(data ?? [])
    return true
  }, [])

  const initializePage = useCallback(async () => {
    setLoading(true)
    setIsError(false)

    if (!user) {
      setHasUpcoming(false)
      setSlots([])
      setLoading(false)
      return
    }

    try {
      const upcoming = await userHasUpcomingBooking(supabase, user.id)
      setHasUpcoming(upcoming)

      if (upcoming) {
        setIsError(true)
        setMessage(UPCOMING_BOOKING_MESSAGE)
        setSlots([])
        setLoading(false)
        return
      }

      await loadAvailableSlots()
    } catch (error) {
      setIsError(true)
      setMessage(error.message)
      setSlots([])
    }

    setLoading(false)
  }, [user, loadAvailableSlots])

  useEffect(() => {
    if (!bookingSuccess) {
      initializePage()
    }
  }, [initializePage, bookingSuccess])

  function openConfirmModal(slot) {
    setMessage('')
    setIsError(false)
    setConfirmSlot(slot)
  }

  function closeConfirmModal() {
    setConfirmSlot(null)
  }

  async function handleConfirmBooking() {
    if (!confirmSlot || !user) return

    setBookingSlotId(confirmSlot.id)
    setMessage('')
    setIsError(false)

    try {
      const upcoming = await userHasUpcomingBooking(supabase, user.id)
      if (upcoming) {
        setHasUpcoming(true)
        setIsError(true)
        setMessage(UPCOMING_BOOKING_MESSAGE)
        setConfirmSlot(null)
        setBookingSlotId(null)
        return
      }

      const { error } = await supabase.from('bookings').insert({
        user_id: user.id,
        time_slot_id: confirmSlot.id,
      })

      if (error) {
        setIsError(true)
        if (error.code === '23505') {
          setMessage('This slot was just booked. Please choose another slot.')
        } else if (error.message?.includes('upcoming appointment')) {
          setHasUpcoming(true)
          setMessage(UPCOMING_BOOKING_MESSAGE)
        } else {
          setMessage(error.message)
        }
        setConfirmSlot(null)
        setBookingSlotId(null)
        await loadAvailableSlots()
        return
      }

      let confirmationMessage = buildSuccessMessage(
        user.email,
        confirmSlot.start_time,
        confirmSlot.end_time,
      )

      try {
        const response = await fetch('/.netlify/functions/generate-confirmation', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            startTime: confirmSlot.start_time,
            endTime: confirmSlot.end_time,
            email: user.email,
          }),
        })

        if (response.ok) {
          const data = await response.json()
          if (
            data.message &&
            data.message !== 'Your booking is confirmed.'
          ) {
            confirmationMessage = data.message
          }
        }
      } catch {
        // Booking succeeded; custom message is used when the function is unavailable.
      }

      setConfirmSlot(null)
      setBookingSlotId(null)
      setBookingSuccess(true)
      setHasUpcoming(true)
      setIsError(false)
      setMessage(confirmationMessage)
      setSlots([])
    } catch (error) {
      setIsError(true)
      setMessage(error.message)
      setConfirmSlot(null)
      setBookingSlotId(null)
    }
  }

  async function handleBookAnother() {
    setBookingSuccess(false)
    setMessage('')
    setIsError(false)
    setLoading(true)

    if (!user) {
      setLoading(false)
      return
    }

    try {
      const upcoming = await userHasUpcomingBooking(supabase, user.id)
      setHasUpcoming(upcoming)

      if (upcoming) {
        setIsError(true)
        setMessage(UPCOMING_BOOKING_MESSAGE)
        setSlots([])
      } else {
        await loadAvailableSlots()
      }
    } catch (error) {
      setIsError(true)
      setMessage(error.message)
      setSlots([])
    }

    setLoading(false)
  }

  return (
    <div className="page">
      <h1>Book an Appointment</h1>

      {!bookingSuccess && !hasUpcoming && (
        <p>Choose an available time slot below.</p>
      )}

      {message && (
        <p className={`form-message ${isError ? 'error' : 'success'}`}>
          {message}
          {isError && message.includes('log in') && (
            <>
              {' '}
              <Link to="/login">Go to login</Link>
            </>
          )}
        </p>
      )}

      {bookingSuccess ? (
        <div className="booking-actions">
          <Link to="/my-bookings" className="action-button primary">
            View My Bookings
          </Link>
          <button
            type="button"
            className="action-button secondary"
            onClick={handleBookAnother}
          >
            Book Another Appointment
          </button>
        </div>
      ) : hasUpcoming && !loading ? (
        <div className="booking-actions">
          <Link to="/my-bookings" className="action-button primary">
            View My Bookings
          </Link>
        </div>
      ) : loading ? (
        <p>Loading available slots…</p>
      ) : !user ? (
        <p>
          Please log in to book a slot. <Link to="/login">Go to login</Link>
        </p>
      ) : slots.length > 0 ? (
        <ul className="slot-list">
          {slots.map((slot) => (
            <li key={slot.id} className="slot-item">
              <div className="slot-details">
                <span className="slot-date">{formatDate(slot.start_time)}</span>
                <span className="slot-time">
                  {formatTime(slot.start_time)} – {formatTime(slot.end_time)}
                </span>
              </div>
              <button
                type="button"
                className="slot-book-button"
                onClick={() => openConfirmModal(slot)}
                disabled={bookingSlotId === slot.id}
              >
                Book Appointment
              </button>
            </li>
          ))}
        </ul>
      ) : !isError ? (
        <p>No available slots right now.</p>
      ) : null}

      {confirmSlot && (
        <div className="modal-overlay" onClick={closeConfirmModal}>
          <div
            className="modal"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-booking-title"
          >
            <h2 id="confirm-booking-title">Confirm Booking</h2>
            <p>Are you sure you want to book this appointment?</p>
            <dl className="modal-details">
              <div>
                <dt>Service</dt>
                <dd>{SERVICE_NAME}</dd>
              </div>
              <div>
                <dt>Date</dt>
                <dd>{formatDate(confirmSlot.start_time)}</dd>
              </div>
              <div>
                <dt>Start time</dt>
                <dd>{formatTime(confirmSlot.start_time)}</dd>
              </div>
              <div>
                <dt>End time</dt>
                <dd>{formatTime(confirmSlot.end_time)}</dd>
              </div>
            </dl>
            <div className="modal-actions">
              <button
                type="button"
                className="action-button primary"
                onClick={handleConfirmBooking}
                disabled={bookingSlotId === confirmSlot.id}
              >
                {bookingSlotId === confirmSlot.id
                  ? 'Booking…'
                  : 'Confirm Booking'}
              </button>
              <button
                type="button"
                className="action-button secondary"
                onClick={closeConfirmModal}
                disabled={bookingSlotId === confirmSlot.id}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Booking
