
import { useState, useEffect } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { API_URL } from '../config'

export default function Login({ setToken, setUserName }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    if (location.state?.registered) {
      setMessage('Registration successful! Please login.')
      window.history.replaceState({}, document.title)
    }
  }, [location.state])

  const handleLogin = async (e) => {
    e.preventDefault()
    setMessage('')
    setLoading(true)

    try {
      const response = await fetch(`${API_URL}/api/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          email: email.trim(),
          password
        })
      })

      const data = await response.json()

      if (!response.ok) {
        setMessage(data.error || 'Invalid email or password')
        return
      }

      if (!data.token) {
        setMessage('Login failed: Authentication token missing')
        return
      }

      const loggedInUser = data.name || 'User'

      sessionStorage.setItem('token', data.token)
      sessionStorage.setItem('userName', loggedInUser)

      setToken(data.token)
      setUserName(loggedInUser)

      const redirectTo = location.state?.from || '/dashboard'

      navigate(redirectTo, { replace: true })

    } catch (error) {
      console.error('Login error:', error)
      setMessage('Unable to connect to server')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-box">
      <div className="auth-heading">
        <h2>Welcome Back!</h2>
        <p>Login to continue to PulseVote.</p>
      </div>

      {message && (
        <p className="message">{message}</p>
      )}

      <form onSubmit={handleLogin}>
        <label htmlFor="login-email">Email Address</label>
        <input
          id="login-email"
          type="email"
          placeholder="Enter your email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <label htmlFor="login-password">Password</label>
        <input
          id="login-password"
          type="password"
          placeholder="Enter your password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        <div style={{ textAlign: 'right', marginBottom: '15px' }}>
          <Link to="/forgot-password">
            Forgot Password?
          </Link>
        </div>

        <button type="submit" disabled={loading}>
          {loading ? 'Logging in...' : 'Login'}
        </button>
      </form>

      <p className="auth-footer">
        Don't have an account? <Link to="/register">Register</Link>
      </p>
    </div>
  )
}
