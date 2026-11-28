
import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { API_URL } from '../config'

export default function Login({ setToken }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const navigate = useNavigate()
  const location = useLocation()

  const handleLogin = async (e) => {
    e.preventDefault()
    setMessage('')

    try {
      const response = await fetch(`${API_URL}/api/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      })

      const data = await response.json()

      if (!response.ok) {
        setMessage(data.error || 'Login failed')
        return
      }

      if (!data.token) {
        setMessage('Token not received from server')
        return
      }

      localStorage.setItem('token', data.token)
      setToken(data.token)
      navigate('/dashboard')
    } catch {
      setMessage('Unable to connect to server')
    }
  }

  return (
    <div className="auth-box">
      <h2>Login</h2>
      <p>Welcome back to PulseVote</p>

      {location.state?.registered && (
        <p className="success">Registration successful! Please login.</p>
      )}

      {message && <p className="message">{message}</p>}

      <form onSubmit={handleLogin}>
        <input
          type="email"
          placeholder="Enter your email"
          value={email}
          onChange={e => setEmail(e.target.value)}
          required
        />

        <input
          type="password"
          placeholder="Enter your password"
          value={password}
          onChange={e => setPassword(e.target.value)}
          required
        />

        <button type="submit">Login</button>
      </form>

      <p>
        Don't have an account? <Link to="/register">Register</Link>
      </p>
    </div>
  )
}
