import { SERVICE_NAME, formatDate, formatTime } from '../lib/bookingHelpers'

function getAppointmentTimes(appointment) {
  if (!appointment) return null

  const startTime = appointment.start_time ?? appointment.time_slots?.start_time
  const endTime = appointment.end_time ?? appointment.time_slots?.end_time

  if (!startTime || !endTime) return null

  return { startTime, endTime }
}

function AppointmentDetails({ appointment, combineTime = false }) {
  const times = getAppointmentTimes(appointment)
  if (!times) return null

  const { startTime, endTime } = times

  return (
    <dl className="modal-details">
      <div>
        <dt>Service</dt>
        <dd>{SERVICE_NAME}</dd>
      </div>
      <div>
        <dt>Date</dt>
        <dd>{formatDate(startTime)}</dd>
      </div>
      {combineTime ? (
        <div>
          <dt>Time</dt>
          <dd>
            {formatTime(startTime)} – {formatTime(endTime)}
          </dd>
        </div>
      ) : (
        <>
          <div>
            <dt>Start time</dt>
            <dd>{formatTime(startTime)}</dd>
          </div>
          <div>
            <dt>End time</dt>
            <dd>{formatTime(endTime)}</dd>
          </div>
        </>
      )}
    </dl>
  )
}

export default AppointmentDetails
