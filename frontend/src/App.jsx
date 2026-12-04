import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { flushSync } from 'react-dom'
import { HashRouter, Link, Route, Routes, useLocation } from 'react-router-dom'
import ChatWidget from './ChatWidget.jsx'
import MemoryBar from './components/MemoryBar.jsx'
import LanguageControl from './components/LanguageControl.jsx'
import { usePageTitle } from './usePageTitle.js'
import { useT } from './i18n.js'
import ListPage from './pages/ListPage.jsx'
import HomePage from './pages/HomePage.jsx'
import RoomPage from './pages/RoomPage.jsx'
import ExhibitPage from './pages/ExhibitPage.jsx'
import TourPage from './pages/TourPage.jsx'
import CarnetPage from './pages/CarnetPage.jsx'
import PlanPage from './pages/PlanPage.jsx'
import HistoryPage from './pages/HistoryPage.jsx'
import MilestonePage from './pages/MilestonePage.jsx'
import ChapterPage from './pages/ChapterPage.jsx'
import ToursPage from './pages/ToursPage.jsx'
import QuizPage from './pages/QuizPage.jsx'
import GlossaryPage from './pages/GlossaryPage.jsx'
import VoicesPage from './pages/VoicesPage.jsx'
import KidsStoryPage from './pages/KidsStoryPage.jsx'
import CreditsPage from './pages/CreditsPage.jsx'
import { KidDecor } from './components/MuseumArtwork.jsx'
import { useReducedMotion } from './visuals.js'
import RouePage from './pages/RouePage.jsx'
import * as registerStore from './registerStore.js'
import JuryQuestions from './components/JuryQuestions.jsx'

// The six rooms, by id (kid mode keeps only these + home + carnet).
const ROOM_LINKS = [
  { id: 'energy', name: 'Énergie' },
  { id: 'health', name: 'Santé' },
  { id: 'space', name: 'Espace' },
  { id: 'society', name: 'Société' },
  { id: 'nature', name: 'Nature' },
  { id: 'culture', name: 'Culture' },
]

// --------------------------------------------------------------------------- //
// Router + shell (night gallery)
// --------------------------------------------------------------------------- //

