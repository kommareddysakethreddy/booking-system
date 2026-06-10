import { Navigate, Route, Routes } from 'react-router-dom'
import Navbar from './components/Navbar'
import Booking from './pages/Booking'
import Login from './pages/Login'
import MyBookings from './pages/MyBookings'
import Signup from './pages/Signup'
import './App.css'

function App() {
  return (
    <>
      <Navbar />
      <main className="main-content">
        <Routes>
          <Route path="/" element={<Navigate to="/book" replace />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/book" element={<Booking />} />
          <Route path="/booking" element={<Booking />} />
          <Route path="/my-bookings" element={<MyBookings />} />
        </Routes>
      </main>
    </>
  )
}

export default App
