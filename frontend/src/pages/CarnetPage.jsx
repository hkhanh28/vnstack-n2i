// Carnet = the visitor's memory notebook: exhibits saved with
// "Je me souviens de cet objet", laid out like a hand-assembled
// scrapbook (slight deterministic tilt per id), printable.
import { useMemo, useSyncExternalStore } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useFetch } from '../hooks.js'
import { ErrorState, Loading } from '../ui.jsx'
import { usePageTitle } from '../usePageTitle.js'
import { roomAccent } from '../museum.js'
import ExhibitVisual from '../components/ExhibitVisual.jsx'
import * as carnetStore from '../carnetStore.js'

// Deterministic tilt in [-2, 2] degrees from the exhibit id.
function tilt(id) {
  let h = 0
  for (let i = 0; i < id.length; i += 1) h = (h * 31 + id.charCodeAt(i)) % 997
  return (h % 5) - 2
}

function formatDate(iso) {
  try {
    return new Date(`${iso}T00:00:00`).toLocaleDateString('fr-FR', {
      day: 'numeric', month: 'long', year: 'numeric',
    })
  } catch {
    return iso
  }
}

export default function CarnetPage() {
  usePageTitle('Mon carnet — souvenirs du musée')
  const carnet = useSyncExternalStore(carnetStore.subscribe, carnetStore.getCarnet)
  const exState = useFetch('/exhibits')
  const roomsState = useFetch('/rooms')
  const [searchParams] = useSearchParams()

  // A shared carnet: /carnet?ids=a,b,c opens the same notebook for anyone,
  // with no account. Without the param, the local carnet is shown.
  const shared = searchParams.get('ids')
  const sharedIds = useMemo(
    () => (shared ? shared.split(',').map((s) => s.trim()).filter(Boolean) : []),
    [shared]
  )
  const entries = useMemo(
    () => (sharedIds.length
      ? sharedIds.map((id) => [id, carnet[id] || null])
      : Object.entries(carnet).sort((a, b) => b[1].localeCompare(a[1]))),
    [sharedIds, carnet]
  )
  const byId = useMemo(() => {
    const m = new Map()
    if (exState.status === 'ok') for (const e of exState.data) m.set(e.id, e)
    return m
  }, [exState.data, exState.status])
  const roomName = useMemo(() => {
    const m = new Map()
    if (roomsState.status === 'ok') for (const r of roomsState.data) m.set(r.id, r.name)
    return m
  }, [roomsState.data, roomsState.status])

  const saved = entries.filter(([id]) => byId.has(id))
  const total = exState.status === 'ok' ? exState.data.length : 36
  const n = saved.length

  const anyLoading = exState.status === 'loading' || roomsState.status === 'loading'
  const errorState = exState.status === 'error'
    ? exState
    : roomsState.status === 'error' ? roomsState : null

  function shareCarnet() {
    const ids = Object.keys(carnet)
    if (!ids.length) return
    const hash = `#/carnet?ids=${ids.join(',')}`
    try {
      const url = `${window.location.origin}${window.location.pathname}${hash}`
      if (navigator.clipboard) navigator.clipboard.writeText(url).catch(() => {})
    } catch {
      // clipboard unavailable: the URL still lands in the address bar
    }
    window.location.hash = hash
  }

  return (
    <article className="carnet-page">
      <Link to="/" className="back-link">Retour à l’accueil</Link>
      <header className="carnet-head">
        <h1>Mon carnet</h1>
        <p className="lead">
          Les objets dont vous vous souvenez, rassemblés comme des notes
          fixées à la hâte, avant que la brume ne les reprenne.
        </p>
        <p className="carnet-note" aria-live="polite">
          {n === 0
            ? 'Votre carnet est encore vide.'
            : `Vous avez sauvé ${n} ${n > 1 ? 'souvenirs' : 'souvenir'} sur ${total}.`}
        </p>
        {n > 0 && (
          <div className="carnet-actions">
            <button type="button" className="btn" onClick={shareCarnet}>
              Partager mon carnet
            </button>
            <button type="button" className="btn" onClick={() => window.print()}>
              Imprimer mon carnet
            </button>
          </div>
        )}
      </header>

      {anyLoading && <Loading />}
      {errorState && <ErrorState message={errorState.error} onRetry={() => { exState.retry(); roomsState.retry() }} />}

      {!anyLoading && !errorState && (
        n === 0 ? (
          <div className="carnet-empty">
            <p className="carnet-empty-title">Le carnet attend.</p>
            <p>
              Chaque objet découvert peut être gravé dans la mémoire du musée.
              Ouvrez une exposition et dites « Je me souviens de cet objet »
              pour l’y déposer avant qu’il ne s’efface.
            </p>
            <Link to="/" className="btn">Parcourir le musée</Link>
          </div>
        ) : (
          <div className="carnet">
            {saved.map(([id, date]) => {
              const ex = byId.get(id)
              return (
                <Link
                  key={id}
                  to={`/exhibit/${id}`}
                  className="carnet-card"
                  style={{ '--room-c': roomAccent(ex.room), '--tilt': `${tilt(id)}deg` }}
                >
                  <ExhibitVisual exhibit={ex} room={ex.room} className="vis-carnet" />
                  <span className="carnet-card-body">
                    <span className="carnet-card-meta">
                      <span className="badge">{ex.year}</span>
                      <span className="carnet-card-room">{roomName.get(ex.room) || ex.room}</span>
                    </span>
                    <span className="carnet-card-name">{ex.name}</span>
                    {date && <span className="carnet-card-date">Sauvé le {formatDate(date)}</span>}
                  </span>
                </Link>
              )
            })}
          </div>
        )
      )}
    </article>
  )
}
