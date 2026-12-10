
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { API_URL } from '../config'

export default function CreatePoll({ token }) {
  const [question, setQuestion] = useState('')
  const [options, setOptions] = useState(['', ''])
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  const navigate = useNavigate()

  const updateOption = (index, value) => {
    const updated = [...options]
    updated[index] = value
    setOptions(updated)
  }

  const addOption = () => {
    if (options.length < 6) {
      setOptions([...options, ''])
    }
  }

  const removeOption = index => {
    if (options.length <= 2) return
    setOptions(options.filter((_, i) => i !== index))
  }

  const createPoll = async e => {
    e.preventDefault()
    setMessage('')

    if (!question.trim() || options.some(option => !option.trim())) {
      setMessage('Please enter a question and all options')
      return
    }

    if (question.trim().length > 200) {
      setMessage('Question must not exceed 200 characters')
      return
    }

    if (options.length < 2 || options.length > 6) {
      setMessage('Poll must have 2 to 6 options')
      return
    }

    if (options.some(option => option.trim().length > 50)) {
      setMessage('Each option must not exceed 50 characters')
      return
    }

    setLoading(true)

    try {
      const response = await fetch(`${API_URL}/api/polls`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          question: question.trim(),
          options: options.map(text => ({
            id: crypto.randomUUID(),
            text: text.trim(),
            votes: 0
          }))
        })
      })

      const data = await response.json()

      if (!response.ok) {
        setMessage(data.error || 'Poll creation failed')
        return
      }

      navigate('/polls', { state: { created: true } })
    } catch (error) {
      console.error('Create poll error:', error)
      setMessage('Unable to create poll')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="create-poll-page">
      <div className="create-poll-card">
        <div className="create-poll-heading">
          <h2>Create a Poll</h2>
          <p>Create a question and share it with others.</p>
        </div>

        {message && <p className="message">{message}</p>}

        <form onSubmit={createPoll}>
          <label htmlFor="poll-question">Poll Question</label>

          <input
            id="poll-question"
            type="text"
            placeholder="Enter your poll question"
            value={question}
            maxLength={200}
            onChange={e => setQuestion(e.target.value)}
            required
          />

          <div className="option-title-row">
            <label>Poll Options</label>
            <span>{options.length}/6 options</span>
          </div>

          {options.map((option, index) => (
            <div className="create-option-row" key={index}>
              <input
                type="text"
                placeholder={`Option ${index + 1}`}
                value={option}
                maxLength={50}
                onChange={e => updateOption(index, e.target.value)}
                required
              />

              {options.length > 2 && (
                <button
                  type="button"
                  className="remove-option-button"
                  onClick={() => removeOption(index)}
                  aria-label={`Remove option ${index + 1}`}
                >
                  ×
                </button>
              )}
            </div>
          ))}

          <button
            type="button"
            className="add-option-button"
            onClick={addOption}
            disabled={options.length >= 6}
          >
            + Add Option
          </button>

          <button
            type="submit"
            className="create-submit-button"
            disabled={loading}
          >
            {loading ? 'Creating...' : 'Create Poll'}
          </button>
        </form>
      </div>
    </div>
  )
}
