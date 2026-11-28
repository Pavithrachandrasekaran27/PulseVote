
import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { API_URL } from '../config'

export default function PublicPoll() {
  const { id } = useParams()
  const [poll, setPoll] = useState(null)
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(true)

  const loadPoll = async () => {
    try {
      const response = await fetch(`${API_URL}/api/polls/${id}`)
      const data = await response.json()

      if (!response.ok) {
        setMessage(data.error || 'Poll not found')
        return
      }

      setPoll(data)
    } catch {
      setMessage('Unable to connect to server')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadPoll()

    const socket = new WebSocket(
      `ws://localhost:8080/ws/polls/${id}`
    )

    socket.onmessage = () => loadPoll()

    return () => socket.close()
  }, [id])

  const vote = async optionId => {
    setMessage('')

    try {
      const response = await fetch(
        `${API_URL}/api/polls/${id}/vote`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ optionId })
        }
      )

      const data = await response.json()

      if (!response.ok) {
        setMessage(data.error || 'Voting failed')
        return
      }

      setMessage('Vote recorded successfully!')
      loadPoll()
    } catch {
      setMessage('Unable to submit vote')
    }
  }

  if (loading) return <p>Loading poll...</p>

  if (!poll) {
    return <div className="poll-box">{message || 'Poll not found'}</div>
  }

  const totalVotes = poll.options?.reduce(
    (total, option) => total + (Number(option.votes) || 0),
    0
  ) || 0

  return (
    <div className="poll-box">
      <h2>{poll.question}</h2>

      {message && <p className="message">{message}</p>}

      {poll.options?.map(option => {
        const votes = Number(option.votes) || 0
        const percentage = totalVotes > 0
          ? (votes / totalVotes) * 100
          : 0

        return (
          <div className="poll-option" key={option.id}>
            <div className="option-details">
              <strong>{option.text}</strong>
              <span>
                {percentage.toFixed(0)}% ({votes} votes)
              </span>
            </div>

            <div className="progress-track">
              <div
                className="progress-fill"
                style={{ width: `${percentage}%` }}
              />
            </div>

            <button onClick={() => vote(option.id)}>
              Vote
            </button>
          </div>
        )
      })}
    </div>
  )
}
