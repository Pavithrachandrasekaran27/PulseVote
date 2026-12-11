
import { useState } from 'react'
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Link,
  NavLink,
  useNavigate,
  useLocation
} from 'react-router-dom'

import Login from './pages/Login'
import Register from './pages/Register'
import ForgotPassword from './pages/ForgotPassword'
import ResetPassword from './pages/ResetPassword'
import Dashboard from './pages/Dashboard'
import CreatePoll from './pages/CreatePoll'
import AvailablePolls from './pages/AvailablePolls'
import PublicPoll from './pages/PublicPoll'

import './App.css'

function ProtectedRoute({ token, children }) {
  if (!token) {
    return <Navigate to="/login" replace />
  }

  return children
}

function AppContent() {
  const [token, setToken] = useState(
    sessionStorage.getItem('token') || ''
  )

  const [userName, setUserName] = useState(
    sessionStorage.getItem('userName') || ''
  )

  const navigate = useNavigate()
  const location = useLocation()

  const handleLogout = () => {
    sessionStorage.removeItem('token')
    sessionStorage.removeItem('userName')

    setToken('')
    setUserName('')

    navigate('/login', { replace: true })
  }

  const navLinkClass = ({ isActive }) =>
    `nav-link${isActive ? ' active' : ''}`

  return (
    <div className="app">
      <header className="navbar">
        <Link
          to={token ? '/dashboard' : '/login'}
          className="navbar-brand"
        >
          <span className="brand-icon">P</span>
          <span className="brand-name">PulseVote</span>
        </Link>

        {token && (
          <nav className="navbar-nav">
            <div className="nav-links">
              <NavLink to="/dashboard" className={navLinkClass}>
                Dashboard
              </NavLink>

              <NavLink to="/create-poll" className={navLinkClass}>
                Create Poll
              </NavLink>

              <NavLink to="/polls" className={navLinkClass}>
                Available Polls
              </NavLink>
            </div>

            <div className="nav-user">
              <span className="header-username">
                Hello, {userName || 'User'}!
              </span>

              <button
                type="button"
                className="logout-button"
                onClick={handleLogout}
              >
                Logout
              </button>
            </div>
          </nav>
        )}
      </header>

      <main className="container">
        <Routes>
          <Route
            path="/"
            element={
              <Navigate
                to={token ? '/dashboard' : '/login'}
                replace
              />
            }
          />

          <Route
            path="/login"
            element={
              token
                ? (
                  <Navigate
                    to={location.state?.from || '/dashboard'}
                    replace
                  />
                )
                : (
                  <Login
                    setToken={setToken}
                    setUserName={setUserName}
                  />
                )
            }
          />

          <Route
            path="/register"
            element={
              token
                ? <Navigate to="/dashboard" replace />
                : <Register />
            }
          />

          <Route
            path="/forgot-password"
            element={<ForgotPassword />}
          />

          <Route
            path="/reset-password"
            element={<ResetPassword />}
          />

          <Route
            path="/dashboard"
            element={
              <ProtectedRoute token={token}>
                <Dashboard />
              </ProtectedRoute>
            }
          />

          <Route
            path="/create-poll"
            element={
              <ProtectedRoute token={token}>
                <CreatePoll token={token} />
              </ProtectedRoute>
            }
          />

          <Route
            path="/polls"
            element={
              <ProtectedRoute token={token}>
                <AvailablePolls token={token} />
              </ProtectedRoute>
            }
          />

          <Route
            path="/public-poll/:id"
            element={<PublicPoll token={token} />}
          />

          <Route
            path="*"
            element={
              <Navigate
                to={token ? '/dashboard' : '/login'}
                replace
              />
            }
          />
        </Routes>
      </main>
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  )
}
