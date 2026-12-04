// Home = the museum: full-viewport hero cross-fading the six room covers,
// a horizontal gallery of all 36 exhibits, the six room cards, the SVG floor
// plan, the 2006-2046 frieze and the guided-tour entry.
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useFetch } from '../hooks.js'
import { ErrorState, Loading, pluralExhibits } from '../ui.jsx'
import { usePageTitle } from '../usePageTitle.js'
import { ROOM_ORDER, roomAccent } from '../museum.js'
import Reveal from '../Reveal.jsx'
import Prologue from '../components/Prologue.jsx'
import GalleryRow from '../components/GalleryRow.jsx'
import Frieze from '../components/Frieze.jsx'
import * as revealStore from '../revealStore.js'

const PLAN_W = 1000
const PLAN_H = 680
const JUNCTION = [500, 420]
const HALL = { label: 'Entrée', points: '430,600 570,600 600,650 400,650', center: [500, 625] }
// Hand-drawn feel: each polygon is slightly asymmetric, no two edges parallel.
const PLAN_ROOMS = {
  energy: { points: '86,82 296,78 324,152 304,238 94,244 66,150', center: [195, 160] },
  health: { points: '372,94 518,88 540,152 516,226 374,230 350,150', center: [435, 160] },
  space: { points: '644,80 846,76 870,152 848,238 642,242 620,150', center: [745, 160] },
  society: { points: '88,304 298,300 322,368 304,456 92,460 68,372', center: [195, 380] },
  nature: { points: '644,302 846,298 868,370 844,458 640,460 620,372', center: [745, 380] },
  culture: { points: '648,482 842,480 868,558 846,636 646,640 622,560', center: [745, 560] },
}
const CORRIDORS = [
  ...ROOM_ORDER.map((id) => `M${PLAN_ROOMS[id].center[0]},${PLAN_ROOMS[id].center[1]} L${JUNCTION[0]},${JUNCTION[1]}`),
  `M${HALL.center[0]},${HALL.center[1]} L${JUNCTION[0]},${JUNCTION[1]}`,
]

