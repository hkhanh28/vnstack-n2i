import { HashRouter, Link, Route, Routes, useLocation } from 'react-router-dom'
import { useEffect, useSyncExternalStore } from 'react'
import ChatWidget from './ChatWidget.jsx'
import MemoryBar from './components/MemoryBar.jsx'
import { usePageTitle } from './usePageTitle.js'
import ListPage from './pages/ListPage.jsx'
import HomePage from './pages/HomePage.jsx'
import RoomPage from './pages/RoomPage.jsx'
import ExhibitPage from './pages/ExhibitPage.jsx'
import TourPage from './pages/TourPage.jsx'
import CarnetPage from './pages/CarnetPage.jsx'
import RouePage from './pages/RouePage.jsx'
import * as registerStore from './registerStore.js'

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

// 250 ms crossfade between routes: keyed by location so each navigation
// remounts the page with a fade-in.
function AnimatedRoutes() {
  const location = useLocation()
  return (
    <div key={location.pathname + location.search} className="route-fade">
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/room/:id" element={<RoomPage />} />
        <Route path="/exhibit/:id" element={<ExhibitPage />} />
        <Route path="/salles" element={<ListPage />} />
        <Route path="/tour" element={<TourPage />} />
        <Route path="/carnet" element={<CarnetPage />} />
        <Route path="/roue" element={<RouePage />} />
        <Route path="/methode" element={<MethodPage />} />
        <Route path="/how-it-works" element={<HowItWorksPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </div>
  )
}

export default function App() {
  const register = useSyncExternalStore(
    registerStore.subscribe,
    registerStore.getSnapshot
  )

  // The kid register drives global CSS (bigger text, softened fog, bigger
  // tiles) through a class on <html>.
  useEffect(() => {
    document.documentElement.classList.toggle('kid-mode', register === 'kids')
    return () => document.documentElement.classList.remove('kid-mode')
  }, [register])

  return (
    <HashRouter>
      <a className="skip-link" href="#main">Aller au contenu principal</a>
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
          <Link to="/" className="site-brand">Le Musée des Réussites de l’Humanité</Link>
          <nav className="site-nav" aria-label="Navigation principale">
            {register === 'kids' ? (
              <>
                <Link to="/" className="nav-link">Accueil</Link>
                {ROOM_LINKS.map((room) => (
                  <Link key={room.id} to={`/room/${room.id}`} className="nav-link">
                    {room.name}
                  </Link>
                ))}
                <Link to="/roue" className="nav-link">La Roue</Link>
                <Link to="/carnet" className="nav-link">Mon carnet</Link>
              </>
            ) : (
              <>
                <Link to="/" className="nav-link">Salles</Link>
                <Link to="/tour" className="nav-link">Visite guidée</Link>
                <Link to="/roue" className="nav-link">La Roue</Link>
                <Link to="/" className="nav-link">Frise</Link>
                <Link to="/how-it-works" className="nav-link">Comment ça marche</Link>
                <Link to="/salles" className="nav-link">Vue liste</Link>
                <Link to="/carnet" className="nav-link">Mon carnet</Link>
              </>
            )}
          </nav>
          <label className="register-toggle">
            <input
              type="checkbox"
              checked={register === 'kids'}
              onChange={(e) =>
                registerStore.setRegister(e.target.checked ? 'kids' : 'adult')
              }
            />
            <span>Mode enfant</span>
            <span className="visually-hidden" aria-live="polite">
              {register === 'kids' ? 'Mode enfant activé' : 'Mode adulte activé'}
            </span>
          </label>
        </div>
        <div className="container">
          <MemoryBar />
        </div>
      </header>

      <main id="main" className="container">
        <AnimatedRoutes />
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <span>Nuit de l’Info 2026 — VNStack</span>
          <Link to="/methode" className="footer-link">Notre méthode</Link>
          <Link to="/how-it-works" className="footer-link">Comment ça marche</Link>
        </div>
      </footer>

      <ChatWidget />
    </HashRouter>
  )
}

// --------------------------------------------------------------------------- //
// Méthode : comment fonctionne le guide IA (Copilote), en français clair
// --------------------------------------------------------------------------- //

function MethodPage() {
  usePageTitle('Notre méthode — le guide du musée')

  return (
    <article className="how-it-works">
      <Link to="/" className="back-link">Retour à l’accueil</Link>
      <h1>Notre méthode</h1>
      <p className="lead">
        Comment fonctionne le guide du musée (Copilote), ce qui quitte votre
        navigateur, combien il coûte en appels, et ce qu’il ne sait pas faire.
      </p>

      <section>
        <h2>Le modèle</h2>
        <p>
          Le guide utilise le modèle <strong>deepseek/deepseek-v4-flash-0731</strong>,
          appelé via OpenRouter. Il reçoit votre question et le catalogue du musée,
          et répond uniquement à partir de ces fiches.
        </p>
      </section>

      <section>
        <h2>Ce qui quitte votre navigateur</h2>
        <p>
          Seuls deux éléments quittent votre navigateur : le texte de votre
          question et la liste des titres d’expositions du musée. Aucun cookie
          de suivi n’est déposé, aucune adresse IP n’est stockée, aucun compte
          n’est demandé.
        </p>
      </section>

      <section>
        <h2>Le coût d’une visite</h2>
        <p>
          Une question coûte un appel IA. L’usage est protégé : un plafond
          quotidien de 300 appels pour tout le musée et une limite de 10
          questions par minute et par adresse IP. Au-delà, le guide bascule en
          mode simplifié au lieu de refuser la visite.
        </p>
      </section>

      <section>
        <h2>Les limites connues</h2>
        <p>
          Le modèle peut se tromper, notamment sur les dates. Les fiches du
          musée restent la source de vérité : si un doute apparaît, vérifiez sur
          la fiche de l’objet. Le guide ne cite jamais une exposition qui n’est
          pas dans le catalogue.
        </p>
      </section>

      <section>
        <h2>Le mode dégradé</h2>
        <p>
          Quand l’IA est indisponible — clé manquante, plafond atteint, panne du
          fournisseur, réponse trop lente — le guide bascule sur une recherche
          par mots-clés dans les fiches et l’annonce clairement avec le badge
          « Réponse simplifiée (IA indisponible) ». Le musée ne s’arrête jamais.
        </p>
      </section>
    </article>
  )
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
