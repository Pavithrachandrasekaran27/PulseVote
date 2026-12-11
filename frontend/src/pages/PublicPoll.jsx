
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
        throw new Error(data.error || 'Unable to load poll.')
      }

      setPoll(data)
      setError('')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [id])

  // Load poll details
  useEffect(() => {
    setLoading(true)
    loadPoll()
  }, [loadPoll])

  // Check whether the current logged-in user has already voted
  useEffect(() => {
    let active = true

    setHasVoted(false)
    setSelectedOption('')
    setMessage('')
    setError('')

    const checkVoteStatus = async () => {
      if (!token) {
        return
      }

      try {
        const response = await fetch(
          `${API_URL}/api/polls/${id}/my-vote`,
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        )

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.error || 'Unable to check vote status.')
        }

        if (active) {
          setHasVoted(data.hasVoted === true)
        }
      } catch (err) {
        console.error('Vote status check failed:', err.message)
      }
    }

    checkVoteStatus()

    return () => {
      active = false
    }
  }, [id, token])

  // Live results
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
        if (
          data.error?.toLowerCase().includes('already voted')
        ) {
          setHasVoted(true)
        }

        throw new Error(
          data.error || 'You have already voted in this poll.'
        )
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
    return (
      <div className="public-poll-page">
        <div className="public-poll-card loading-card">
          <div className="loading-spinner" />
          <p>Loading poll...</p>
        </div>
      </div>
    )
  }

  if (error && !poll) {
    return (
      <div className="public-poll-page">
        <div className="public-poll-card">
          <p className="error">{error}</p>
          <Link to="/polls" className="back-to-polls">
            Back to Polls
          </Link>
        </div>
      </div>
    )
  }

  if (!poll) {
    return (
      <div className="public-poll-page">
        <div className="public-poll-card">
          <h2>Poll Not Found</h2>
          <p>This poll may have been deleted or is unavailable.</p>
          <Link to="/polls" className="back-to-polls">
            Back to Polls
          </Link>
        </div>
      </div>
    )
  }

  const options = poll.options || []

  const totalVotes = options.reduce(
    (total, option) => total + (option.votes || 0),
    0
  )

  return (
    <div className="public-poll-page">
      <div className="public-poll-card">

        <div className="public-poll-topline">
          <span className="public-poll-kicker">PULSEVOTE</span>

          <span className={poll.closed ? 'poll-status closed' : 'poll-status open'}>
            <span className="status-dot" />
            {poll.closed ? 'Closed' : 'Active'}
          </span>
        </div>

        <div className="public-poll-heading">
          <h2>{poll.question}</h2>
          <p>Choose your preferred option and submit your vote.</p>
        </div>

        <div className="public-poll-total">
          <div>
            <span className="total-votes-label">Total Votes</span>
            <strong>{totalVotes}</strong>
          </div>
          <span className="total-votes-icon">↗</span>
        </div>

        <div className="public-poll-options">
          <h3 className="public-poll-section-title">
            Voting Options
          </h3>

          {options.map((option) => {
            const votes = option.votes || 0
            const percentage = totalVotes > 0
              ? Math.round((votes / totalVotes) * 100)
              : 0

            return (
              <div
                key={option.id}
                className={`public-poll-option ${
                  selectedOption === option.id ? 'selected' : ''
                }`}
              >
                <label className="public-poll-choice">
                  <input
                    type="radio"
                    name="poll-option"
                    value={option.id}
                    checked={selectedOption === option.id}
                    onChange={(e) => setSelectedOption(e.target.value)}
                    disabled={poll.closed || hasVoted || voting}
                  />

                  <span>{option.text}</span>
                </label>

                <div className="public-poll-result">
                  <div className="public-poll-progress">
                    <div
                      className="public-poll-progress-fill"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>

                  <div className="public-poll-vote-info">
                    <span>{votes} votes</span>
                    <strong>{percentage}%</strong>
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        {poll.closed && (
          <p className="poll-info-message">
            This poll is closed. Voting is no longer available.
          </p>
        )}

        {!token && (
          <p className="poll-info-message">
            Please <Link to="/login">Login</Link> to submit your vote.
          </p>
        )}

        {error && <p className="error">{error}</p>}
        {message && <p className="success">{message}</p>}

        <button
          className="public-poll-submit"
          onClick={handleVote}
          disabled={
            voting ||
            !selectedOption ||
            poll.closed ||
            hasVoted ||
            !token
          }
        >
          {voting
            ? 'Submitting Vote...'
            : hasVoted
              ? 'Already Voted'
              : 'Submit Vote'}
        </button>

        {hasVoted && (
          <p className="poll-info-message">
            You have already voted in this poll.
          </p>
        )}

        <div className="public-poll-footer">
          Live results update automatically.
        </div>

      </div>
    </div>
  )
}
