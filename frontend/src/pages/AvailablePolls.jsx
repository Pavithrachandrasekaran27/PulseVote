
import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { API_URL } from '../config'

export default function AvailablePolls({ token }) {
  const [polls, setPolls] = useState([])
  const [message, setMessage] = useState('')
  const location = useLocation()

  const getPollId = poll =>
    poll.id || poll._id?.$oid || poll._id?.hex || poll._id

  const loadPolls = async () => {
    try {
      const response = await fetch(`${API_URL}/api/polls`)
      const data = await response.json()

      if (!response.ok) {
        setMessage(data.error || 'Unable to load polls')
        return
      }

      setPolls(Array.isArray(data) ? data : [])
    } catch {
      setMessage('Unable to connect to server')
    }
  }

  useEffect(() => {
    loadPolls()
  }, [])

  // Listen for newly created polls
  useEffect(() => {
    const socket = new WebSocket(
      'ws://localhost:8080/ws/polls/all'
    )

    socket.onmessage = () => loadPolls()

    return () => socket.close()
  }, [])

  // Listen for votes on existing polls
  const pollIds = polls
    .map(getPollId)
    .filter(id => typeof id === 'string' && id.length > 0)
    .join(',')

  useEffect(() => {
    if (!pollIds) return

    const sockets = pollIds.split(',').map(id => {
      const socket = new WebSocket(
        `ws://localhost:8080/ws/polls/${id}`
      )

      socket.onmessage = () => loadPolls()

      return socket
    })

    return () => sockets.forEach(socket => socket.close())
  }, [pollIds])

  const vote = async (pollId, optionId) => {
    setMessage('')

    try {
      const response = await fetch(
        `${API_URL}/api/polls/${pollId}/vote`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ optionId })
        }
      )

      const data = await response.json()

      if (!response.ok) {
        setMessage(data.error || 'Voting failed')
        return
      }

      setMessage('Vote recorded successfully')
      loadPolls()
    } catch {
      setMessage('Unable to submit vote')
    }
  }

  const sharePoll = async pollId => {
    const shareLink =
      `${window.location.origin}/public-poll/${pollId}`

    try {
      await navigator.clipboard.writeText(shareLink)
      setMessage('Poll link copied successfully!')
    } catch {
      setMessage(`Copy this link: ${shareLink}`)
    }
  }

  return (
    <div className="poll-box">
      <h2>Available Polls</h2>

      {location.state?.created && (
        <p className="success">Poll created successfully!</p>
      )}

      {message && <p className="message">{message}</p>}

      {polls.length === 0 && <p>No polls available</p>}

      {polls.map((poll, index) => {
        const pollId = getPollId(poll)

        const totalVotes = poll.options?.reduce(
          (total, option) => total + (Number(option.votes) || 0),
          0
        ) || 0

        return (
          <div className="poll-item" key={pollId || index}>
            <h3>{poll.question}</h3>

            <button
              disabled={!pollId}
              onClick={() => sharePoll(pollId)}
            >
              Share Poll
            </button>

            {poll.options?.map((option, optionIndex) => {
              const votes = Number(option.votes) || 0
              const percentage = totalVotes > 0
                ? (votes / totalVotes) * 100
                : 0

              const colors = [
                '#3B82F6',
                '#EF4444',
                '#16A34A',
                '#F59E0B',
                '#8B5CF6',
                '#EC4899'
              ]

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
                      style={{
                        width: `${percentage}%`,
                        backgroundColor: colors[optionIndex % colors.length]
                      }}
                    />
                  </div>

                  <button
                    disabled={!pollId}
                    onClick={() => vote(pollId, option.id)}
                  >
                    Vote
                  </button>
                </div>
              )
            })}
          </div>
        )
      })}
    </div>
  )
}