export default function App() {
  const register = useSyncExternalStore(
    registerStore.subscribe,
    registerStore.getSnapshot
  )
  const t = useT()

  // The kid register drives global CSS (bigger text, softened fog, bigger
  // tiles) through a class on <html>.
  useEffect(() => {
    document.documentElement.classList.toggle('kid-mode', register === 'kids')
    return () => document.documentElement.classList.remove('kid-mode')
  }, [register])

  return (
    <HashRouter>
      <a className="skip-link" href="#main" onClick={(event) => { event.preventDefault(); document.getElementById('main')?.focus() }}>{t('nav.skip')}</a>

      {/* decorative layers: grain and fog */}
      <div className="deco-grain" aria-hidden="true">
        <svg aria-hidden="true" focusable="false">
          <filter id="grain-f">
            <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch" />
            <feColorMatrix type="saturate" values="0" />
          </filter>
          <rect width="100%" height="100%" filter="url(#grain-f)" />
        </svg>
      </div>
      <div className="deco-fog" aria-hidden="true">
        <span className="deco-fog-blob deco-fog-blob-a" />
        <span className="deco-fog-blob deco-fog-blob-b" />
      </div>

      <header className="site-header">
        <div className="container header-inner">
          <MuseumBrand />
          <nav className="site-nav" aria-label={t('nav.aria')}>
            {register === 'kids' ? (
              <>
                <Link to="/" className="nav-link">{t('nav.home')}</Link>
                <Link to="/histoires" className="nav-link">{t('nav.stories')}</Link>
                {ROOM_LINKS.map((room) => (
                  <Link key={room.id} to={`/room/${room.id}`} className="nav-link">
                    {t(`rooms.${room.id}`)}
                  </Link>
                ))}
                <Link to="/roue" className="nav-link">{t('nav.wheel')}</Link>
                <Link to="/carnet" className="nav-link">{t('nav.carnet')}</Link>
              </>
            ) : (
              <>
                <Link to="/" className="nav-link">{t('nav.rooms')}</Link>
                <Link to="/tour" className="nav-link">{t('nav.tour')}</Link>
                <Link to="/roue" className="nav-link">{t('nav.wheel')}</Link>
                <Link to="/?section=frise" className="nav-link">{t('nav.frieze')}</Link>
                <Link to="/plan" className="nav-link">{t('nav.plan')}</Link>
                <Link to="/histoire" className="nav-link">{t('nav.history')}</Link>
                <Link to="/histoires" className="nav-link">{t('nav.stories')}</Link>
                <Link to="/how-it-works" className="nav-link">{t('nav.how')}</Link>
                <Link to="/salles" className="nav-link">{t('nav.list')}</Link>
                <Link to="/carnet" className="nav-link">{t('nav.carnet')}</Link>
              </>
            )}
          </nav>
          <LanguageControl />
          <label className="register-toggle">
            <input
              type="checkbox"
              checked={register === 'kids'}
              onChange={(e) =>
                registerStore.setRegister(e.target.checked ? 'kids' : 'adult')
              }
            />
            <span>{t('nav.kidMode')}</span>
            <span className="visually-hidden" aria-live="polite">
              {register === 'kids' ? t('nav.kidOn') : t('nav.adultOn')}
            </span>
          </label>
        </div>
        <div className="container">
          <MemoryBar />
        </div>
      </header>

      <main id="main" className="container" tabIndex={-1}>
        {register === 'kids' && <KidDecor />}
        <RouteStage />
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <span>{t('footer.name')}</span>
          <Link to="/methode" className="footer-link">{t('footer.method')}</Link>
          <Link to="/how-it-works" className="footer-link">{t('footer.how')}</Link>
          <Link to="/credits" className="footer-link">{t('histImg.credits')}</Link>
        </div>
      </footer>

      <ChatWidget />
    </HashRouter>
  )
}

