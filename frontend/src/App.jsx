import { useEffect, useState } from 'react'

// Base URL of the backend. In production set VITE_API_URL at build time.
// In development it defaults to the local FastAPI server.
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

export default function App() {
  const [status, setStatus] = useState('loading') // loading | ok | error
  const [detail, setDetail] = useState('')

  useEffect(() => {
    fetch(`${API_URL}/health`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return res.json()
      })
      .then((data) => {
        setStatus('ok')
        setDetail(data.status || '')
      })
      .catch((err) => {
        setStatus('error')
        setDetail(err.message || String(err))
      })
  }, [])

  return (
    <main style={{ fontFamily: 'system-ui, sans-serif', padding: '2rem', maxWidth: 640, margin: '0 auto' }}>
      <h1>VNStack</h1>
      {status === 'loading' && <p role="status">Checking backend…</p>}

      {status === 'ok' && (
        <p style={{ color: '#1e7e34', fontSize: '1.1rem' }}>
          ✅ Backend is alive — <strong>/health</strong> returned{' '}
          <code>{`{${'"'}status${'"'}: ${'"'}${detail}${'"'}}`}</code>
        </p>
      )}

      {status === 'error' && (
        <p style={{ color: '#b00020' }} role="alert">
          ❌ Could not reach the backend at <code>{API_URL}</code>.
          <br />
          <small>Error: {detail}. Is the backend running on port 8000?</small>
        </p>
      )}
    </main>
  )
}
