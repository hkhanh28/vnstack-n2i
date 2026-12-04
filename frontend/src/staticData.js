import { useCallback, useEffect, useState } from 'react'

// Share the pending request as well as its result across pages and StrictMode.
const cache = new Map()
function load(name) {
  if (!cache.has(name)) {
    const request = (async () => {
      const controller = new AbortController()
      const timeout = setTimeout(() => controller.abort(), 15000)
      try {
        if (!/^[a-z-]+$/.test(name)) throw new Error('Invalid collection')
        const response = await fetch(`${import.meta.env.BASE_URL}data/${name}.json`, { signal: controller.signal })
        if (!response.ok) throw new Error(`HTTP ${response.status}`)
        const data = await response.json()
        if (!Array.isArray(data)) throw new Error('Invalid collection')
        return data
      } finally { clearTimeout(timeout) }
    })()
    cache.set(name, request)
    request.catch(() => { if (cache.get(name) === request) cache.delete(name) })
  }
  return cache.get(name)
}

export function useStatic(name) {
  const [state, setState] = useState({ status: 'loading', data: null, error: '', name, tick: 0 })
  const [tick, setTick] = useState(0)
  const retry = useCallback(() => setTick((t) => t + 1), [])
  useEffect(() => {
    let alive = true
    setState({ status: 'loading', data: null, error: '', name, tick })
    load(name).then(
      (data) => { if (alive) setState({ status: 'ok', data, error: '', name, tick }) },
      (error) => { if (alive) setState({ status: 'error', data: null, error: error.message, name, tick }) },
    )
    return () => { alive = false }
  }, [name, tick])
  const current = state.name === name && state.tick === tick ? state : { status: 'loading', data: null, error: '' }
  return { status: current.status, data: current.data, error: current.error, retry }
}
