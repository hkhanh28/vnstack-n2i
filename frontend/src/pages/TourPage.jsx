// /tour — a chronological walk: one exhibit per screen, full-bleed,
// prev/next, progress bar, keyboard arrows.
import { useSyncExternalStore } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useFetch } from '../hooks.js'
import { ErrorState, Loading } from '../ui.jsx'
import { usePageTitle } from '../usePageTitle.js'
import { useExhibitAccent } from '../visuals.js'
import * as revealStore from '../revealStore.js'
import ExhibitVisual from '../components/ExhibitVisual.jsx'
import { useLanguage } from '../language.js'
import { useT } from '../i18n.js'

export default function TourPage() {
  const t = useT()
  usePageTitle(t('tour.docTitle'))
  const { status, data, error, retry } = useFetch('/exhibits')
  // The step lives in the URL (#/tour?n=5) so coming back from an exhibit's
  // page with the browser's Back button returns to the same step.
  const [params, setParams] = useSearchParams()
  const index = Math.max(0, (Number.parseInt(params.get('n'), 10) || 1) - 1)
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
        <Link to="/" className="back-link">{t('tour.back')}</Link>
        <ErrorState message={error} onRetry={retry} />
      </>
    )
  }


  function go(dir) {
    const next = total ? ((safeIndex + dir + total) % total) : 0
    setParams({ n: String(next + 1) }, { replace: true })
  }

  function onKeyDown(e) {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(1) }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1) }
  }

  if (!current) return <p>{t('tour.empty')}</p>

  const pct = Math.round(((safeIndex + 1) / total) * 100)

  return (
    <div
      className="tour"
      role="region"
      onKeyDown={onKeyDown}
      aria-label={t('tour.aria')}
      style={{ '--room-c': accent, '--exhibit-c': accent }}
    >
      <div key={current.id} className="tour-screen">
        <ExhibitVisual exhibit={current} room={current.room} className="vis-full" eager />
        <div className="tour-overlay" aria-hidden="true" />
        <div className="tour-info">
          <span className="badge">{t('tour.year', { year: current.year })}</span>
          <h1 lang={language}>{current.name}</h1>
          <p lang={language}>{current.summary}</p>
          <p className="memory-status">{revealStore.getRevealedIds().includes(current.id) ? t('status.restored') : t('status.fading')}</p>
          <Link to={`/exhibit/${current.id}`} className="btn">
            {t('tour.fiche')}
          </Link>
        </div>
      </div>

      <div className="tour-bar" aria-hidden="true">
        <span className="tour-bar-fill" style={{ width: `${pct}%` }} />
      </div>

      <div className="tour-controls">
        <button type="button" className="tour-arrow" onClick={() => go(-1)}>
          <span aria-hidden="true">←</span>
          <span className="visually-hidden">{t('tour.prev')}</span>
        </button>
        <p className="tour-counter" role="progressbar"
           aria-valuemin={1} aria-valuemax={total} aria-valuenow={safeIndex + 1}
           aria-label={t('tour.progress')}>
          {safeIndex + 1} / {total}
        </p>
        <button type="button" className="tour-arrow" onClick={() => go(1)}>
          <span aria-hidden="true">→</span>
          <span className="visually-hidden">{t('tour.next')}</span>
        </button>
      </div>
    </div>
  )
}
