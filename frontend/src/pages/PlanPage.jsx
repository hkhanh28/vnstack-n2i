// Le plan du musée — expedition map with island images, trails and a pin
// (the visible /plan surface), PLUS the fully accessible floor-plan layer
// (keyboard repère, room buttons, footprints, "Visiter cette salle") so
// keyboard and screen-reader visitors get a complete alternative.
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useFetch } from '../hooks.js'
import { usePageTitle } from '../usePageTitle.js'
import { ErrorState, Loading } from '../ui.jsx'
import { ROOM_ORDER, roomAccent } from '../museum.js'
import { useLanguage } from '../language.js'
import { useReducedMotion } from '../visuals.js'
import { NEIGHBOURS, roomPath, ZONES } from '../floorPlan.js'

// Island centres on a 1200x760 chart. Irregular on purpose: it should read as an expedition map.
const SPOTS = {
  energy: { x: 200, y: 175, r: 95 },
  health: { x: 600, y: 130, r: 88 },
  space: { x: 1000, y: 175, r: 100 },
  society: { x: 230, y: 470, r: 88 },
  nature: { x: 975, y: 470, r: 92 },
  culture: { x: 600, y: 400, r: 78 },
}
const ENTRY = { x: 600, y: 700 }

function trail(spot) {
  const mx = (ENTRY.x + spot.x) / 2 + (spot.x < ENTRY.x ? -70 : 70)
  const my = (ENTRY.y + spot.y) / 2
  return `M ${ENTRY.x} ${ENTRY.y} Q ${mx} ${my} ${spot.x} ${spot.y + spot.r - 8}`
}

