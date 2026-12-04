import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useFetch } from '../hooks.js'
import { usePageTitle } from '../usePageTitle.js'
import { useLanguage } from '../language.js'
import { ErrorState, Loading } from '../ui.jsx'
import { ROOM_ORDER, roomAccent } from '../museum.js'
import { useReducedMotion } from '../visuals.js'
import { NEIGHBOURS, roomPath, ZONES } from '../floorPlan.js'

export default function PlanPage() {
  usePageTitle('Le plan — Gardien de mémoire')
  const rooms = useFetch('/rooms'), reduced = useReducedMotion(), language = useLanguage()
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
  const selected = rooms.data?.find((room) => room.id === current)
  function go(id) { setPath(roomPath(current, id)) }
  const connections = Object.entries(NEIGHBOURS).flatMap(([from, neighbours]) => Object.values(neighbours)
    .filter((to) => from < to).map((to) => [from, to]))
  return <article className="floor-page">
    <span className="eyebrow">Une autre façon de retrouver les objets</span><h1>Le plan du musée</h1>
    <p className="lead">Touchez une salle, ou avancez avec les flèches. Votre passage laisse une petite trace.</p>
    {rooms.status === 'loading' && <Loading />}
    {rooms.status === 'error' && <ErrorState message={rooms.error} onRetry={rooms.retry} />}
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
          {connections.map(([from,to]) => <path key={`${from}-${to}`} className="floor-passage" d={`M${ZONES[from].x-65} ${ZONES[from].y+65}L${ZONES[to].x-65} ${ZONES[to].y+65}`} />)}
          {ROOM_ORDER.map((id, i) => <g key={id} style={{ '--room-c': roomAccent(id) }}>
            <polygon points={ZONES[id].points} className={`floor-zone${id === current ? ' selected' : ''}`} />
            <text x={ZONES[id].x} y={ZONES[id].y - 10} textAnchor="middle">{String(i+1).padStart(2,'0')}</text>
            {visited.includes(id) && <g aria-hidden="true" className="footprints" transform={`translate(${ZONES[id].x - 30} ${ZONES[id].y + 60})`}><ellipse rx="4" ry="8" /><ellipse cx="13" cy="-10" rx="4" ry="8" /></g>}
          </g>)}
          <text x="500" y="710" textAnchor="middle">Entrée</text>
          <g className="visitor-marker" style={{ transform: `translate(${ZONES[current].x - 65}px, ${ZONES[current].y+65}px)` }} aria-hidden="true"><circle r="15" /><circle r="5" /></g>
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
      {[['ArrowLeft','Gauche'],['ArrowUp','Avancer'],['ArrowDown','Reculer'],['ArrowRight','Droite']].map(([key,label]) => <button type="button" key={key} disabled={!NEIGHBOURS[current][key]} onClick={() => go(NEIGHBOURS[current][key])}>{label}</button>)}
    </div><p role="status">{selected ? `Vous êtes dans la salle ${selected.name}.` : 'Vous êtes dans le hall.'} {visited.length} salles parcourues sur 6.</p>
  </article>
}
