
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { API_URL } from '../config'

export default function Register() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  const navigate = useNavigate()

  const handleRegister = async (e) => {
    e.preventDefault()
    setMessage('')

    const userData = {
      name: name.trim(),
      email: email.trim(),
      password: password
    }

    if (!userData.name || !userData.email || !userData.password) {
      setMessage('Please fill all fields')
      return
    }

    try {
      setLoading(true)

      console.log('Register data:', {
        name: userData.name,
        email: userData.email,
        password: 'HIDDEN'
      })

      const response = await fetch(`${API_URL}/api/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(userData)
      })

      const data = await response.json()

      if (!response.ok) {
        setMessage(data.error || 'Registration failed')
        return
      }

      navigate('/login', {
        state: { registered: true }
      })

    } catch (error) {
      console.error('Registration error:', error)
      setMessage('Unable to connect to server')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-box">
      <h2>Create Account</h2>
      <p>Register with PulseVote</p>

      {message && (
        <p className="message">{message}</p>
      )}

      <form onSubmit={handleRegister}>
        <input
          type="text"
          placeholder="Enter your name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />

        <input
          type="email"
          placeholder="Enter your email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <input
          type="password"
          placeholder="Enter your password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        <button type="submit" disabled={loading}>
          {loading ? 'Registering...' : 'Register'}
        </button>
      </form>

      <p>
        Already have an account? <Link to="/login">Login</Link>
      </p>
    </div>
  )
}
