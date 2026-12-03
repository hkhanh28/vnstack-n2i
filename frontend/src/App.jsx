import { useEffect } from 'react'
import { HashRouter, Link, Route, Routes, useParams } from 'react-router-dom'
import { useFetch } from './hooks.js'
import { ErrorState, Loading, pluralExhibits } from './ui.jsx'

// --------------------------------------------------------------------------- //
// Router + shell
// --------------------------------------------------------------------------- //

export default function App() {
  return (
    <HashRouter>
      <a className="skip-link" href="#main">Aller au contenu principal</a>
      <header className="site-header">
        <div className="container header-inner">
          <Link to="/" className="site-brand">Le Musée des Réussites de l’Humanité</Link>
        </div>
      </header>

      <main id="main" className="container">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/room/:id" element={<RoomPage />} />
          <Route path="/exhibit/:id" element={<ExhibitPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>

      <footer className="site-footer">
        <div className="container">VNStack — Nuit de l’Info 2026</div>
      </footer>
    </HashRouter>
  )
}

function usePageTitle(title) {
  useEffect(() => {
    document.title = title
  }, [title])
}

function catalogNo(index) {
  return `N° ${String(index + 1).padStart(2, '0')}`
}

// --------------------------------------------------------------------------- //
// Home: title + intro + room grid (GET /rooms)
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
