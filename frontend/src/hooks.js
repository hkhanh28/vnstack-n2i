import { useCallback, useEffect, useState } from 'react'
import { fetchJson } from './api.js'
import { useLanguage } from './language.js'

// Load one endpoint with loading / ok / error states and a retry() trigger.
// Never leaves the page blank: there is always a state to render.
// Pass null to keep the hook idle (e.g. waiting for another fetch's result).
export function useFetch(path) {
  const language = useLanguage()
  const [state, setState] = useState({ status: 'loading', data: null, error: '' })
  const [tick, setTick] = useState(0)
  const retry = useCallback(() => setTick((t) => t + 1), [])

  useEffect(() => {
    if (path == null) {
      setState({ status: 'idle', data: null, error: '' })
      return
    }
    const controller = new AbortController()
    let alive = true
    setState({ status: 'loading', data: null, error: '' })
    fetchJson(path, { signal: controller.signal })
      .then((data) => {
        if (alive) setState({ status: 'ok', data, error: '' })
      })
      .catch((err) => {
        if (alive && err.name !== 'AbortError') {
          setState({ status: 'error', data: null, error: err.message, notFound: err.status === 404 })
        }
      })
    return () => {
      alive = false
      controller.abort()
    }
  }, [path, tick, language])

  return { ...state, retry }
}
