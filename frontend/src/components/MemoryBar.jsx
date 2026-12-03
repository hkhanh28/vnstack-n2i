// Header: the visitor's personal memory ("Mémoire du musée : N %") and the
// collective memory of the museum ("Mémoire collective : N/36", from GET
// /memory). The collective part renders nothing when the API is unreachable.
// The percentage counts up rather than jumping (unless reduced motion).
import { useEffect, useState, useSyncExternalStore } from 'react'
import { useFetch } from '../hooks.js'
import * as revealStore from '../revealStore.js'

const EASE = 'cubic-bezier(0.22, 0.61, 0.36, 1)'

export default function MemoryBar() {
  const revealed = useSyncExternalStore(revealStore.subscribe, revealStore.getSnapshot)
  const totalState = useFetch('/exhibits')
  const memoryState = useFetch('/memory')
  const total = totalState.status === 'ok' ? totalState.data.length : 0
  const pct = total > 0 ? Math.round((revealed / total) * 100) : 0

  // the percentage counts up over 400 ms
  const [shown, setShown] = useState(pct)
  useEffect(() => {
    const reduced = typeof window.matchMedia === 'function'
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced) {
      setShown(pct)
      return undefined
    }
    const from = shown
    const start = performance.now()
    let raf = 0
    const step = (t) => {
      const p = Math.min(1, (t - start) / 400)
      const eased = 1 - Math.pow(1 - p, 3)
      setShown(Math.round(from + (pct - from) * eased))
      if (p < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pct])

  const collective = memoryState.status === 'ok' && memoryState.data
    ? `${memoryState.data.count}/${memoryState.data.total}`
    : null

  return (
    <div
      className="memory-bar"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      aria-label={`Mémoire du musée : ${pct} %`}
    >
      <span className="memory-bar-label">Mémoire du musée : {shown} %</span>
      <span className="memory-bar-track" aria-hidden="true">
        <span
          className="memory-bar-fill"
          style={{ width: `${pct}%`, transition: `width 0.4s ${EASE}` }}
        />
      </span>
      {collective && (
        <span className="memory-collective">
          Mémoire collective : {collective}
        </span>
      )}
    </div>
  )
}
