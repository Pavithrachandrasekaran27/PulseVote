
import { useState } from 'react'
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Link,
  useNavigate
} from 'react-router-dom'

import Login from './pages/Login'
import Register from './pages/Register'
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

  const handleLogout = () => {
    sessionStorage.removeItem('token')
    sessionStorage.removeItem('userName')

    setToken('')
    setUserName('')

    navigate('/login', { replace: true })
  }

  return (
    <div className="app">
      <header className="navbar">
        <Link
          to={token ? '/dashboard' : '/login'}
          className="navbar-brand"
          style={{ textDecoration: 'none' }}
        >
          <h1>PulseVote</h1>
        </Link>

        {token && (
          <nav>
            <span className="header-username">
              Hello, {userName || 'User'}!
            </span>

            <Link to="/dashboard">Dashboard</Link>
            <Link to="/create-poll">Create Poll</Link>
            <Link to="/polls">Available Polls</Link>

            <button type="button" onClick={handleLogout}>
              Logout
            </button>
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
                ? <Navigate to="/dashboard" replace />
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
