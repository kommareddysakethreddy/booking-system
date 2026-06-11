import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import AppointmentDetails from '../components/AppointmentDetails'
import ConfirmationModal from '../components/ConfirmationModal'
import { useAuth } from '../context/AuthContext'
import {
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
  const [status, setStatus] = useState('loading')
  const [confirmSlot, setConfirmSlot] = useState(null)
  const [bookingSlotId, setBookingSlotId] = useState(null)
  const [message, setMessage] = useState(null)
  const statusRef = useRef(status)

  useEffect(() => {
    statusRef.current = status
  }, [status])

  const refreshBookingPage = useCallback(async () => {
    setStatus('loading')

    if (!user) {
      setSlots([])
      setStatus('ready')
      return
    }

    try {
      const upcoming = await userHasUpcomingBooking(supabase, user.id)

      if (upcoming) {
        setSlots([])
        setStatus('has-upcoming')
        setMessage({ type: 'error', text: UPCOMING_BOOKING_MESSAGE })
        return
      }

      const { data, error } = await supabase.rpc('get_available_slots')

      if (error) {
        setSlots([])
        setStatus('error')
        setMessage({ type: 'error', text: error.message })
        return
      }

      setSlots(data ?? [])
      setStatus('ready')
    } catch (error) {
      setSlots([])
      setStatus('error')
      setMessage({ type: 'error', text: error.message })
    }
  }, [user])

  const reloadAvailableSlots = useCallback(async () => {
    const { data, error } = await supabase.rpc('get_available_slots')

    if (error) {
      setStatus('error')
      setMessage({ type: 'error', text: error.message })
      setSlots([])
      return
    }

    setSlots(data ?? [])
    setStatus('ready')
  }, [])

  useEffect(() => {
    if (statusRef.current === 'success') return
    refreshBookingPage()
  }, [refreshBookingPage])

  function openConfirmModal(slot) {
    setMessage(null)
    setConfirmSlot(slot)
  }

  function closeConfirmModal() {
    setConfirmSlot(null)
  }

  async function handleConfirmBooking() {
    if (!confirmSlot || !user) return

    setBookingSlotId(confirmSlot.id)
    setMessage(null)

    try {
      const upcoming = await userHasUpcomingBooking(supabase, user.id)
      if (upcoming) {
        setStatus('has-upcoming')
        setMessage({ type: 'error', text: UPCOMING_BOOKING_MESSAGE })
        setConfirmSlot(null)
        setBookingSlotId(null)
        return
      }

      const { error } = await supabase.from('bookings').insert({
        user_id: user.id,
        time_slot_id: confirmSlot.id,
      })

      if (error) {
        if (error.code === '23505') {
          setMessage({
            type: 'error',
            text: 'This slot was just booked. Please choose another slot.',
          })
        } else if (error.message?.includes('upcoming appointment')) {
          setStatus('has-upcoming')
          setMessage({ type: 'error', text: UPCOMING_BOOKING_MESSAGE })
        } else {
          setMessage({ type: 'error', text: error.message })
        }
        setConfirmSlot(null)
        setBookingSlotId(null)
        await reloadAvailableSlots()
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
      setStatus('success')
      setMessage({ type: 'success', text: confirmationMessage })
      setSlots([])
    } catch (error) {
      setMessage({ type: 'error', text: error.message })
      setConfirmSlot(null)
      setBookingSlotId(null)
    }
  }

  async function handleBookAnother() {
    setMessage(null)
    await refreshBookingPage()
  }

  const isBooking = bookingSlotId === confirmSlot?.id

  return (
    <div className="page">
      <h1>Book an Appointment</h1>

      {status === 'ready' && user && (
        <p>Choose an available time slot below.</p>
      )}

      {message && (
        <p className={`form-message ${message.type === 'error' ? 'error' : 'success'}`}>
          {message.text}
          {message.type === 'error' && message.text.includes('log in') && (
            <>
              {' '}
              <Link to="/login">Go to login</Link>
            </>
          )}
        </p>
      )}

      {status === 'success' ? (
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
      ) : status === 'has-upcoming' ? (
        <div className="booking-actions">
          <Link to="/my-bookings" className="action-button primary">
            View My Bookings
          </Link>
        </div>
      ) : status === 'loading' ? (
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
      ) : status !== 'error' ? (
        <p>No available slots right now.</p>
      ) : null}

      {confirmSlot && (
        <ConfirmationModal
          title="Confirm Booking"
          titleId="confirm-booking-title"
          message="Are you sure you want to book this appointment?"
          confirmText="Confirm Booking"
          loadingText="Booking…"
          cancelText="Cancel"
          onConfirm={handleConfirmBooking}
          onCancel={closeConfirmModal}
          loading={isBooking}
        >
          <AppointmentDetails appointment={confirmSlot} />
        </ConfirmationModal>
      )}
    </div>
  )
}

export default Booking
