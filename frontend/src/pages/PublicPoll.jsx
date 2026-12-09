
import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { API_URL, WS_URL } from '../config'

export default function PublicPoll({ token }) {
  const { id } = useParams()

  const [poll, setPoll] = useState(null)
  const [selectedOption, setSelectedOption] = useState('')
  const [loading, setLoading] = useState(true)
  const [voting, setVoting] = useState(false)
  const [hasVoted, setHasVoted] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const loadPoll = useCallback(async () => {
    try {
      const response = await fetch(`${API_URL}/api/polls/${id}`)
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Unable to load poll')
      }

      setPoll(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    loadPoll()
  }, [loadPoll])

  useEffect(() => {
    const socket = new WebSocket(`${WS_URL}/ws/polls/${id}`)

    socket.onmessage = () => {
      loadPoll()
    }

    socket.onerror = () => {
      console.log('WebSocket connection error')
    }

    return () => socket.close()
  }, [id, loadPoll])

  const handleVote = async () => {
    setError('')
    setMessage('')

    if (!token) {
      setMessage('Please login to vote.')
      return
    }

    if (!selectedOption) {
      setError('Please select an option.')
      return
    }

    if (poll?.closed) {
      setError('This poll is closed.')
      return
    }

    if (hasVoted) {
      setError('You have already voted in this poll.')
      return
    }

    setVoting(true)

    try {
      const response = await fetch(`${API_URL}/api/polls/${id}/vote`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          optionId: selectedOption
        })
      })

      const data = await response.json()

      if (response.status === 409) {
        setHasVoted(true)
        throw new Error(data.error || 'You have already voted in this poll.')
      }

      if (!response.ok) {
        throw new Error(data.error || 'Voting failed.')
      }

      setHasVoted(true)
      setSelectedOption('')
      setMessage('Your vote has been submitted successfully.')

      await loadPoll()
    } catch (err) {
      setError(err.message)
    } finally {
      setVoting(false)
    }
  }

  if (loading) {
    return <p>Loading poll...</p>
  }

  if (error && !poll) {
    return <p>{error}</p>
  }

  if (!poll) {
    return <p>Poll not found.</p>
  }

  const options = poll.options || []
  const totalVotes = options.reduce(
    (total, option) => total + (option.votes || 0),
    0
  )

  return (
    <div className="poll-container">
      <h2>{poll.question}</h2>

      <p>Total Votes: {totalVotes}</p>

      {poll.closed && <p>This poll is closed.</p>}

      {options.map((option) => (
        <div key={option.id} className="poll-option">
          <label>
            <input
              type="radio"
              name="poll-option"
              value={option.id}
              checked={selectedOption === option.id}
              onChange={(e) => setSelectedOption(e.target.value)}
              disabled={poll.closed || hasVoted}
            />

            {option.text}
          </label>

          <span>Votes: {option.votes || 0}</span>
        </div>
      ))}

      {!token && (
        <p>
          <Link to="/login">Login</Link> to submit your vote.
        </p>
      )}

      {error && <p className="error">{error}</p>}
      {message && <p className="success">{message}</p>}

      <button
        onClick={handleVote}
        disabled={
          voting ||
          !selectedOption ||
          poll.closed ||
          hasVoted ||
          !token
        }
      >
        {voting ? 'Submitting...' : 'Submit Vote'}
      </button>

      {hasVoted && <p>You have already voted.</p>}
    </div>
  )
}
