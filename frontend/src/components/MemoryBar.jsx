// Header: the visitor's personal memory ("Mémoire du musée : N %") and the
// collective memory of the museum ("Mémoire collective : N/36", from GET
// /memory). The collective part renders nothing when the API is unreachable.
import { useSyncExternalStore } from 'react'
import { useFetch } from '../hooks.js'
import * as revealStore from '../revealStore.js'

export default function MemoryBar() {
  const revealed = useSyncExternalStore(revealStore.subscribe, revealStore.getSnapshot)
  const totalState = useFetch('/exhibits')
  const memoryState = useFetch('/memory')
  const total = totalState.status === 'ok' ? totalState.data.length : 0
  const pct = total > 0 ? Math.round((revealed / total) * 100) : 0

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
      <span className="memory-bar-label">Mémoire du musée : {pct} %</span>
      <span className="memory-bar-track" aria-hidden="true">
        <span className="memory-bar-fill" style={{ width: `${pct}%` }} />
      </span>
      {collective && (
        <span className="memory-collective">
          Mémoire collective : {collective}
        </span>
      )}
    </div>
  )
}
