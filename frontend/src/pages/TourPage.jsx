// /tour — a chronological walk: one exhibit per screen, full-bleed,
// prev/next, progress bar, keyboard arrows.
import { useState, useSyncExternalStore } from 'react'
import { Link } from 'react-router-dom'
import { useFetch } from '../hooks.js'
import { ErrorState, Loading } from '../ui.jsx'
import { usePageTitle } from '../usePageTitle.js'
import { useExhibitAccent } from '../visuals.js'
import * as revealStore from '../revealStore.js'
import ExhibitVisual from '../components/ExhibitVisual.jsx'
import { useLanguage } from '../language.js'

export default function TourPage() {
  usePageTitle('Visite guidée — 2006 à 2046')
  const { status, data, error, retry } = useFetch('/exhibits')
  const [index, setIndex] = useState(0)
  const language = useLanguage()
  useSyncExternalStore(revealStore.subscribe, revealStore.getSnapshot)
  const tour = status === 'ok' ? [...data].sort((a, b) => a.year - b.year || a.name.localeCompare(b.name)) : []
  const total = tour.length
  const safeIndex = total ? ((index % total) + total) % total : 0
  const current = tour[safeIndex]
  const accent = useExhibitAccent(current)

  if (status === 'loading' || status === 'idle') return <Loading />
  if (status === 'error') {
    return (
      <>
        <Link to="/" className="back-link">Retour à l’accueil</Link>
        <ErrorState message={error} onRetry={retry} />
      </>
    )
  }


  function go(dir) {
    setIndex((i) => (total ? ((i + dir + total) % total) : 0))
  }

  function onKeyDown(e) {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(1) }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1) }
  }

  if (!current) return <p>Aucune exposition à visiter pour le moment.</p>

  const pct = Math.round(((safeIndex + 1) / total) * 100)

  return (
    <div
      className="tour"
      role="region"
      tabIndex={0}
      onKeyDown={onKeyDown}
      aria-label="Visite guidée chronologique. Utilisez les flèches gauche et droite pour naviguer."
      style={{ '--room-c': accent, '--exhibit-c': accent }}
    >
      <div key={current.id} className="tour-screen">
        <ExhibitVisual exhibit={current} room={current.room} className="vis-full" eager />
        <div className="tour-overlay" aria-hidden="true" />
        <div className="tour-info">
          <span className="badge">Année {current.year}</span>
          <h1 lang={language}>{current.name}</h1>
          <p lang={language}>{current.summary}</p>
          <p className="memory-status">{revealStore.getRevealedIds().includes(current.id) ? 'Souvenir restitué' : 'En train de s’effacer'}</p>
          <Link to={`/exhibit/${current.id}`} className="btn">
            Voir la fiche
          </Link>
        </div>
      </div>

      <div className="tour-bar" aria-hidden="true">
        <span className="tour-bar-fill" style={{ width: `${pct}%` }} />
      </div>

      <div className="tour-controls">
        <button type="button" className="tour-arrow" onClick={() => go(-1)}>
          <span aria-hidden="true">←</span>
          <span className="visually-hidden">Exposition précédente</span>
        </button>
        <p className="tour-counter" role="progressbar"
           aria-valuemin={1} aria-valuemax={total} aria-valuenow={safeIndex + 1}
           aria-label="Progression de la visite">
          {safeIndex + 1} / {total}
        </p>
        <button type="button" className="tour-arrow" onClick={() => go(1)}>
          <span aria-hidden="true">→</span>
          <span className="visually-hidden">Exposition suivante</span>
        </button>
      </div>
    </div>
  )
}
