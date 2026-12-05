// Small shared UI pieces: loading/error states and plural helper.
// No image assets exist (backend serves JSON only), so the catalog uses
// typography — catalog numbers and year badges — instead of thumbnails.
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useT } from './i18n.js'
import MuseumArtwork from './components/MuseumArtwork.jsx'

// The API sleeps on a free host: after a few seconds of loading, say so,
// so a first visitor waits for the wake-up instead of leaving.
export const SLOW_LOADING_MS = 5000

export function Loading() {
  const t = useT()
  const [slow, setSlow] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), SLOW_LOADING_MS)
    return () => clearTimeout(timer)
  }, [])
  return (
    <div className="state" role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      {t('ui.loading')}
      {slow && <p className="state-detail state-slow">{t('ui.loadingSlow')}</p>}
    </div>
  )
}

export function ErrorState({ message, onRetry, notFound = false }) {
  const t = useT()
  if (notFound) {
    // A wrong or outdated link: retrying cannot help, point to the rooms.
    return (
      <div className="state state-error" role="alert">
        <MuseumArtwork index={5} />
        <h1 className="state-title">{t('ui.notFound')}</h1>
        <p className="state-detail">{t('ui.notFoundHint')}</p>
        <Link to="/salles" className="btn">{t('ui.notFoundLink')}</Link>
      </div>
    )
  }
  return (
    <div className="state state-error" role="alert">
      <MuseumArtwork index={5} />
      <p className="state-title">{t('ui.error')}</p>
      <p className="state-detail">{message}</p>
      {onRetry && (
        <button type="button" className="btn" onClick={onRetry}>
          {t('ui.retry')}
        </button>
      )}
    </div>
  )
}

// Plural helper; pass the active language explicitly so the function stays
// pure and callers (which already subscribe via useLanguage) re-render.
export function pluralExhibits(count, language = 'fr') {
  const noun = language === 'en'
    ? (count === 1 ? '1 exhibit' : `${count} exhibits`)
    : (count === 1 ? '1 exposition' : `${count} expositions`)
  return noun
}
