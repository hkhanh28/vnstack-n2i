import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useFetch } from '../hooks.js'
import { usePageTitle } from '../usePageTitle.js'
import { ErrorState, Loading } from '../ui.jsx'
import { roomAccent } from '../museum.js'
import { useLanguage } from '../language.js'
import Reveal from '../Reveal.jsx'
import Prologue from '../components/Prologue.jsx'
import MuseumHero from '../components/MuseumHero.jsx'
import GalleryRow from '../components/GalleryRow.jsx'
import YearFrieze from '../components/YearFrieze.jsx'
import HistoryTimeline from '../components/HistoryTimeline.jsx'
import JuryQuestions from '../components/JuryQuestions.jsx'
export default function HomePage() {
  usePageTitle('Le Musée des Réussites de l’Humanité')
  const rooms = useFetch('/rooms'), objects = useFetch('/exhibits'), language = useLanguage()
  const location = useLocation()
  const [ambient, setAmbient] = useState('#b99c6b')
  const [introSeen, setIntroSeen] = useState(() => {
    if (location.search.includes('section=frise')) return true
    try { return localStorage.getItem('vnstack.introSeen') === '1' } catch { return false }
  })
  useEffect(() => {
    if (!location.search.includes('section=frise')) return
    const timer = setTimeout(() => document.getElementById('frise')?.scrollIntoView(), 100)
    return () => clearTimeout(timer)
  }, [location.search, objects.status])
  function enter() {
    try { localStorage.setItem('vnstack.introSeen', '1') } catch { /* session only */ }
    setIntroSeen(true); window.scrollTo(0, 0)
    requestAnimationFrame(() => document.querySelector('.museum-hero h1')?.focus())
  }
  if (!introSeen) return <Prologue onDone={enter} />
  const errorState = rooms.status === 'error' ? rooms : objects.status === 'error' ? objects : null
  const exhibits = objects.data || [], roomList = rooms.data || []
  return <div className="redesign-home" style={{ '--ambient': ambient }}>
    <MuseumHero />
    <HistoryTimeline />
    <section className="object-section" id="souvenirs">
      <div className="section-heading"><div><span className="eyebrow">Les archives se réveillent</span><h2>Un objet. Une vie. Une trace.</h2></div><Link to="/salles">Voir toute la collection</Link></div>
      <p className="section-intro">Approchez-vous. Sous le voile, les souvenirs attendent votre regard.</p>
      {errorState && <ErrorState message={errorState.error} onRetry={() => { rooms.retry(); objects.retry() }} />}
      {objects.status === 'loading' && <><img className="loading-object" src={`${import.meta.env.BASE_URL}exhibits/alphabet-de-terre.webp`} alt="Un premier souvenir attend : un alphabet de terre." width="400" height="300" decoding="async" /><Loading /></>}
      {exhibits.length > 0 && <GalleryRow exhibits={exhibits} rooms={roomList} onAccent={setAmbient} />}
    </section>
    <Reveal as="section" className="rooms-section"><div className="section-heading"><h2>I. Les salles</h2><Link to="/plan">Explorer le plan</Link></div>
      <div className="room-editorial-grid">{roomList.map((room, i) => <Link key={room.id} to={`/room/${room.id}`} className="room-cover-card" style={{ '--room-c': roomAccent(room.id) }}>
        <img src={`${import.meta.env.BASE_URL}rooms/${room.id}.webp`} alt="" width="1000" height="700" decoding="async" loading="lazy" />
        <div><span className="eyebrow">Salle {String(i + 1).padStart(2, '0')} · {room.exhibit_count} objets</span><h3 lang={language}>{room.name}</h3></div>
      </Link>)}</div>
    </Reveal>
    <section className="frieze-section" id="frise"><div className="section-heading"><h2>II. La frise</h2><span>2006 — 2046</span></div>
      <p>Quarante années, et quelques silences. Survolez une année ou parcourez-la au clavier.</p><YearFrieze exhibits={exhibits} />
    </section>
    <Reveal as="section" className="notebook-invitation"><span className="eyebrow">Ce qui reste, c’est ce que l’on garde</span><h2>III. Le carnet</h2>
      <p>Rassemblez les objets qui vous parlent. Un carnet pour vous souvenir, et pour transmettre.</p><Link className="btn" to="/carnet">Ouvrir mon carnet</Link><Link to="/tour">Suivre la visite guidée</Link>
    </Reveal>
    <Reveal as="section" className="copilot-block"><span className="eyebrow">Un guide, pas un oracle</span><h2>Le guide du musée</h2>
      <p>Le Copilote répond à vos questions sur les expositions, uniquement à partir de leurs fiches. Il peut se tromper : en cas de doute, les textes du musée font autorité.</p><Link className="btn" to="/methode">Découvrir notre méthode</Link>
      <JuryQuestions />
    </Reveal>
    <Reveal as="section" className="copilot-block"><span className="eyebrow">Le hasard fait bien les choses</span><h2>La Roue du Temps</h2>
      <p>Un tour de roue ressuscite une année du musée et rapporte des jetons de mémoire.</p><Link className="btn" to="/roue">Tourner la roue</Link>
    </Reveal>
  </div>
}
