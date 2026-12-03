// Thin "Mémoire du musée : N %" bar in the header.
// Percentage = revealed exhibits / total, revealed ids come from
// localStorage (vnstack.revealed) via the reveal store.
import { useSyncExternalStore } from 'react'
import { useFetch } from '../hooks.js'
import * as revealStore from '../revealStore.js'

export default function MemoryBar() {
  const revealed = useSyncExternalStore(revealStore.subscribe, revealStore.getSnapshot)
  const totalState = useFetch('/exhibits')
  const total = totalState.status === 'ok' ? totalState.data.length : 0
  const pct = total > 0 ? Math.round((revealed / total) * 100) : 0

  return (
    <div
      className="memory-bar"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      aria-label={`Mémoire du musée : ${pct} %`}
    >
      <span className="memory-bar-label">Mémoire du musée : {pct} %</span>
      <span className="memory-bar-track" aria-hidden="true">
        <span className="memory-bar-fill" style={{ width: `${pct}%` }} />
      </span>
    </div>
  )
}
