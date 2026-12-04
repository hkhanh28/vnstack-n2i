// Room = a corridor: horizontal scroll-snap gallery of framed exhibits.
// Fog-reveal kept exactly as before, covering the whole frame.
import { useRef, useState, useSyncExternalStore } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useFetch } from '../hooks.js'
import { ErrorState, Loading, pluralExhibits } from '../ui.jsx'
import { usePageTitle } from '../usePageTitle.js'
import { roomAccent } from '../museum.js'
import ExhibitVisual from '../components/ExhibitVisual.jsx'
import StatusLine from '../components/StatusLine.jsx'
import Reveal from '../Reveal.jsx'
import * as revealStore from '../revealStore.js'
import * as registerStore from '../registerStore.js'
import { peephole } from '../fog.js'

function catalogNo(index) {
  return `N° ${String(index + 1).padStart(2, '0')}`
}

export default function RoomPage() {
  const { id } = useParams()
  const roomsState = useFetch('/rooms')
  const exhibitsState = useFetch(`/exhibits?room=${encodeURIComponent(id)}`)
  const corridorRef = useRef(null)
  const wallRef = useRef(null)
  const [reduced] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
  const register = useSyncExternalStore(
    registerStore.subscribe,
    registerStore.getSnapshot
  )
  const isKids = register === 'kids'

  const room = roomsState.status === 'ok'
    ? roomsState.data.find((r) => r.id === id) || null
    : null

  usePageTitle(room ? room.name : `Salle ${id}`)

  const anyLoading = roomsState.status === 'loading' || exhibitsState.status === 'loading'
  const errorState = exhibitsState.status === 'error'
    ? exhibitsState
    : roomsState.status === 'error' ? roomsState : null

  if (anyLoading) return <Loading />
  if (errorState) {
    return <ErrorState message={errorState.error} onRetry={() => { roomsState.retry(); exhibitsState.retry() }} />
  }

  const accent = roomAccent(id)
  const list = exhibitsState.data

  function onScroll() {
    if (reduced || !wallRef.current || !corridorRef.current) return
    wallRef.current.style.transform =
      `translateX(${-corridorRef.current.scrollLeft * 0.3}px)`
  }

  function step(dir) {
    const el = corridorRef.current
    if (!el) return
    const frames = el.querySelectorAll('.frame')
    if (!frames.length) return
    const current = Math.round(el.scrollLeft / Math.max(1, frames[0].offsetWidth))
    const target = frames[Math.min(frames.length - 1, Math.max(0, current + dir))]
    target?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', inline: 'center', block: 'nearest' })
  }

  function onCorridorKeyDown(e) {
    if (e.key === 'ArrowRight') { e.preventDefault(); step(1) }
    if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1) }
  }

  return (
    <>
      <div className="room-cover">
        <img
          src={`${import.meta.env.BASE_URL}rooms/${id}.webp`}
          alt=""
          decoding="async"
          className="room-cover-img"
          onLoad={(e) => e.currentTarget.classList.add('loaded')}
        />
        <div className="room-cover-shade" aria-hidden="true" />
        <div className="room-cover-inner">
          <Link to="/" className="back-link">Retour à l’accueil</Link>
          <h1>{room ? room.name : id}</h1>
          {room && <p className="lead">{room.description}</p>}
        </div>
      </div>

      {list.length === 0 && (
        <p>Aucune exposition dans cette salle pour le moment.</p>
      )}

      {list.length > 0 && (
        <Reveal className="corridor-block">
          <div
            className="corridor"
            ref={corridorRef}
            tabIndex={0}
            aria-label={`Couloir de la salle ${room ? room.name : id} : ${pluralExhibits(list.length)}. Utilisez les flèches pour parcourir.`}
            onScroll={onScroll}
            onKeyDown={onCorridorKeyDown}
            style={{ '--room-c': accent }}
          >
            <div className="corridor-wall" ref={wallRef} aria-hidden="true" />

            {list.map((ex, index) => {
              const peep = peephole(ex.id)
              return (
                <div
                  key={ex.id}
                  className="frame fog-card"
                  style={{ '--peep-a': peep.aperture, '--peep-b': peep.open }}
                >
                  {/* Fog-reveal: pure CSS label+checkbox, no backend state.
                      Tab to the checkbox (focus ring on the veil), Space to reveal. */}
                  <input
                    type="checkbox"
                    id={`fog-${ex.id}`}
                    className="fog-toggle"
                    aria-label={`Découvrir : ${ex.name}`}
                    onChange={(e) => {
                      if (e.target.checked) revealStore.revealExhibit(ex.id)
                    }}
                  />
                  <Link to={`/exhibit/${ex.id}`} className="card card-exhibit">
                    <div className="card-inner">
                      <div className="fog-frame">
                        <ExhibitVisual exhibit={ex} room={id} className="vis-frame" />
                        <span className="fog-hint">Cliquez pour découvrir</span>
                      </div>
                      <div className="card-top frame-meta">
                        <span className="catalog-no">{catalogNo(index)}</span>
                        <span className="badge">{ex.year}</span>
                      </div>
                      <h2>{ex.name}</h2>
                      <p className="card-summary">{isKids ? ex.kids || ex.summary : ex.summary}</p>
                      <span className="read-more">Lire la suite</span>
                      <StatusLine id={ex.id} />
                    </div>
                  </Link>
                  <label htmlFor={`fog-${ex.id}`} className="fog-veil" aria-hidden="true">
                    <span className="fog-grain" />
                  </label>
                </div>
              )
            })}
          </div>

          <div className="corridor-arrows">
            <button type="button" className="corridor-arrow" onClick={() => step(-1)}>
              <span aria-hidden="true">←</span>
              <span className="visually-hidden">Exposition précédente</span>
            </button>
            <button type="button" className="corridor-arrow" onClick={() => step(1)}>
              <span aria-hidden="true">→</span>
              <span className="visually-hidden">Exposition suivante</span>
            </button>
          </div>
        </Reveal>
      )}
    </>
  )
}
