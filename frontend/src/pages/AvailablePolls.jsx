
import { useEffect, useState, useCallback, useMemo } from 'react'
import { useLocation } from 'react-router-dom'
import { API_URL, WS_URL } from '../config'

const styles = {
  page: {
    maxWidth: '1000px',
    margin: '30px auto',
    padding: '20px',
    color: '#1e293b'
  },
  heading: {
    color: '#173b7a',
    fontSize: '28px',
    fontWeight: '750',
    margin: '0 0 7px'
  },
  subtitle: {
    color: '#64748b',
    fontSize: '14px',
    marginBottom: '25px'
  },
  countGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
    gap: '15px',
    marginBottom: '28px'
  },
  countCard: {
    background: '#ffffff',
    border: '1px solid #dbeafe',
    borderRadius: '13px',
    padding: '19px',
    boxShadow: '0 3px 12px rgba(30,64,175,0.07)'
  },
  countNumber: {
    fontSize: '29px',
    fontWeight: '750',
    color: '#1d4ed8',
    margin: '8px 0 3px'
  },
  countLabel: {
    color: '#475569',
    fontSize: '13px',
    fontWeight: '600'
  },
  section: {
    border: '1px solid #dbeafe',
    borderRadius: '13px',
    overflow: 'hidden',
    marginBottom: '20px',
    background: '#fff',
    boxShadow: '0 3px 12px rgba(30,64,175,0.05)'
  },
  sectionButton: {
    width: '100%',
    padding: '16px 19px',
    textAlign: 'left',
    background: '#eaf2ff',
    color: '#173b7a',
    border: 'none',
    fontSize: '15px',
    fontWeight: '700',
    cursor: 'pointer'
  },
  sectionContent: {
    padding: '17px',
    background: '#f8fbff'
  },
  pollCard: {
    background: '#ffffff',
    border: '1px solid #dce8f8',
    borderRadius: '12px',
    padding: '19px',
    marginBottom: '16px',
    boxShadow: '0 3px 10px rgba(30,64,175,0.06)'
  },
  question: {
    color: '#173b7a',
    fontSize: '18px',
    fontWeight: '700',
    margin: '0 0 10px',
    overflowWrap: 'anywhere'
  },
  creator: {
    color: '#dc2626',
    fontSize: '13px',
    fontWeight: '700',
    margin: '8px 0'
  },
  info: {
    color: '#64748b',
    fontSize: '13px',
    margin: '7px 0'
  },
  option: {
    marginTop: '17px'
  },
  optionTop: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '10px',
    marginBottom: '7px',
    fontSize: '13px'
  },
  progressBackground: {
    height: '9px',
    width: '100%',
    background: '#e2e8f0',
    borderRadius: '20px',
    overflow: 'hidden'
  },
  buttonRow: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '10px',
    marginTop: '19px'
  },
  empty: {
    color: '#64748b',
    fontSize: '14px',
    textAlign: 'center',
    padding: '22px 10px'
  },
  message: {
    padding: '12px 15px',
    borderRadius: '8px',
    background: '#eff6ff',
    color: '#1e40af',
    fontSize: '13px',
    marginBottom: '18px'
  }
}

const makeButton = (background, disabled = false) => ({
  padding: '9px 17px',
  background,
  color: '#ffffff',
  border: 'none',
  borderRadius: '7px',
  fontSize: '13px',
  fontWeight: '600',
  cursor: disabled ? 'not-allowed' : 'pointer',
  opacity: disabled ? 0.7 : 1
})

