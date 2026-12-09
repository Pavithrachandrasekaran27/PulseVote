
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { API_URL } from '../config'

export default function CreatePoll({ token }) {
  const [question, setQuestion] = useState('')
  const [options, setOptions] = useState(['', ''])
  const [message, setMessage] = useState('')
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

  const createPoll = async (e) => {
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
    } catch {
      setMessage('Unable to create poll')
    }
  }

  return (
    <div className="poll-box">
      <h2>Create a Poll</h2>

      {message && <p className="message">{message}</p>}

      <form onSubmit={createPoll}>
        <input
          type="text"
          placeholder="Enter your poll question"
          value={question}
          maxLength={200}
          onChange={e => setQuestion(e.target.value)}
          required
        />

        {options.map((option, index) => (
          <input
            key={index}
            type="text"
            placeholder={`Option ${index + 1}`}
            value={option}
            maxLength={50}
            onChange={e => updateOption(index, e.target.value)}
            required
          />
        ))}

        <button
          type="button"
          onClick={addOption}
          disabled={options.length >= 6}
        >
          + Add Option
        </button>

        <button type="submit">Create Poll</button>
      </form>
    </div>
  )
}