function RouteStage() {
  const location = useLocation(), reduced = useReducedMotion()
  const identity = `${location.key}:${location.pathname}:${location.search}:${location.hash}`
  const [pageLocation, setPageLocation] = useState(location)
  const rendered = useRef(identity)
  useEffect(() => {
    if (rendered.current === identity) return
    let active = true
    const change = () => {
      if (!active) return
      rendered.current = identity
      flushSync(() => setPageLocation(location))
      window.scrollTo(0, 0)
      document.getElementById('main')?.focus({ preventScroll: true })
    }
    let transition
    if (!reduced && document.startViewTransition) {
      transition = document.startViewTransition(change)
      transition.ready.catch(() => {})
      transition.finished.catch(() => {})
      transition.updateCallbackDone.catch(() => {})
    } else change()
    return () => { active = false; transition?.skipTransition() }
  }, [location, reduced, identity])
  return <div className="route-stage" key={`${pageLocation.key}:${pageLocation.pathname}:${pageLocation.search}`}>
        <Routes location={pageLocation}>
          <Route path="/" element={<HomePage />} />
          <Route path="/room/:id" element={<RoomPage />} />
          <Route path="/exhibit/:id" element={<ExhibitPage />} />
          <Route path="/salles" element={<ListPage />} />
          <Route path="/tour" element={<TourPage />} />
          <Route path="/carnet" element={<CarnetPage />} />
          <Route path="/plan" element={<PlanPage />} />
          <Route path="/roue" element={<RouePage />} />
          <Route path="/methode" element={<MethodPage />} />
          <Route path="/histoire" element={<HistoryPage />} />
          <Route path="/jalon/:id" element={<MilestonePage />} />
          <Route path="/chapitre/:id" element={<ChapterPage />} />
          <Route path="/parcours" element={<ToursPage />} />
          <Route path="/quiz" element={<QuizPage />} />
          <Route path="/glossaire" element={<GlossaryPage />} />
          <Route path="/voix" element={<VoicesPage />} />
          <Route path="/histoires" element={<KidsStoryPage />} />
          <Route path="/how-it-works" element={<HowItWorksPage />} />
          <Route path="/credits" element={<CreditsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
  </div>
}

function MuseumBrand() {
  const [idle, setIdle] = useState(false), reduced = useReducedMotion(), t = useT()
  useEffect(() => {
    if (reduced) return
    let timer
    const active = () => { setIdle(false); clearTimeout(timer); timer = setTimeout(() => setIdle(true), 12000) }
    active()
    const events = ['pointermove','pointerdown','keydown','scroll']
    events.forEach((name) => window.addEventListener(name, active, { passive: true }))
    return () => { clearTimeout(timer); events.forEach((name) => window.removeEventListener(name, active)) }
  }, [reduced])
  return <Link to="/" className={`site-brand${idle ? ' museum-idle' : ''}`} aria-label={t('brand.label')}><span aria-hidden="true">{t('brand.prefix')}<span className="fading-letter">{t('brand.fading')}</span></span></Link>
}

// --------------------------------------------------------------------------- //
// Méthode : comment fonctionne le guide IA (Copilote), en français clair
// --------------------------------------------------------------------------- //

function MethodPage() {
  const t = useT()
  usePageTitle(t('method.docTitle'))

  return (
    <article className="how-it-works">
      <Link to="/" className="back-link">{t('method.back')}</Link>
      <h1>{t('method.title')}</h1>
      <p className="lead">
        {t('method.lead')}
      </p>

      <section>
        <h2>{t('method.modelTitle')}</h2>
        <p>
          {t('method.modelPre')}<strong>{t('method.modelName')}</strong>{t('method.modelPost')}
        </p>
      </section>

      <section>
        <h2>{t('method.dataTitle')}</h2>
        <p>
          {t('method.dataText')}
        </p>
      </section>

      <section>
        <h2>{t('method.costTitle')}</h2>
        <p>
          {t('method.costText')}
        </p>
      </section>

      <section>
        <h2>{t('method.limitsTitle')}</h2>
        <p>
          {t('method.limitsText')}
        </p>
      </section>

      <section>
        <h2>{t('method.degradedTitle')}</h2>
        <p>
          {t('method.degradedText')}
        </p>
      </section>

      <JuryQuestions />
    </article>
  )
}

// --------------------------------------------------------------------------- //
// How it works: honest explanation of the AI guide (Copilote)
// --------------------------------------------------------------------------- //

function HowItWorksPage() {
  const t = useT()
  usePageTitle(t('how.docTitle'))

  return (
    <article className="how-it-works">
      <Link to="/" className="back-link">{t('how.back')}</Link>
      <h1>{t('how.title')}</h1>
      <p className="lead">
        {t('how.lead')}
      </p>

      <section>
        <h2>{t('how.doesTitle')}</h2>
        <p>
          {t('how.doesText')}
        </p>
      </section>

      <section>
        <h2>{t('how.dataTitle')}</h2>
        <p>
          {t('how.dataText')}
        </p>
      </section>

      <section>
        <h2>{t('how.limitsTitle')}</h2>
        <p>
          {t('how.limitsText')}
        </p>
      </section>

      <section>
        <h2>{t('how.degradedTitle')}</h2>
        <p>
          {t('how.degradedText')}
        </p>
      </section>

      <section>
        <h2>{t('how.privacyTitle')}</h2>
        <p>
          {t('how.privacyText')}
        </p>
      </section>
    </article>
  )
}

// --------------------------------------------------------------------------- //
// Fallback — never a blank route
// --------------------------------------------------------------------------- //

function NotFoundPage() {
  const t = useT()
  usePageTitle(t('notfound.title'))
  return (
    <>
      <h1>{t('notfound.title')}</h1>
      <p>{t('notfound.text')}</p>
      <Link to="/" className="btn">{t('notfound.back')}</Link>
    </>
  )
}