export default function AvailablePolls({ token }) {
  const [polls, setPolls] = useState([])
  const [message, setMessage] = useState('')
  const [votingPolls, setVotingPolls] = useState({})
  const [votedPolls, setVotedPolls] = useState({})
  const [loading, setLoading] = useState(true)
  const [showMyPolls, setShowMyPolls] = useState(true)
  const [showOtherPolls, setShowOtherPolls] = useState(true)
  const [managingPolls, setManagingPolls] = useState({})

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
    String(
      poll.id ||
      poll._id?.$oid ||
      poll._id?.hex ||
      poll._id ||
      ''
    )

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

  const pollIds = polls.map(getPollId).filter(Boolean).join(',')

  // Load all polls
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
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadPolls()
  }, [loadPolls])

  // Check whether the current user has voted in each poll
  useEffect(() => {
    let cancelled = false

    const checkAllVotes = async () => {
      if (!token || !pollIds) {
        setVotedPolls({})
        return
      }

      const ids = pollIds.split(',').filter(Boolean)

      const results = await Promise.all(
        ids.map(async (pollId) => {
          try {
            const response = await fetch(
              `${API_URL}/api/polls/${pollId}/my-vote`,
              {
                method: 'GET',
                headers: {
                  Authorization: `Bearer ${token}`
                }
              }
            )

            if (!response.ok) return [pollId, false]

            const data = await response.json()
            return [pollId, data.hasVoted === true]
          } catch (error) {
            console.error('Vote status check failed:', error)
            return [pollId, false]
          }
        })
      )

      if (!cancelled) {
        setVotedPolls(Object.fromEntries(results))
      }
    }

    checkAllVotes()

    return () => {
      cancelled = true
    }
  }, [pollIds, token])

  // Listen for all poll updates
  useEffect(() => {
    const socket = new WebSocket(`${WS_URL}/ws/polls/all`)

    socket.onmessage = () => {
      loadPolls()
    }

    socket.onerror = (error) => {
      console.error('All polls WebSocket error:', error)
    }

    return () => socket.close()
  }, [loadPolls])

  // Listen for individual poll updates
  useEffect(() => {
    if (!pollIds) return

    const sockets = pollIds.split(',').map((id) => {
      const socket = new WebSocket(`${WS_URL}/ws/polls/${id}`)

      socket.onmessage = () => {
        loadPolls()
      }

      socket.onerror = (error) => {
        console.error('Poll WebSocket error:', error)
      }

      return socket
    })

    return () => sockets.forEach((socket) => socket.close())
  }, [pollIds, loadPolls])

  // Submit vote
  const vote = async (pollId, optionId) => {
    if (!token) {
      setMessage('Please login to vote')
      return
    }

    if (votedPolls[pollId]) return

    setVotingPolls((prev) => ({
      ...prev,
      [pollId]: true
    }))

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
        if (response.status === 409) {
          setVotedPolls((prev) => ({
            ...prev,
            [pollId]: true
          }))
        }

        setMessage(data.error || 'Unable to submit vote')
        await loadPolls()
        return
      }

      setVotedPolls((prev) => ({
        ...prev,
        [pollId]: true
      }))

      setMessage('Vote submitted successfully!')
      await loadPolls()
    } catch (error) {
      console.error('Vote error:', error)
      setMessage('Unable to connect to server')
    } finally {
      setVotingPolls((prev) => ({
        ...prev,
        [pollId]: false
      }))
    }
  }

  // Share poll link
  const sharePoll = async (pollId) => {
    const shareURL = `${window.location.origin}/public-poll/${pollId}`

    try {
      await navigator.clipboard.writeText(shareURL)
      setMessage('Poll link copied successfully!')
    } catch (error) {
      console.error('Copy link error:', error)
      window.prompt('Copy this poll link:', shareURL)
    }
  }

  // Close or delete poll
  const managePoll = async (pollId, action) => {
    if (!token) {
      setMessage('Please login first')
      return
    }

    const isDelete = action === 'delete'

    if (
      !window.confirm(
        isDelete
          ? 'Are you sure you want to delete this poll?'
          : 'Are you sure you want to close this poll?'
      )
    ) {
      return
    }

    setManagingPolls((prev) => ({
      ...prev,
      [pollId]: true
    }))

    try {
      const response = await fetch(
        isDelete
          ? `${API_URL}/api/polls/${pollId}`
          : `${API_URL}/api/polls/${pollId}/close`,
        {
          method: isDelete ? 'DELETE' : 'PUT',
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      )

      const data = await response.json()

      if (!response.ok) {
        setMessage(data.error || 'Unable to manage poll')
        return
      }

      setMessage(
        isDelete
          ? 'Poll deleted successfully'
          : 'Poll closed successfully'
      )

      await loadPolls()
    } catch (error) {
      console.error('Manage poll error:', error)
      setMessage('Unable to connect to server')
    } finally {
      setManagingPolls((prev) => ({
        ...prev,
        [pollId]: false
      }))
    }
  }

  // Render each poll
  const renderPoll = (poll, index) => {
    const pollId = getPollId(poll)
    const options = Array.isArray(poll.options) ? poll.options : []

    const totalVotes = options.reduce(
      (total, option) => total + (Number(option.votes) || 0),
      0
    )

    const alreadyVoted = votedPolls[pollId] === true
    const isOwner = isPollOwner(poll)

    return (
      <div key={pollId || index} style={styles.pollCard}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: '12px',
            flexWrap: 'wrap'
          }}
        >
          <h3 style={styles.question}>{poll.question}</h3>

          <span
            style={{
              color: poll.closed ? '#b91c1c' : '#15803d',
              background: poll.closed ? '#fee2e2' : '#dcfce7',
              padding: '5px 11px',
              borderRadius: '20px',
              fontSize: '11px',
              fontWeight: '700'
            }}
          >
            {poll.closed ? 'Closed' : 'Open'}
          </span>
        </div>

        <p style={styles.creator}>
          Created by: {poll.creatorName || 'User'}
        </p>

        <p style={styles.info}>
          Total votes: <strong>{totalVotes}</strong>
        </p>

        {options.map((option) => {
          const optionVotes = Number(option.votes) || 0
          const percentage =
            totalVotes > 0
              ? Math.round((optionVotes / totalVotes) * 100)
              : 0

          const disabled =
            !token ||
            !pollId ||
            poll.closed ||
            votingPolls[pollId] ||
            alreadyVoted

          return (
            <div key={option.id} style={styles.option}>
              <div style={styles.optionTop}>
                <span style={{ color: '#334155', fontWeight: '600' }}>
                  {option.text}
                </span>

                <span
                  style={{
                    color: '#64748b',
                    fontSize: '12px',
                    whiteSpace: 'nowrap'
                  }}
                >
                  {optionVotes} votes ({percentage}%)
                </span>
              </div>

              <div style={styles.progressBackground}>
                <div
                  style={{
                    width: `${percentage}%`,
                    height: '100%',
                    background: 'linear-gradient(90deg, #2563eb, #60a5fa)',
                    borderRadius: '20px',
                    transition: 'width 0.4s ease'
                  }}
                />
              </div>

              <button
                type="button"
                disabled={disabled}
                onClick={() => vote(pollId, option.id)}
                style={{
                  ...makeButton(
                    alreadyVoted || poll.closed ? '#94a3b8' : '#2563eb',
                    disabled
                  ),
                  marginTop: '9px'
                }}
              >
                {votingPolls[pollId]
                  ? 'Voting...'
                  : alreadyVoted
                    ? 'Already Voted'
                    : poll.closed
                      ? 'Poll Closed'
                      : !token
                        ? 'Login to Vote'
                        : 'Vote'}
              </button>
            </div>
          )
        })}

        <div style={styles.buttonRow}>
          <button
            type="button"
            onClick={() => sharePoll(pollId)}
            style={makeButton('#2563eb')}
          >
            Share Poll
          </button>

          {isOwner && !poll.closed && (
            <button
              type="button"
              disabled={managingPolls[pollId]}
              onClick={() => managePoll(pollId, 'close')}
              style={makeButton('#d97706', managingPolls[pollId])}
            >
              {managingPolls[pollId] ? 'Please wait...' : 'Close Poll'}
            </button>
          )}

          {isOwner && (
            <button
              type="button"
              disabled={managingPolls[pollId]}
              onClick={() => managePoll(pollId, 'delete')}
              style={makeButton('#dc2626', managingPolls[pollId])}
            >
              {managingPolls[pollId] ? 'Please wait...' : 'Delete Poll'}
            </button>
          )}
        </div>
      </div>
    )
  }

  return (
    <div style={styles.page}>
      <h2 style={styles.heading}>Available Polls</h2>

      <p style={styles.subtitle}>
        Explore polls, cast your vote and follow live results.
      </p>

      {/* Poll count cards */}
      <div style={styles.countGrid}>
        <div style={styles.countCard}>
          <div style={{ color: '#2563eb', fontSize: '22px' }}>▦</div>
          <div style={styles.countNumber}>{totalPolls}</div>
          <div style={styles.countLabel}>Total Polls</div>
        </div>

        <div style={styles.countCard}>
          <div style={{ color: '#2563eb', fontSize: '22px' }}>▣</div>
          <div style={styles.countNumber}>{myPollsCount}</div>
          <div style={styles.countLabel}>My Polls</div>
        </div>

        <div style={styles.countCard}>
          <div style={{ color: '#2563eb', fontSize: '22px' }}>♧</div>
          <div style={styles.countNumber}>{otherPollsCount}</div>
          <div style={styles.countLabel}>Other Polls</div>
        </div>
      </div>

      {location.state?.created && (
        <div style={styles.message}>
          Poll created successfully!
        </div>
      )}

      {message && (
        <div style={styles.message}>
          {message}
        </div>
      )}

      {loading ? (
        <div style={styles.empty}>Loading polls...</div>
      ) : polls.length === 0 ? (
        <div style={styles.section}>
          <p style={styles.empty}>No polls available yet.</p>
        </div>
      ) : (
        <>
          <div style={styles.section}>
            <button
              type="button"
              onClick={() => setShowMyPolls(!showMyPolls)}
              style={styles.sectionButton}
            >
              {showMyPolls ? '▼' : '▶'} &nbsp;
              My Polls ({myPollsCount})
            </button>

            {showMyPolls && (
              <div style={styles.sectionContent}>
                {myPolls.length === 0 ? (
                  <p style={styles.empty}>
                    You have not created any polls.
                  </p>
                ) : (
                  myPolls.map(renderPoll)
                )}
              </div>
            )}
          </div>

          <div style={styles.section}>
            <button
              type="button"
              onClick={() => setShowOtherPolls(!showOtherPolls)}
              style={styles.sectionButton}
            >
              {showOtherPolls ? '▼' : '▶'} &nbsp;
              Other Polls ({otherPollsCount})
            </button>

            {showOtherPolls && (
              <div style={styles.sectionContent}>
                {otherPolls.length === 0 ? (
                  <p style={styles.empty}>
                    No other polls available.
                  </p>
                ) : (
                  otherPolls.map(renderPoll)
                )}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}
