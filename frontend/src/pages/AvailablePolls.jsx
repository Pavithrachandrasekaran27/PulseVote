
import { useEffect, useState, useCallback } from 'react'
import { useLocation } from 'react-router-dom'
import { API_URL, WS_URL } from '../config'

export default function AvailablePolls({ token }) {
  const [polls, setPolls] = useState([])
  const [message, setMessage] = useState('')
  const [votingPolls, setVotingPolls] = useState({})
  const [votedPolls, setVotedPolls] = useState({})
  const location = useLocation()

  let currentUserId = ''

  try {
    currentUserId = JSON.parse(
      atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))
    ).userId
  } catch {}

  const getPollId = poll =>
    poll.id || poll._id?.$oid || poll._id?.hex || poll._id

  const loadPolls = useCallback(async () => {
    try {
      const response = await fetch(`${API_URL}/api/polls`)
      const data = await response.json()

      if (response.ok) {
        setPolls(Array.isArray(data) ? data : [])
      } else {
        setMessage(data.error || 'Unable to load polls')
      }
    } catch (error) {
      console.error('Load polls error:', error)
      setMessage('Unable to connect to server')
    }
  }, [])

  useEffect(() => {
    loadPolls()
  }, [loadPolls])

  useEffect(() => {
    const socket = new WebSocket(`${WS_URL}/ws/polls/all`)
    socket.onmessage = loadPolls

    return () => socket.close()
  }, [loadPolls])

  const pollIds = polls.map(getPollId).filter(Boolean).join(',')

  useEffect(() => {
    if (!pollIds) return

    const sockets = pollIds.split(',').map(id => {
      const socket = new WebSocket(`${WS_URL}/ws/polls/${id}`)
      socket.onmessage = loadPolls
      return socket
    })

    return () => sockets.forEach(socket => socket.close())
  }, [pollIds, loadPolls])

  // Submit vote
  const vote = async (pollId, optionId) => {
    if (!token) {
      setMessage('Please login to vote.')
      return
    }

    if (!pollId || !optionId) {
      setMessage('Invalid poll or option.')
      return
    }

    setVotingPolls(previous => ({
      ...previous,
      [pollId]: true
    }))

    setMessage('Submitting vote...')

    try {
      const response = await fetch(`${API_URL}/api/polls/${pollId}/vote`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ optionId })
      })

      const data = await response.json()

      if (response.status === 409) {
        setVotedPolls(previous => ({
          ...previous,
          [pollId]: true
        }))
        setMessage(data.error || 'You have already voted in this poll.')
        return
      }

      if (!response.ok) {
        setMessage(data.error || `Voting failed (${response.status})`)
        return
      }

      setVotedPolls(previous => ({
        ...previous,
        [pollId]: true
      }))

      setMessage('Vote recorded successfully!')
      await loadPolls()

    } catch (error) {
      console.error('Vote error:', error)
      setMessage('Unable to submit vote. Check backend connection.')
    } finally {
      setVotingPolls(previous => ({
        ...previous,
        [pollId]: false
      }))
    }
  }

  // Share poll
  const sharePoll = async pollId => {
    const link = `${window.location.origin}/public-poll/${pollId}`

    try {
      await navigator.clipboard.writeText(link)
      setMessage('Poll link copied successfully!')
    } catch {
      setMessage(`Copy this link: ${link}`)
    }
  }

  // Close or delete poll
  const managePoll = async (pollId, action) => {
    const confirmed = window.confirm(
      action === 'close'
        ? 'Are you sure you want to close this poll?'
        : 'Are you sure you want to delete this poll?'
    )

    if (!confirmed) return

    try {
      const response = await fetch(
        `${API_URL}/api/polls/${pollId}${action === 'close' ? '/close' : ''}`,
        {
          method: action === 'close' ? 'PUT' : 'DELETE',
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      )

      const data = await response.json()

      if (!response.ok) {
        setMessage(data.error || 'Action failed')
        return
      }

      setMessage(action === 'close' ? 'Poll closed!' : 'Poll deleted!')
      await loadPolls()

    } catch (error) {
      console.error('Manage poll error:', error)
      setMessage('Unable to complete the action')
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
          (total, option) => total + Number(option.votes || 0),
          0
        ) || 0

        const isOwner =
          (poll.createdBy || poll.created_by) === currentUserId

        const alreadyVoted = votedPolls[pollId] === true

        return (
          <div className="poll-item" key={pollId || index}>
            <h3>{poll.question}</h3>

            <button onClick={() => sharePoll(pollId)}>
              Share Poll
            </button>

            {isOwner && !poll.closed && (
              <button onClick={() => managePoll(pollId, 'close')}>
                Close Poll
              </button>
            )}

            {isOwner && (
              <button onClick={() => managePoll(pollId, 'delete')}>
                Delete Poll
              </button>
            )}

            {poll.closed && <p>This poll is closed.</p>}

            {poll.options?.map((option, optionIndex) => {
              const votes = Number(option.votes || 0)

              const percentage = totalVotes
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
                <div className="poll-option" key={option.id || optionIndex}>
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
                    disabled={
                      !pollId ||
                      poll.closed ||
                      votingPolls[pollId] ||
                      alreadyVoted
                    }
                    onClick={() => vote(pollId, option.id)}
                  >
                    {votingPolls[pollId]
                      ? 'Voting...'
                      : alreadyVoted
                        ? 'Already Voted'
                        : 'Vote'}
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
