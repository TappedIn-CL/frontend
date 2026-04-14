import { useEffect, useState } from 'react'
import api from './api'
import './App.css'

function App() {
  const [backendMessage, setBackendMessage] = useState('Loading...')

  useEffect(() => {
    const fetchBackendMessage = async () => {
      try {
        const response = await api.get<{ message: string }>('/')
        setBackendMessage(response.data.message)
      } catch {
        setBackendMessage('Could not reach backend at http://localhost:8000')
      }
    }

    fetchBackendMessage()
  }, [])

  return <h1>{backendMessage}</h1>
}

export default App
