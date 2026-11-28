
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
  return token ? children : <Navigate to="/login" replace />
}

function AppContent() {
  const [token, setToken] = useState(
    localStorage.getItem('token') || ''
  )

  const navigate = useNavigate()

  const logout = () => {
    localStorage.removeItem('token')
    setToken('')
    navigate('/login')
  }

  return (
    <div className="app">
      <header className="navbar">
        <Link to={token ? '/dashboard' : '/login'}>
          <h1>PulseVote</h1>
        </Link>

        {token && (
          <nav>
            <Link to="/dashboard">Dashboard</Link>
            <Link to="/create-poll">Create Poll</Link>
            <Link to="/polls">Available Polls</Link>
            <button onClick={logout}>Logout</button>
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
                : <Login setToken={setToken} />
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

          {/* Public poll page - No login required */}
          <Route
            path="/public-poll/:id"
            element={<PublicPoll />}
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
