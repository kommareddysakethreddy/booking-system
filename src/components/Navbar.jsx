import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

function Navbar() {
  const navigate = useNavigate()
  const { user, signOut } = useAuth()

  async function handleLogout() {
    await signOut()
    navigate('/login')
  }

  return (
    <nav className="navbar">
      <Link to="/book" className="navbar-brand">
        Booking App
      </Link>
      <div className="navbar-right">
        {user ? (
          <span className="navbar-user">Signed in as {user.email}</span>
        ) : (
          <span className="navbar-user">Not signed in</span>
        )}
        <ul className="navbar-links">
          {!user && (
            <>
              <li>
                <NavLink to="/login">Login</NavLink>
              </li>
              <li>
                <NavLink to="/signup">Signup</NavLink>
              </li>
            </>
          )}
          <li>
            <NavLink to="/book">Book</NavLink>
          </li>
          <li>
            <NavLink to="/my-bookings">My Bookings</NavLink>
          </li>
          {user && (
            <li>
              <button type="button" className="navbar-button" onClick={handleLogout}>
                Logout
              </button>
            </li>
          )}
        </ul>
      </div>
    </nav>
  )
}

export default Navbar
