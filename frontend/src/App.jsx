import { HashRouter, Link, Route, Routes, useParams } from 'react-router-dom'
import { useFetch } from './hooks.js'
import { ErrorState, Loading, pluralExhibits } from './ui.jsx'
import ChatWidget from './ChatWidget.jsx'
import { usePageTitle } from './usePageTitle.js'
import ListPage from './pages/ListPage.jsx'

// --------------------------------------------------------------------------- //
// Router + shell (night gallery)
// --------------------------------------------------------------------------- //

export default function App() {
  return (
    <HashRouter>
      <a className="skip-link" href="#main">Aller au contenu principal</a>
      <header className="site-header">
        <div className="container header-inner">
          <Link to="/" className="site-brand">Le Musée des Réussites de l’Humanité</Link>
          <nav className="site-nav" aria-label="Navigation principale">
            <Link to="/salles" className="nav-link">Vue liste</Link>
            <Link to="/tour" className="nav-link">Visite guidée</Link>
          </nav>
        </div>
      </header>

      <main id="main" className="container">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/room/:id" element={<RoomPage />} />
          <Route path="/exhibit/:id" element={<ExhibitPage />} />
          <Route path="/salles" element={<ListPage />} />
          <Route path="/how-it-works" element={<HowItWorksPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <span>VNStack — Nuit de l’Info 2026</span>
          <Link to="/how-it-works" className="footer-link">Concernant le guide (comment ça marche)</Link>
        </div>
      </footer>

      <ChatWidget />
    </HashRouter>
  )
}

function catalogNo(index) {
  return `N° ${String(index + 1).padStart(2, '0')}`
}

// --------------------------------------------------------------------------- //
// Home (replaced in step 3 by the floor plan)
// --------------------------------------------------------------------------- //

function HomePage() {
  usePageTitle('Le Musée des Réussites de l’Humanité')
  const { status, data, error, retry } = useFetch('/rooms')

  return (
    <>
      <h1>Le Musée des Réussites de l’Humanité</h1>
      <p className="lead">
        Un parcours à travers les grandes réussites de l’humanité, d’hier et de demain.
        Choisissez une salle pour explorer ses expositions.
      </p>

      {status === 'loading' && <Loading />}
      {status === 'error' && <ErrorState message={error} onRetry={retry} />}
      {status === 'ok' && data.length === 0 && (
        <p>Aucune salle pour le moment.</p>
      )}
      {status === 'ok' && data.length > 0 && (
        <div className="card-grid">
          {data.map((room) => (
            <Link key={room.id} to={`/room/${room.id}`} className="card card-room">
              <h2>{room.name}</h2>
              <span className="badge">{pluralExhibits(room.exhibit_count)}</span>
              <p className="card-summary">{room.description}</p>
            </Link>
          ))}
        </div>
      )}
    </>
  )
}

// --------------------------------------------------------------------------- //
// Room: exhibits in one room (GET /rooms + GET /exhibits?room=:id)
// --------------------------------------------------------------------------- //

function RoomPage() {
  const { id } = useParams()
  const roomsState = useFetch('/rooms')
  const exhibitsState = useFetch(`/exhibits?room=${encodeURIComponent(id)}`)
  const room =
    roomsState.status === 'ok'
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

  return (
    <>
      <Link to="/" className="back-link">Retour à l’accueil</Link>
      <h1>{room ? room.name : id}</h1>
      {exhibitsState.data.length > 0 && (
        <p className="lead">{pluralExhibits(exhibitsState.data.length)} dans cette salle.</p>
      )}

      {exhibitsState.data.length === 0 && (
        <p>Aucune exposition dans cette salle pour le moment.</p>
      )}

      <div className="card-grid">
        {exhibitsState.data.map((ex, index) => (
          <div key={ex.id} className="fog-card">
            {/* Fog-reveal: pure CSS label+checkbox, no backend state.
                Tab to the checkbox (focus ring on the veil), Space to reveal. */}
            <input
              type="checkbox"
              id={`fog-${ex.id}`}
              className="fog-toggle"
              aria-label={`Découvrir : ${ex.name}`}
            />
            <Link to={`/exhibit/${ex.id}`} className="card card-exhibit">
              <div className="card-inner">
                <div className="card-top">
                  <span className="catalog-no">{catalogNo(index)}</span>
                  <span className="badge">{ex.year}</span>
                </div>
                <h2>{ex.name}</h2>
                <p className="card-summary">{ex.summary}</p>
                <span className="read-more">Lire la suite</span>
              </div>
            </Link>
            <label htmlFor={`fog-${ex.id}`} className="fog-screen">
              <span className="fog-hint">Cliquez pour découvrir</span>
            </label>
          </div>
        ))}
      </div>
    </>
  )
}

// --------------------------------------------------------------------------- //
// Exhibit: full detail (GET /exhibits/:id)
// --------------------------------------------------------------------------- //

function ExhibitPage() {
  const { id } = useParams()
  const { status, data, error, retry } = useFetch(`/exhibits/${encodeURIComponent(id)}`)
  usePageTitle(status === 'ok' ? data.name : 'Exposition')

  return (
    <>
      {status === 'loading' && <Loading />}
      {status === 'error' && (
        <>
          <Link to="/" className="back-link">Retour à l’accueil</Link>
          <ErrorState message={error} onRetry={retry} />
        </>
      )}
      {status === 'ok' && (
        <article className="exhibit">
          <Link to={`/room/${data.room}`} className="back-link">Retour à la salle</Link>

          <header className="exhibit-head">
            <div className="title-row">
              <h1>{data.name}</h1>
              <span className="badge">Année {data.year}</span>
            </div>
            <p className="lead">{data.summary}</p>
          </header>

          <section>
            <h2>L’histoire</h2>
            <p>{data.story}</p>
          </section>

          <section>
            <h2>L’inventeur</h2>
            <p>{data.inventor}</p>
          </section>

          <section>
            <h2>Impact</h2>
            <p>{data.impact}</p>
          </section>
        </article>
      )}
    </>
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
