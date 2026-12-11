
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { API_URL } from '../config'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setMessage('')
    setError('')
    setLoading(true)

    try {
      const response = await fetch(`${API_URL}/api/forgot-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          email: email.trim()
        })
      })

      const data = await response.json()

      if (!response.ok) {
        setError(data.error || 'Unable to process request')
        return
      }

      setMessage(data.message || 'If the email is registered, a reset link will be sent.')
      setEmail('')

    } catch (err) {
      console.error('Forgot password error:', err)
      setError('Unable to connect to server. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-box">
      <div className="auth-heading">
        <h2>Forgot Password?</h2>
        <p>Enter your registered email address to receive a password reset link.</p>
      </div>

      {message && (
        <p className="message">{message}</p>
      )}

      {error && (
        <p className="message">{error}</p>
      )}

      <form onSubmit={handleSubmit}>
        <label htmlFor="forgot-email">Email Address</label>

        <input
          id="forgot-email"
          type="email"
          placeholder="Enter your registered email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <button type="submit" disabled={loading}>
          {loading ? 'Sending...' : 'Send Reset Link'}
        </button>
      </form>

      <p className="auth-footer">
        Remember your password? <Link to="/login">Back to Login</Link>
      </p>
    </div>
  )
}
