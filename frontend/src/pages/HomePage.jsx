import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useFetch } from '../hooks.js'
import { usePageTitle } from '../usePageTitle.js'
import { ErrorState, Loading } from '../ui.jsx'
import { roomAccent } from '../museum.js'
import { useLanguage } from '../language.js'
import { useT } from '../i18n.js'
import Reveal from '../Reveal.jsx'
import Prologue from '../components/Prologue.jsx'
import MuseumHero from '../components/MuseumHero.jsx'
import GalleryRow from '../components/GalleryRow.jsx'
import YearFrieze from '../components/YearFrieze.jsx'
import HistoryTimeline from '../components/HistoryTimeline.jsx'
import JuryQuestions from '../components/JuryQuestions.jsx'
export default function HomePage() {
  const t = useT()
  usePageTitle(t('home.title'))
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
      <div className="section-heading"><div><span className="eyebrow">{t('home.archivesEyebrow')}</span><h2>{t('home.objectsTitle')}</h2></div><Link to="/salles">{t('home.allCollection')}</Link></div>
      <p className="section-intro">{t('home.objectsIntro')}</p>
      {errorState && <ErrorState message={errorState.error} onRetry={() => { rooms.retry(); objects.retry() }} />}
      {objects.status === 'loading' && <><img className="loading-object" src={`${import.meta.env.BASE_URL}exhibits/alphabet-de-terre.webp`} alt={t('home.loadingAlt')} width="400" height="300" decoding="async" /><Loading /></>}
      {exhibits.length > 0 && <GalleryRow exhibits={exhibits} rooms={roomList} onAccent={setAmbient} />}
    </section>
    <Reveal as="section" className="rooms-section"><div className="section-heading"><h2>{t('home.roomsTitle')}</h2><Link to="/plan">{t('home.explorePlan')}</Link></div>
      <div className="room-editorial-grid">{roomList.map((room, i) => <Link key={room.id} to={`/room/${room.id}`} className="room-cover-card" style={{ '--room-c': roomAccent(room.id) }}>
        <img src={`${import.meta.env.BASE_URL}rooms/${room.id}.webp`} alt="" width="1000" height="700" decoding="async" loading="lazy" />
        <div><span className="eyebrow">{t('home.roomCard', { number: String(i + 1).padStart(2, '0'), count: room.exhibit_count })}</span><h3 lang={language}>{room.name}</h3></div>
      </Link>)}</div>
    </Reveal>
    <section className="frieze-section" id="frise"><div className="section-heading"><h2>{t('home.friezeTitle')}</h2><span>2006 — 2046</span></div>
      <p>{t('home.friezeIntro')}</p><YearFrieze exhibits={exhibits} />
    </section>
    <Reveal as="section" className="notebook-invitation"><span className="eyebrow">{t('home.carnetEyebrow')}</span><h2>{t('home.carnetTitle')}</h2>
      <p>{t('home.carnetIntro')}</p><Link className="btn" to="/carnet">{t('home.openCarnet')}</Link><Link to="/tour">{t('home.followTour')}</Link>
    </Reveal>
    <Reveal as="section" className="copilot-block"><span className="eyebrow">{t('home.copilotEyebrow')}</span><h2>{t('home.copilotTitle')}</h2>
      <p>{t('home.copilotText')}</p><Link className="btn" to="/methode">{t('home.methodCta')}</Link>
      <JuryQuestions />
    </Reveal>
    <Reveal as="section" className="copilot-block"><span className="eyebrow">{t('home.wheelEyebrow')}</span><h2>{t('home.wheelTitle')}</h2>
      <p>{t('home.wheelIntro')}</p><Link className="btn" to="/roue">{t('home.spinCta')}</Link>
    </Reveal>
  </div>
}
