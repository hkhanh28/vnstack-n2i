// Small shared UI pieces: loading/error states and plural helper.
// No image assets exist (backend serves JSON only), so the catalog uses
// typography — catalog numbers and year badges — instead of thumbnails.

export function Loading() {
  return (
    <div className="state" role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      Chargement…
    </div>
  )
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="state state-error" role="alert">
      <p className="state-title">Impossible de charger cette page.</p>
      <p className="state-detail">{message}</p>
      {onRetry && (
        <button type="button" className="btn" onClick={onRetry}>
          Réessayer
        </button>
      )}
    </div>
  )
}

export function pluralExhibits(count) {
  return count === 1 ? '1 exposition' : `${count} expositions`
}
