import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { HashRouter, Link, Route, Routes, useLocation } from 'react-router-dom'
import ChatWidget from './ChatWidget.jsx'
import MemoryBar from './components/MemoryBar.jsx'
import LanguageControl from './components/LanguageControl.jsx'
import { usePageTitle } from './usePageTitle.js'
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
import { useReducedMotion } from './visuals.js'

// --------------------------------------------------------------------------- //
// Router + shell (night gallery)
// --------------------------------------------------------------------------- //

export default function App() {
  return (
    <HashRouter>
      <a className="skip-link" href="#main" onClick={(event) => { event.preventDefault(); document.getElementById('main')?.focus() }}>Aller au contenu principal</a>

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
          <nav className="site-nav" aria-label="Navigation principale">
            <Link to="/" className="nav-link">Salles</Link>
            <Link to="/tour" className="nav-link">Visite guidée</Link>
            <Link to="/?section=frise" className="nav-link">Frise</Link>
            <Link to="/plan" className="nav-link">Le plan</Link>
            <Link to="/histoire" className="nav-link">Histoire</Link>
            <Link to="/how-it-works" className="nav-link">Comment ça marche</Link>
            <Link to="/salles" className="nav-link">Vue liste</Link>
            <Link to="/carnet" className="nav-link">Mon carnet</Link>
          </nav>
          <LanguageControl />
        </div>
        <div className="container">
          <MemoryBar />
        </div>
      </header>

      <main id="main" className="container" tabIndex={-1}>
        <RouteStage />
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <span>Nuit de l’Info 2026 — VNStack</span>
          <Link to="/how-it-works" className="footer-link">Comment ça marche</Link>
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
          <Route path="/histoire" element={<HistoryPage />} />
          <Route path="/jalon/:id" element={<MilestonePage />} />
          <Route path="/chapitre/:id" element={<ChapterPage />} />
          <Route path="/parcours" element={<ToursPage />} />
          <Route path="/quiz" element={<QuizPage />} />
          <Route path="/glossaire" element={<GlossaryPage />} />
          <Route path="/voix" element={<VoicesPage />} />
          <Route path="/how-it-works" element={<HowItWorksPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
  </div>
}

function MuseumBrand() {
  const [idle, setIdle] = useState(false), reduced = useReducedMotion()
  useEffect(() => {
    if (reduced) return
    let timer
    const active = () => { setIdle(false); clearTimeout(timer); timer = setTimeout(() => setIdle(true), 12000) }
    active()
    const events = ['pointermove','pointerdown','keydown','scroll']
    events.forEach((name) => window.addEventListener(name, active, { passive: true }))
    return () => { clearTimeout(timer); events.forEach((name) => window.removeEventListener(name, active)) }
  }, [reduced])
  return <Link to="/" className={`site-brand${idle ? ' museum-idle' : ''}`} aria-label="Le Musée des Réussites de l’Humanité"><span aria-hidden="true">Le Musée des Réussites de l’Humanit<span className="fading-letter">é</span></span></Link>
}

// --------------------------------------------------------------------------- //
// How it works: honest explanation of the AI guide (Copilote)
// --------------------------------------------------------------------------- //

function HowItWorksPage() {
  usePageTitle('Comment ça marche ? — Le guide du musée')

  return (
    <article className="how-it-works">
      <Link to="/" className="back-link">Retour à l’accueil</Link>
      <h1>Comment ça marche ?</h1>
      <p className="lead">
        Tout sur le guide du musée (Copilote) : ce qu’il fait, ce qu’il sait, ses limites.
      </p>

      <section>
        <h2>Ce que fait l’assistant</h2>
        <p>
          Le guide répond à vos questions sur les expositions du musée : il vous parle
          des objets, de leur année et de leur salle. Il est conçu pour répondre
          uniquement à partir du catalogue du musée, rien d’autre.
        </p>
      </section>

      <section>
        <h2>Les données utilisées</h2>
        <p>
          Seul le catalogue du musée est utilisé : les 36 expositions, leur nom, leur
          année, leur salle et leur résumé. Votre question est envoyée au fournisseur
          d’IA uniquement pour obtenir une réponse ; aucune donnée personnelle n’est
          demandée, conservée ou partagée.
        </p>
      </section>

      <section>
        <h2>Ses limites</h2>
        <p>
          Comme toute IA, le guide peut se tromper, être imprécis ou mal comprendre
          une question. Les règles du guide interdisent d’inventer des expositions,
          des dates ou des personnes : vérifiez toujours sur la fiche de l’objet.
          N’essayez pas de lui faire quitter son rôle : il est programmé pour
          l’ignorer et pour ne jamais révéler de secrets techniques.
        </p>
      </section>

      <section>
        <h2>Si l’IA est indisponible (mode dégradé)</h2>
        <p>
          Quand l’assistant IA est éteint, trop lent ou en maintenance, le musée
          bascule automatiquement sur un mode simple : une recherche par mots-clés
          dans les noms et résumés du catalogue. La réponse affiche alors le badge
          « Réponse simplifiée (IA indisponible) ». Le site ne s’arrête jamais.
        </p>
      </section>

      <section>
        <h2>Votre vie privée</h2>
        <p>
          Aucune donnée personnelle n’est stockée. Le musée limite simplement
          l’usage de l’IA (un quota quotidien et un rythme maximal par visiteur)
          pour protéger le service et son coût.
        </p>
      </section>
    </article>
  )
}

// --------------------------------------------------------------------------- //
// Fallback — never a blank route
// --------------------------------------------------------------------------- //

function NotFoundPage() {
  usePageTitle('Page introuvable')
  return (
    <>
      <h1>Page introuvable</h1>
      <p>Cette page n’existe pas ou n’est plus disponible.</p>
      <Link to="/" className="btn">Retour à l’accueil</Link>
    </>
  )
}
