
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { API_URL } from '../config'

export default function ResetPassword() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()

  const token = searchParams.get('token') || ''

  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()

    setMessage('')
    setError('')

    if (!token) {
      setError('Invalid or missing password reset link.')
      return
    }

    if (newPassword.length < 8) {
      setError('Password must contain at least 8 characters.')
      return
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setLoading(true)

    try {
      const response = await fetch(`${API_URL}/api/reset-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          token,
          newPassword
        })
      })

      const data = await response.json()

      if (!response.ok) {
        setError(data.error || 'Password reset failed.')
        return
      }

      setMessage(
        data.message || 'Password reset successful. Please login.'
      )

      setNewPassword('')
      setConfirmPassword('')

      setTimeout(() => {
        navigate('/login', { replace: true })
      }, 2000)

    } catch (err) {
      console.error('Reset password error:', err)
      setError('Unable to connect to server. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-box">
      <div className="auth-heading">
        <h2>Reset Password</h2>
        <p>Enter your new password below.</p>
      </div>

      {message && (
        <p className="message">{message}</p>
      )}

      {error && (
        <p className="message">{error}</p>
      )}

      <form onSubmit={handleSubmit}>
        <label htmlFor="new-password">New Password</label>

        <input
          id="new-password"
          type="password"
          placeholder="Enter new password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          minLength={8}
          maxLength={72}
          required
        />

        <label htmlFor="confirm-password">Confirm New Password</label>

        <input
          id="confirm-password"
          type="password"
          placeholder="Confirm new password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          minLength={8}
          maxLength={72}
          required
        />

        <button type="submit" disabled={loading || !token}>
          {loading ? 'Updating Password...' : 'Reset Password'}
        </button>
      </form>

      <p className="auth-footer">
        <Link to="/login">Back to Login</Link>
      </p>
    </div>
  )
}
