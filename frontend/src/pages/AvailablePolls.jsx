
import { useEffect, useState, useCallback, useMemo } from 'react'
import { useLocation } from 'react-router-dom'
import { API_URL, WS_URL } from '../config'

export default function AvailablePolls({ token }) {
  const [polls, setPolls] = useState([])
  const [message, setMessage] = useState('')
  const [votingPolls, setVotingPolls] = useState({})
  const [votedPolls, setVotedPolls] = useState({})
  const [showMyPolls, setShowMyPolls] = useState(true)
  const [showOtherPolls, setShowOtherPolls] = useState(false)

  const location = useLocation()

  const currentUserId = useMemo(() => {
    try {
      if (!token) return ''

      const payload = token.split('.')[1]
      const normalized = payload.replace(/-/g, '+').replace(/_/g, '/')
      const padded = normalized.padEnd(
        normalized.length + (4 - normalized.length % 4) % 4,
        '='
      )

      return JSON.parse(atob(padded)).userId || ''
    } catch {
      return ''
    }
  }, [token])

  const getPollId = (poll) =>
    String(poll.id || poll._id?.$oid || poll._id?.hex || poll._id || '')

  const isPollOwner = (poll) =>
    String(poll.createdBy || poll.created_by || '') === currentUserId

  const myPolls = useMemo(
    () => polls.filter(isPollOwner),
    [polls, currentUserId]
  )

  const otherPolls = useMemo(
    () => polls.filter((poll) => !isPollOwner(poll)),
    [polls, currentUserId]
  )

  const totalPolls = polls.length
  const myPollsCount = myPolls.length
  const otherPollsCount = otherPolls.length

  const loadPolls = useCallback(async () => {
    try {
      const response = await fetch(`${API_URL}/api/polls`)
      const data = await response.json()

      if (!response.ok) {
        setMessage(data.error || 'Unable to load polls')
        return
      }

      setPolls(Array.isArray(data) ? data : [])
      setMessage('')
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

    socket.onmessage = () => loadPolls()
    socket.onerror = (error) =>
      console.error('All polls WebSocket error:', error)

    return () => socket.close()
  }, [loadPolls])

  const pollIds = polls.map(getPollId).filter(Boolean).join(',')

  useEffect(() => {
    if (!pollIds) return

    const sockets = pollIds.split(',').map((id) => {
      const socket = new WebSocket(`${WS_URL}/ws/polls/${id}`)

      socket.onmessage = () => loadPolls()
      socket.onerror = (error) =>
        console.error('Poll WebSocket error:', error)

      return socket
    })

    return () => sockets.forEach((socket) => socket.close())
  }, [pollIds, loadPolls])

  const vote = async (pollId, optionId) => {
    if (!token) {
      setMessage('Please login to vote.')
      return
    }

    if (!pollId || !optionId) {
      setMessage('Invalid poll or option.')
      return
    }

    setVotingPolls((previous) => ({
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
        setVotedPolls((previous) => ({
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

      setVotedPolls((previous) => ({
        ...previous,
        [pollId]: true
      }))

      setMessage('Vote recorded successfully!')
      await loadPolls()
    } catch (error) {
      console.error('Vote error:', error)
      setMessage('Unable to submit vote. Check backend connection.')
    } finally {
      setVotingPolls((previous) => ({
        ...previous,
        [pollId]: false
      }))
    }
  }

  const sharePoll = async (pollId) => {
    if (!pollId) {
      setMessage('Invalid poll link.')
      return
    }

    const link = `${window.location.origin}/public-poll/${pollId}`

    try {
      await navigator.clipboard.writeText(link)
      setMessage('Poll link copied successfully!')
    } catch {
      setMessage(`Copy this link: ${link}`)
    }
  }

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

  const renderPoll = (poll, index) => {
    const pollId = getPollId(poll)

    const totalVotes = poll.options?.reduce(
      (total, option) => total + Number(option.votes || 0),
      0
    ) || 0

    const isOwner = isPollOwner(poll)
    const alreadyVoted = votedPolls[pollId] === true

    const colors = [
      '#3B82F6',
      '#EF4444',
      '#16A34A',
      '#F59E0B',
      '#8B5CF6',
      '#EC4899'
    ]

    return (
      <div className="poll-item" key={pollId || index}>
        <div className="poll-heading-row">
          <div>
            <h3>{poll.question}</h3>
            <p className="creator-name">
              Created by: {poll.creatorName || 'Unknown User'}
            </p>
          </div>

          <span className={`poll-status ${poll.closed ? 'closed' : 'open'}`}>
            {poll.closed ? 'Closed' : 'Active'}
          </span>
        </div>

        <div className="poll-summary">
          <span>📊 {totalVotes} votes</span>
          <span>{poll.options?.length || 0} options</span>
        </div>

        <div className="poll-actions">
          <button
            type="button"
            className="share-poll-button"
            onClick={() => sharePoll(pollId)}
          >
            Share Poll
          </button>

          {isOwner && !poll.closed && (
            <button
              type="button"
              className="close-poll-button"
              onClick={() => managePoll(pollId, 'close')}
            >
              Close Poll
            </button>
          )}

          {isOwner && (
            <button
              type="button"
              className="delete-poll-button"
              onClick={() => managePoll(pollId, 'delete')}
            >
              Delete Poll
            </button>
          )}
        </div>

        {poll.closed && (
          <p className="poll-closed-message">
            This poll is closed. Voting is no longer available.
          </p>
        )}

        <div className="poll-options-list">
          {poll.options?.map((option, optionIndex) => {
            const votes = Number(option.votes || 0)

            const percentage = totalVotes > 0
              ? (votes / totalVotes) * 100
              : 0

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
                  type="button"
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
      </div>
    )
  }

  return (
    <div className="poll-box">
      <div className="poll-page-header">
        <div>
          <span className="poll-page-label">POLL MANAGEMENT</span>
          <h1>Available Polls</h1>
          <p>Manage your polls and participate in live voting.</p>
        </div>
      </div>

      <div className="poll-count-cards">
        <div className="poll-count-card my-count">
          <span className="count-card-icon">📝</span>
          <div>
            <h2>{myPollsCount}</h2>
            <p>My Polls</p>
          </div>
        </div>

        <div className="poll-count-card other-count">
          <span className="count-card-icon">🗳️</span>
          <div>
            <h2>{otherPollsCount}</h2>
            <p>Other Polls</p>
          </div>
        </div>

        <div className="poll-count-card total-count">
          <span className="count-card-icon">📊</span>
          <div>
            <h2>{totalPolls}</h2>
            <p>Total Polls</p>
          </div>
        </div>
      </div>

      {location.state?.created && (
        <p className="success">Poll created successfully!</p>
      )}

      {message && (
        <p className="message">{message}</p>
      )}

      {polls.length === 0 && !message && (
        <div className="empty-polls">
          <div className="empty-polls-icon">📋</div>
          <h3>No polls available</h3>
          <p>Create a poll or check back later for available polls.</p>
        </div>
      )}

      {polls.length > 0 && (
        <div className="poll-folders">
          <section className="poll-folder">
            <button
              type="button"
              className="poll-folder-toggle"
              onClick={() => setShowMyPolls((previous) => !previous)}
              aria-expanded={showMyPolls}
            >
              <span className="folder-title">
                <span className="folder-icon">📁</span>
                <span>My Polls</span>
                <span className="folder-count">{myPolls.length}</span>
              </span>

              <span className="folder-arrow">
                {showMyPolls ? '▼' : '▶'}
              </span>
            </button>

            {showMyPolls && (
              <div className="folder-content">
                {myPolls.length > 0 ? (
                  myPolls.map(renderPoll)
                ) : (
                  <p className="empty-folder">
                    You have not created any polls yet.
                  </p>
                )}
              </div>
            )}
          </section>

          <section className="poll-folder">
            <button
              type="button"
              className="poll-folder-toggle"
              onClick={() => setShowOtherPolls((previous) => !previous)}
              aria-expanded={showOtherPolls}
            >
              <span className="folder-title">
                <span className="folder-icon">📁</span>
                <span>Other Polls</span>
                <span className="folder-count">{otherPolls.length}</span>
              </span>

              <span className="folder-arrow">
                {showOtherPolls ? '▼' : '▶'}
              </span>
            </button>

            {showOtherPolls && (
              <div className="folder-content">
                {otherPolls.length > 0 ? (
                  otherPolls.map(renderPoll)
                ) : (
                  <p className="empty-folder">
                    No other users' polls are available.
                  </p>
                )}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  )
}