export default function PlanPage() {
  const language = useLanguage(), en = language === 'en', navigate = useNavigate()
  usePageTitle(en ? 'Expedition map' : 'Carte d’expédition')
  const rooms = useFetch('/rooms'), reduced = useReducedMotion()
  const [active, setActive] = useState(null)
  const [current, setCurrent] = useState('foyer'), [path, setPath] = useState([])
  const plan = useRef(null)
  const [session] = useState(() => {
    try {
      let id = sessionStorage.getItem('vnstack.planSession')
      if (!id) { id = String(Date.now()); sessionStorage.setItem('vnstack.planSession', id) }
      return id
    } catch { return 'temporary' }
  })
  const [visited, setVisited] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('vnstack.planVisits') || '{}')
      return saved.session === session && Array.isArray(saved.ids) ? saved.ids.filter((id) => ROOM_ORDER.includes(id)) : []
    } catch { return [] }
  })
  useEffect(() => {
    if (!ROOM_ORDER.includes(current)) return
    setVisited((previous) => previous.includes(current) ? previous : [...previous, current])
  }, [current])
  useEffect(() => {
    try { localStorage.setItem('vnstack.planVisits', JSON.stringify({ session, ids: visited })) } catch { /* session state works without storage */ }
  }, [visited, session])
  useEffect(() => {
    if (!path.length) return
    if (reduced) { setCurrent(path.at(-1)); setPath([]); return }
    const timer = setTimeout(() => { setCurrent(path[0]); setPath(path.slice(1)) }, 260)
    return () => clearTimeout(timer)
  }, [path, reduced])

  const list = (rooms.data || []).slice().sort((a, b) => ROOM_ORDER.indexOf(a.id) - ROOM_ORDER.indexOf(b.id))
  const pin = active && SPOTS[active] ? SPOTS[active] : ENTRY
  const selected = rooms.data?.find((room) => room.id === current)
  function go(id) { setPath(roomPath(current, id)) }
  const connections = Object.entries(NEIGHBOURS).flatMap(([from, neighbours]) => Object.values(neighbours)
    .filter((to) => from < to).map((to) => [from, to]))

  return <div className="plan-page">
    <div className="plan-head"><span className="eyebrow">{en ? 'Expedition chart · 2006—2046' : 'Carte d’expédition · 2006—2046'}</span>
      <h1>{en ? 'Six rooms to explore.' : 'Six salles à explorer.'}</h1>
      <p>{en ? 'Follow the trails from the entrance. Each island hides a part of what we have achieved, and what we may lose.'
        : 'Suivez les sentiers depuis l’entrée. Chaque île garde une part de ce que nous avons accompli, et de ce que nous pourrions perdre.'}</p></div>
    {rooms.status === 'error' && <ErrorState message={rooms.error} onRetry={rooms.retry} />}
    {rooms.status === 'loading' && <Loading />}
    {list.length > 0 && <>
      <svg className="explorer-map" viewBox="0 0 1200 760" role="group" aria-label={en ? 'Map of the six rooms' : 'Carte des six salles'}>
        <defs>
          <filter id="paper" x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4" result="n" />
            <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.35  0 0 0 0 0.25  0 0 0 0 0.1  0 0 0 0.16 0" />
            <feComposite in2="SourceGraphic" operator="in" />
          </filter>
          <radialGradient id="parch" cx="50%" cy="45%" r="75%"><stop offset="0%" stopColor="#E9D7AE" /><stop offset="70%" stopColor="#D2B87E" /><stop offset="100%" stopColor="#A98A52" /></radialGradient>
          {list.map((room) => { const s = SPOTS[room.id]; return s && <clipPath id={`clip-${room.id}`} key={room.id}><circle cx={s.x} cy={s.y} r={s.r} /></clipPath> })}
        </defs>
        <rect width="1200" height="760" rx="6" fill="url(#parch)" />
        <rect width="1200" height="760" rx="6" fill="#fff" filter="url(#paper)" />
        <rect x="14" y="14" width="1172" height="732" rx="4" fill="none" stroke="#6B4E22" strokeWidth="2" strokeDasharray="2 7" opacity=".6" />
        <g aria-hidden="true" stroke="#6B4E22" fill="none" opacity=".35" strokeWidth="1.5">
          {[[90, 330], [1110, 330], [450, 270], [760, 280], [150, 640], [1060, 650]].map(([x, y], i) => <path key={i} d={`M${x} ${y} q 12 -12 24 0 t 24 0 t 24 0`} />)}
        </g>
        {list.map((room) => { const s = SPOTS[room.id]; return s && <path key={room.id} className={`trail${active === room.id ? ' is-active' : ''}`} d={trail(s)} aria-hidden="true" /> })}
        {list.map((room, i) => {
          const s = SPOTS[room.id]; if (!s) return null
          const color = roomAccent(room.id)
          const goRoom = () => navigate(`/room/${room.id}`)
          return <g key={room.id} className={`island${active === room.id ? ' is-active' : ''}`} role="link" tabIndex={0}
            aria-label={`${en ? 'Room' : 'Salle'} ${i + 1} · ${room.name} · ${room.exhibit_count} ${en ? 'objects' : 'objets'}`}
            onMouseEnter={() => setActive(room.id)} onMouseLeave={() => setActive(null)}
            onFocus={() => setActive(room.id)} onBlur={() => setActive(null)}
            onClick={goRoom} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); goRoom() } }}>
            <circle cx={s.x} cy={s.y} r={s.r + 14} fill={color} opacity=".25" />
            <image href={`${import.meta.env.BASE_URL}rooms/${room.id}.webp`} x={s.x - s.r} y={s.y - s.r} width={s.r * 2} height={s.r * 2}
              preserveAspectRatio="xMidYMid slice" clipPath={`url(#clip-${room.id})`} />
            <circle cx={s.x} cy={s.y} r={s.r} fill="none" stroke={color} strokeWidth="6" />
            <circle cx={s.x} cy={s.y} r={s.r + 14} fill="none" stroke="#3B2A12" strokeWidth="1.5" strokeDasharray="3 6" />
            <g transform={`translate(${s.x} ${s.y + s.r + 34})`}>
              <rect x="-96" y="-22" width="192" height="46" rx="3" fill="#2B1F0E" opacity=".92" />
              <text className="isl-kicker" y="-5" textAnchor="middle">{en ? 'ROOM' : 'SALLE'} {String(i + 1).padStart(2, '0')} · {room.exhibit_count}</text>
              <text className="isl-name" y="15" textAnchor="middle">{room.name}</text>
            </g>
          </g>
        })}
        <g aria-hidden="true" className="entry" transform={`translate(${ENTRY.x} ${ENTRY.y})`}>
          <rect x="-90" y="-4" width="180" height="42" rx="3" fill="#2B1F0E" /><text y="24" textAnchor="middle" className="isl-name">{en ? 'ENTRANCE' : 'ENTRÉE'}</text>
        </g>
        <g aria-hidden="true" className="pin" style={{ transform: `translate(${pin.x}px, ${pin.y - (active ? pin.r * 0.2 : 40)}px)` }}>
          <path d="M0 0 C -16 -22 -16 -44 0 -44 C 16 -44 16 -22 0 0 Z" fill="#B3321F" stroke="#2B1F0E" strokeWidth="2" /><circle cy="-30" r="5" fill="#F4E8C8" />
        </g>
        <g aria-hidden="true" transform="translate(1105 685)" className="compass">
          <circle r="52" fill="none" stroke="#6B4E22" strokeWidth="2" /><circle r="40" fill="none" stroke="#6B4E22" strokeWidth="1" strokeDasharray="2 4" />
          <path d="M0 -50 L9 0 L0 50 L-9 0 Z" fill="#6B4E22" opacity=".85" /><path d="M-50 0 L0 -7 L50 0 L0 7 Z" fill="#6B4E22" opacity=".45" />
          <text y="-58" textAnchor="middle" className="compass-n">N</text>
        </g>
        <g transform="translate(60 705)" aria-hidden="true"><text className="cartouche">{en ? 'CHART OF THE MUSEUM' : 'CARTE DU MUSÉE'}</text><text y="22" className="cartouche-sub">2006 — 2046</text></g>
      </svg>
      <ul className="plan-list">{list.map((room, i) => <li key={room.id}><Link to={`/room/${room.id}`} style={{ '--room-c': roomAccent(room.id) }}>
        <span>{String(i + 1).padStart(2, '0')}</span><strong>{room.name}</strong><em>{room.exhibit_count} {en ? 'objects' : 'objets'}</em></Link></li>)}</ul>
    </>}

    {/* Accessible floor plan: keyboard repère, room buttons, footprints, panel */}
    <div className="floor-layout">
      <div className="floor-surface" ref={plan} tabIndex={0} role="group" aria-label="Plan, flèches pour déplacer votre repère entre les salles"
        onKeyDown={(event) => { if (event.key.startsWith('Arrow')) { event.preventDefault(); const next = NEIGHBOURS[current][event.key]; if (next) go(next) } }}
        onPointerMove={(event) => {
          const bounds = event.currentTarget.getBoundingClientRect()
          event.currentTarget.style.setProperty('--light-x', `${event.clientX - bounds.left}px`)
          event.currentTarget.style.setProperty('--light-y', `${event.clientY - bounds.top}px`)
        }}>
        <svg viewBox="0 0 1000 750" className="floor-drawing" role="img" aria-label="Six salles en deux rangées, reliées par des passages fixes">
          <title>Le musée, vu de dessus</title>
          {connections.map(([from, to]) => <path key={`${from}-${to}`} className="floor-passage" d={`M${ZONES[from].x - 65} ${ZONES[from].y + 65}L${ZONES[to].x - 65} ${ZONES[to].y + 65}`} />)}
          {ROOM_ORDER.map((id, i) => <g key={id} style={{ '--room-c': roomAccent(id) }}>
            <polygon points={ZONES[id].points} className={`floor-zone${id === current ? ' selected' : ''}`} />
            <text x={ZONES[id].x} y={ZONES[id].y - 10} textAnchor="middle">{String(i + 1).padStart(2, '0')}</text>
            {visited.includes(id) && <g aria-hidden="true" className="footprints" transform={`translate(${ZONES[id].x - 30} ${ZONES[id].y + 60})`}><ellipse rx="4" ry="8" /><ellipse cx="13" cy="-10" rx="4" ry="8" /></g>}
          </g>)}
          <text x="500" y="710" textAnchor="middle">Entrée</text>
          <g className="visitor-marker" style={{ transform: `translate(${ZONES[current].x - 65}px, ${ZONES[current].y + 65}px)` }} aria-hidden="true"><circle r="15" /><circle r="5" /></g>
        </svg>
        {ROOM_ORDER.map((id) => <button key={id} type="button" className="floor-room-button" lang={language}
          style={{ left: `${ZONES[id].x / 10}%`, top: `${(ZONES[id].y + 28) / 7.5}%` }}
          aria-pressed={current === id} onClick={() => go(id)}>{rooms.data?.find((r) => r.id === id)?.name || id}{' '}<span>{visited.includes(id) ? 'Passage gardé' : 'À découvrir'}</span></button>)}
      </div>
      <aside className="floor-panel" aria-live="polite">
        {selected ? <><img src={`${import.meta.env.BASE_URL}rooms/${selected.id}.webp`} alt="" decoding="async" width="600" height="450" />
          <span className="eyebrow">Vous êtes ici</span><h2 lang={language}>{selected.name}</h2><p lang={language}>{selected.description}</p>
          <Link className="btn" to={`/room/${selected.id}`}>Visiter cette salle</Link></> : <><h2>Le hall d’entrée</h2><p>Les six salles sont ouvertes. Choisissez un premier passage : le musée se souvient de vos pas.</p><Link to="/salles">Consulter la liste des salles</Link></>}
      </aside>
    </div>
    <div className="floor-directions" role="group" aria-label="Déplacer le repère">
      {[['ArrowLeft', 'Gauche'], ['ArrowUp', 'Avancer'], ['ArrowDown', 'Reculer'], ['ArrowRight', 'Droite']].map(([key, label]) => <button type="button" key={key} disabled={!NEIGHBOURS[current][key]} onClick={() => go(NEIGHBOURS[current][key])}>{label}</button>)}
    </div><p role="status">{selected ? `Vous êtes dans la salle ${selected.name}.` : 'Vous êtes dans le hall.'} {visited.length} salles parcourues sur 6.</p>
  </div>
}
