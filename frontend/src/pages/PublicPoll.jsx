
import { useCallback, useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { API_URL, WS_URL } from '../config'

export default function PublicPoll() {
  const { id } = useParams()

  const [poll, setPoll] = useState(null)
  const [selectedOption, setSelectedOption] = useState('')
  const [loading, setLoading] = useState(true)
  const [voting, setVoting] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const loadPoll = useCallback(async () => {
    try {
      setError('')

      const response = await fetch(
        `${API_URL}/api/polls/${id}`
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Unable to load poll')
      }

      setPoll(data)
    } catch (err) {
      setError(err.message || 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    loadPoll()
  }, [loadPoll])

  useEffect(() => {
    const socket = new WebSocket(
      `${WS_URL}/ws/polls/${id}`
    )

    socket.onmessage = () => {
      loadPoll()
    }

    socket.onerror = () => {
      console.log('WebSocket connection error')
    }

    return () => socket.close()
  }, [id, loadPoll])

  const handleVote = async () => {
    if (!selectedOption) {
      setMessage('Please select an option.')
      return
    }

    try {
      setVoting(true)
      setMessage('')

      const response = await fetch(
        `${API_URL}/api/polls/${id}/vote`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            optionId: selectedOption
          })
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Unable to submit vote')
      }

      setMessage('Your vote has been submitted successfully!')
      setSelectedOption('')

      await loadPoll()
    } catch (err) {
      setMessage(err.message || 'Failed to submit vote')
    } finally {
      setVoting(false)
    }
  }

  if (loading) {
    return <h2>Loading poll...</h2>
  }

  if (error || !poll) {
    return (
      <div className="public-poll">
        <h2>Poll Not Found</h2>
        <p>{error || 'This poll is unavailable.'}</p>
      </div>
    )
  }

  return (
    <div className="public-poll">
      <h2>{poll.question}</h2>

      <p>Select an option and submit your vote.</p>

      <div className="poll-options">
        {poll.options?.map((option) => (
          <label key={option.id} className="poll-option">
            <input
              type="radio"
              name="poll-option"
              value={option.id}
              checked={selectedOption === option.id}
              onChange={() => setSelectedOption(option.id)}
            />

            <span>{option.text}</span>
            <span>{option.votes} votes</span>
          </label>
        ))}
      </div>

      <button
        onClick={handleVote}
        disabled={voting || !selectedOption}
      >
        {voting ? 'Submitting...' : 'Submit Vote'}
      </button>

      {message && <p role="status">{message}</p>}
    </div>
  )
}
