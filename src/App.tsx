import { useState } from 'react'
import type { FormEventHandler } from 'react'
import axios from 'axios'
import api from './api'
import './App.css'

function App() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [statusMessage, setStatusMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit: FormEventHandler<HTMLFormElement> = async (event) => {
    event.preventDefault()
    setIsSubmitting(true)
    setStatusMessage('')

    try {
      const response = await api.post<{ username: string }>('/users', {
        username,
        password,
      })
      setStatusMessage(`User "${response.data.username}" created successfully.`)
      setUsername('')
      setPassword('')
    } catch (error: unknown) {
      const detail = axios.isAxiosError(error)
        ? error.response?.data?.detail
        : undefined
      setStatusMessage(detail ?? 'Could not create user.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main>
      <h1>Create User</h1>
      <form onSubmit={handleSubmit}>
        <label>
          Username
          <input
            type="text"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            required
          />
        </label>

        <label>
          Password
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </label>

        <button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Submitting...' : 'Submit'}
        </button>
      </form>

      {statusMessage && <p>{statusMessage}</p>}
    </main>
  )
}

export default App
