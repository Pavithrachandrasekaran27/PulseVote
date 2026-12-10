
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
    () => polls.filter((poll) => isPollOwner(poll)),
    [polls, currentUserId]
  )

  const otherPolls = useMemo(
    () => polls.filter((poll) => !isPollOwner(poll)),
    [polls, currentUserId]
  )

  // Poll counts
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
          <h3>{poll.question}</h3>

          <p className="creator-name">
            Created by: {poll.creatorName || 'Unknown User'}
          </p>
        </div>

        <div className="poll-actions">
          <button type="button" onClick={() => sharePoll(pollId)}>
            Share Poll
          </button>

          {isOwner && !poll.closed && (
            <button
              type="button"
              onClick={() => managePoll(pollId, 'close')}
            >
              Close Poll
            </button>
          )}

          {isOwner && (
            <button
              type="button"
              onClick={() => managePoll(pollId, 'delete')}
            >
              Delete Poll
            </button>
          )}
        </div>

        {poll.closed && (
          <p className="poll-closed-message">This poll is closed.</p>
        )}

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
    )
  }

  const folderStyle = {
    width: '100%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '16px',
    background: '#EFF6FF',
    border: '1px solid #BFDBFE',
    borderRadius: '10px',
    cursor: 'pointer',
    color: '#1E40AF',
    fontSize: '16px',
    fontWeight: '600',
    textAlign: 'left',
    marginBottom: '12px'
  }

  const countCardStyle = {
    flex: '1 1 150px',
    minWidth: '0',
    padding: '18px 12px',
    borderRadius: '12px',
    background: '#EFF6FF',
    border: '1px solid #BFDBFE',
    textAlign: 'center'
  }

  return (
    <div className="poll-box">
      <h2>Available Polls</h2>

      {/* Poll Count Cards */}
      <div
        className="poll-count-cards"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '14px',
          margin: '20px 0'
        }}
      >
        <div style={countCardStyle}>
          <h2 style={{ color: '#2563EB', margin: '0 0 8px' }}>
            {totalPolls}
          </h2>
          <p style={{ margin: 0, fontWeight: '600' }}>Total Polls</p>
        </div>

        <div style={countCardStyle}>
          <h2 style={{ color: '#16A34A', margin: '0 0 8px' }}>
            {myPollsCount}
          </h2>
          <p style={{ margin: 0, fontWeight: '600' }}>
            My Created Polls
          </p>
        </div>

        <div style={countCardStyle}>
          <h2 style={{ color: '#D97706', margin: '0 0 8px' }}>
            {otherPollsCount}
          </h2>
          <p style={{ margin: 0, fontWeight: '600' }}>
            Other Users' Polls
          </p>
        </div>
      </div>

      {location.state?.created && (
        <p className="success">Poll created successfully!</p>
      )}

      {message && <p className="message">{message}</p>}

      {polls.length === 0 && (
        <p>No polls available</p>
      )}

      {polls.length > 0 && (
        <div className="poll-folders">

          <section className="poll-folder">
            <button
              type="button"
              style={folderStyle}
              onClick={() => setShowMyPolls((previous) => !previous)}
              aria-expanded={showMyPolls}
            >
              <span>
                📁 My Created Polls ({myPolls.length})
              </span>
              <span>{showMyPolls ? '▼' : '▶'}</span>
            </button>

            {showMyPolls && (
              <div className="folder-content">
                {myPolls.length > 0 ? (
                  myPolls.map(renderPoll)
                ) : (
                  <p>No polls created by you yet.</p>
                )}
              </div>
            )}
          </section>

          <section className="poll-folder">
            <button
              type="button"
              style={folderStyle}
              onClick={() => setShowOtherPolls((previous) => !previous)}
              aria-expanded={showOtherPolls}
            >
              <span>
                📁 Available Polls ({otherPolls.length})
              </span>
              <span>{showOtherPolls ? '▼' : '▶'}</span>
            </button>

            {showOtherPolls && (
              <div className="folder-content">
                {otherPolls.length > 0 ? (
                  otherPolls.map(renderPoll)
                ) : (
                  <p>No other polls available.</p>
                )}
              </div>
            )}
          </section>

        </div>
      )}
    </div>
  )
}