export default function HomePage() {
  usePageTitle('Le Musée des Réussites de l’Humanité')
  const navigate = useNavigate()
  const roomsState = useFetch('/rooms')
  const exState = useFetch('/exhibits')
  const [query, setQuery] = useState('')
  const [zoom, setZoom] = useState(null)
  const [heroIndex, setHeroIndex] = useState(0)
  const [memTick, setMemTick] = useState(0)
  const [introSeen, setIntroSeen] = useState(() => {
    try {
      return window.localStorage.getItem('vnstack.introSeen') === '1'
    } catch {
      return false
    }
  })

  // Re-render when a fog card is revealed (memory bar + plan fog).
  useEffect(() => revealStore.subscribe(() => setMemTick((t) => t + 1)), [])

  // Hero: cross-fade through the six room covers every 7s (Ken Burns zoom).
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined
    const t = window.setInterval(() => setHeroIndex((i) => (i + 1) % ROOM_ORDER.length), 7000)
    return () => window.clearInterval(t)
  }, [])

  // Preload only the first cover; the others lazy-load as they fade in.
  useEffect(() => {
    const img = new Image()
    img.src = `${import.meta.env.BASE_URL}rooms/${ROOM_ORDER[0]}.webp`
  }, [])

  // Hero zoom driven by scroll position (parallax on the slides).
  const heroSlidesRef = useRef(null)
  useEffect(() => {
    const el = heroSlidesRef.current
    if (!el) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined
    let ticking = false
    const onScroll = () => {
      if (ticking) return
      ticking = true
      window.requestAnimationFrame(() => {
        const y = window.scrollY
        el.style.transform = `translateY(${y * 0.3}px) scale(${1 + Math.min(0.12, y * 0.0005)})`
        ticking = false
      })
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // a soft light follows the cursor on the floor plan
  function onPlanMove(e) {
    const rect = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty('--plan-x', `${e.clientX - rect.left}px`)
    e.currentTarget.style.setProperty('--plan-y', `${e.clientY - rect.top}px`)
  }

  function enterMuseum() {
    try {
      window.localStorage.setItem('vnstack.introSeen', '1')
    } catch {
      // storage unavailable: the introduction shows again later
    }
    setIntroSeen(true)
    window.scrollTo(0, 0)
  }

  const roomsById = useMemo(
    () => Object.fromEntries(
      (roomsState.status === 'ok' ? roomsState.data : []).map((r) => [r.id, r])
    ),
    [roomsState.data, roomsState.status]
  )
  const exhibits = useMemo(
    () => (exState.status === 'ok' ? exState.data : []),
    [exState.data, exState.status]
  )

  // Re-read on every render (cheap: 36 ids); the subscription above makes
  // the component re-render when a fog card is revealed.
  const revealedSet = new Set(revealStore.getRevealedIds())
  const revealedByRoom = useMemo(() => {
    const m = {}
    for (const e of exhibits) {
      if (revealedSet.has(e.id)) m[e.room] = (m[e.room] || 0) + 1
    }
    return m
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exhibits, memTick])

  const q = query.trim().toLowerCase()
  const filtered = q
    ? exhibits.filter((e) =>
        `${e.name} ${e.summary} ${e.room} ${e.year}`.toLowerCase().includes(q))
    : exhibits

  const anyLoading = roomsState.status === 'loading' || exState.status === 'loading'
  const errorState = roomsState.status === 'error'
    ? roomsState
    : exState.status === 'error' ? exState : null

  if (!introSeen) return <Prologue onDone={enterMuseum} />

  function enterRoom(roomId, center) {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      navigate(`/room/${roomId}`)
      return
    }
    setZoom({ cx: (center[0] / PLAN_W) * 100, cy: (center[1] / PLAN_H) * 100 })
    window.setTimeout(() => navigate(`/room/${roomId}`), 500)
  }

  function onRoomKeyDown(e, id, center) {
    // role="button": Space activates like Enter (Enter triggers the link click).
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault()
      enterRoom(id, center)
    }
  }

  return (
    <>
      <header className="hero">
        <div className="hero-slides" ref={heroSlidesRef} aria-hidden="true">
          {ROOM_ORDER.map((room, i) => (
            <div key={room} className={`hero-slide${i === heroIndex ? ' on' : ''}`}>
              <img
                src={`${import.meta.env.BASE_URL}rooms/${room}.webp`}
                alt=""
                loading={i === 0 ? 'eager' : 'lazy'}
                decoding="async"
              />
            </div>
          ))}
          <div className="hero-shade" />
        </div>
        <div className="hero-copy">
          <h1 className="hero-title">Le Musée des Réussites de l’Humanité</h1>
          <p className="lead hero-tagline">
            Trente-six inventions imaginées entre 2006 et 2046.
            La mémoire du musée s’efface : regardez chaque objet pour le retenir.
          </p>
          <form
            className="hero-search"
            role="search"
            onSubmit={(e) => { e.preventDefault(); navigate('/salles') }}
          >
            <label htmlFor="hero-search-input" className="visually-hidden">
              Rechercher une exposition
            </label>
            <input
              id="hero-search-input"
              type="search"
              className="search-input"
              placeholder="Rechercher une exposition…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <button type="submit" className="btn">Chercher</button>
          </form>
          {q && (
            <p className="search-count" aria-live="polite">
              {filtered.length === 0
                ? 'Aucune exposition ne correspond.'
                : `${pluralExhibits(filtered.length)} correspondent sur la frise ci-dessous.`}
            </p>
          )}
          <a className="hero-scroll-cue" href="#galerie" aria-label="Défiler vers la galerie">
            ↓
          </a>
        </div>
      </header>

      {anyLoading && <Loading />}
      {errorState && <ErrorState message={errorState.error} onRetry={() => { roomsState.retry(); exState.retry() }} />}

      {!anyLoading && !errorState && (
        <>
          <Reveal as="section" id="galerie" className="gallery-block">
            <h2 className="section-title">La galerie du musée</h2>
            <p className="lead">
              Les trente-six expositions, côte à côte. Faites défiler, dévoilez
              celles que la brume a reprises, entrez dans leur histoire.
            </p>
            <GalleryRow exhibits={filtered} />
          </Reveal>

          <Reveal as="section" className="rooms-block">
            <h2 className="section-title">Les salles</h2>
            <div className="rooms-grid">
              {ROOM_ORDER.map((id) => {
                const room = roomsById[id]
                if (!room) return null
                return (
                  <Link
                    key={id}
                    to={`/room/${id}`}
                    className="room-card"
                    style={{ '--room-c': roomAccent(id) }}
                  >
                    <img
                      src={`${import.meta.env.BASE_URL}rooms/${id}.webp`}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="room-card-img"
                      onLoad={(e) => e.currentTarget.classList.add('loaded')}
                    />
                    <span className="room-card-shade" aria-hidden="true" />
                    <span className="room-card-name">{room.name}</span>
                    <span className="room-card-count">{pluralExhibits(room.exhibit_count)}</span>
                    <span className="room-card-underline" aria-hidden="true" />
                  </Link>
                )
              })}
            </div>
          </Reveal>

          <Reveal as="section" className="plan-block">
            <h2 className="section-title">Le plan du musée</h2>
            <div
              className={`plan-wrap${zoom ? ' plan-zooming' : ''}`}
              style={zoom ? { transformOrigin: `${zoom.cx}% ${zoom.cy}%` } : undefined}
              onMouseMove={onPlanMove}
            >
              <svg
                className="plan"
                viewBox={`0 0 ${PLAN_W} ${PLAN_H}`}
                aria-label="Plan du musée vu de dessus : six salles reliées par des couloirs, entrée en bas"
              >
                <title>Plan du musée</title>
                <desc>
                  Six salles — Énergie, Santé, Espace, Société, Nature et Culture —
                  reliées par des couloirs à un hall d’entrée. Chaque salle est un
                  bouton : activer une salle zoome le plan puis ouvre la salle.
                  Les salles encore voilées par le brouillard s’éclaircissent à
                  mesure que l’on découvre leurs expositions.
                </desc>
                <defs>
                  <pattern id="hatch" width="14" height="14" patternUnits="userSpaceOnUse">
                    <path d="M0,14 L14,0" stroke="rgba(242,237,228,0.16)" strokeWidth="1" />
                  </pattern>
                </defs>

                {CORRIDORS.map((d, i) => (
                  <path key={i} d={d} className="plan-corridor" />
                ))}

                <g className="plan-hall">
                  <polygon points={HALL.points} />
                  <text x={HALL.center[0]} y={HALL.center[1] + 5} textAnchor="middle" className="plan-hall-label">
                    {HALL.label}
                  </text>
                </g>

                {ROOM_ORDER.map((id) => {
                  const meta = PLAN_ROOMS[id]
                  const room = roomsById[id]
                  const accent = roomAccent(id)
                  const cx = meta.center[0]
                  const cy = meta.center[1]
                  const tipX = Math.max(40, Math.min(cx - 120, PLAN_W - 280))
                  const tipY = Math.max(20, cy - 104)
                  const total = room ? room.exhibit_count : 1
                  const revealed = revealedByRoom[id] || 0
                  const fraction = Math.min(1, revealed / Math.max(1, total))
                  return (
                    <g key={id} className="plan-room" style={{ '--room-c': accent, '--room-reveal': fraction }}>
                      <a
                        href={`#/room/${id}`}
                        tabIndex={0}
                        role="button"
                        className="plan-room-link"
                        aria-label={room
                          ? `Salle ${room.name}, ${pluralExhibits(room.exhibit_count)}`
                          : `Salle ${id}`}
                        onClick={(e) => { e.preventDefault(); enterRoom(id, meta.center) }}
                        onKeyDown={(e) => onRoomKeyDown(e, id, meta.center)}
                      >
                        <polygon points={meta.points} className="plan-room-shape" />
                        <polygon points={meta.points} fill="url(#hatch)" className="plan-room-pattern" />
                        <polygon points={meta.points} className="plan-room-fog" />
                        <text x={cx} y={cy - 4} textAnchor="middle" className="plan-room-name">
                          {room ? room.name : id}
                        </text>
                        <text x={cx} y={cy + 16} textAnchor="middle" className="plan-room-count">
                          {room ? pluralExhibits(room.exhibit_count) : ''}
                        </text>
                        {room && (
                          <foreignObject x={tipX} y={tipY} width="240" height="88" className="plan-tip-holder">
                            <div className="plan-tip" xmlns="http://www.w3.org/1999/xhtml">
                              <strong>{room.name}</strong>
                              <span>{room.description}</span>
                            </div>
                          </foreignObject>
                        )}
                      </a>
                    </g>
                  )
                })}
              </svg>
            </div>

            <nav className="plan-mobile" aria-label="Salles du musée">
              {ROOM_ORDER.map((id) => {
                const room = roomsById[id]
                if (!room) return null
                const total = room.exhibit_count || 1
                const revealed = revealedByRoom[id] || 0
                const fraction = Math.min(1, revealed / Math.max(1, total))
                return (
                  <Link key={id} to={`/room/${id}`} className="plan-mobile-room"
                        style={{ '--room-c': roomAccent(id), '--room-reveal': fraction }}>
                    <span className="plan-mobile-dot" aria-hidden="true" />
                    <span className="plan-mobile-name">{room.name}</span>
                    <span className="plan-mobile-count">{pluralExhibits(room.exhibit_count)}</span>
                  </Link>
                )
              })}
            </nav>
          </Reveal>

          <Reveal as="section" className="timeline-block">
            <h2 className="section-title">2006 — 2046 : la frise du musée</h2>
            <p className="lead">
              Chaque point est une exposition. Les années sans objet sont des
              années perdues, que personne ne peut plus dater.
            </p>
            <Frieze exhibits={filtered} />
          </Reveal>

          <Reveal as="section" className="visit-block">
            <div className="copilot-block">
              <h2 className="section-title">La Roue du Temps</h2>
              <p className="lead">
                Un tour de roue ressuscite une année du musée et rapporte des
                jetons de mémoire.
              </p>
              <p>
                <Link to="/roue" className="btn">Tourner la roue</Link>
              </p>
            </div>
            <div className="copilot-block">
              <h2 className="section-title">Le guide du musée</h2>
              <p className="lead">
                Le Copilote répond à vos questions sur les expositions, uniquement
                à partir de leurs fiches. Il peut se tromper : en cas de doute,
                les textes du musée font autorité.
              </p>
              <p>
                <Link to="/methode" className="btn">Découvrir notre méthode</Link>
              </p>
            </div>
            <Link to="/tour" className="btn btn-lg">Visite guidée</Link>
            <p className="visit-hint">
              Une exposition par écran, dans l’ordre chronologique.
            </p>
          </Reveal>
        </>
      )}
    </>
  )
}
