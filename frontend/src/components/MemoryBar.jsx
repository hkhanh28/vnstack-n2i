// Header: the visitor's personal memory ("Mémoire du musée : N %") and the
// collective memory of the museum ("Mémoire collective : N/36", from GET
// /memory). The collective part renders nothing when the API is unreachable.
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { useReducedMotion } from '../visuals.js'
import { useFetch } from '../hooks.js'
import { useT } from '../i18n.js'
import * as revealStore from '../revealStore.js'

export default function MemoryBar() {
  const revealed = useSyncExternalStore(revealStore.subscribe, revealStore.getSnapshot)
  const totalState = useFetch('/exhibits')
  const memoryState = useFetch('/memory')
  const t = useT()
  const total = totalState.status === 'ok' ? totalState.data.length : 0
  const pct = total > 0 ? Math.min(100, Math.round((revealed / total) * 100)) : 0
  const [displayPct, setDisplayPct] = useState(pct)
  const shown = useRef(pct)
  const reduced = useReducedMotion()
  useEffect(() => {
    if (reduced || typeof requestAnimationFrame === 'undefined') { shown.current = pct; setDisplayPct(pct); return }
    const from = shown.current, start = performance.now()
    let frame
    const animate = (now) => {
      const progress = Math.min(1, (now - start) / 650)
      shown.current = Math.round(from + (pct - from) * (1 - (1-progress) ** 3))
      setDisplayPct(shown.current)
      if (progress < 1) frame = requestAnimationFrame(animate)
    }
    frame = requestAnimationFrame(animate)
    return () => cancelAnimationFrame(frame)
  }, [pct, reduced])

  const collective = memoryState.status === 'ok' && memoryState.data
    ? `${memoryState.data.count}/${memoryState.data.total}`
    : null

  const notes = memoryState.status === 'ok' && memoryState.data ? memoryState.data.notes || 0 : 0

  return (
    <div
      className="memory-bar"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      aria-label={t('memory.label', { pct })}
    >
      <span className="memory-bar-label">{t('memory.label', { pct: displayPct })}</span>
      <span className="memory-bar-track" aria-hidden="true">
        <span className="memory-bar-fill" style={{ width: `${pct}%` }} />
      </span>
      {/* The pill keeps its place while /memory loads (no layout shift);
          it stays invisible when the API cannot be reached. */}
      {collective ? (
        <span className="memory-collective">
          {t('memory.collective', { value: collective })}
          {notes > 0 && t('memory.notes', { n: notes })}
        </span>
      ) : (
        <span className="memory-collective is-pending" aria-hidden="true">
          {t('memory.collective', { value: '0/36' })}
        </span>
      )}
    </div>
  )
}
