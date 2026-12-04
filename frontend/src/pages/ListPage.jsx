// /salles — plain, fully accessible list fallback: rooms and their exhibits.
import { useSyncExternalStore } from 'react'
import { Link } from 'react-router-dom'
import { useFetch } from '../hooks.js'
import { ErrorState, Loading, pluralExhibits } from '../ui.jsx'
import { usePageTitle } from '../usePageTitle.js'
import { roomAccent } from '../museum.js'
import * as registerStore from '../registerStore.js'

export default function ListPage() {
  usePageTitle('Toutes les salles — Vue liste')
  const register = useSyncExternalStore(
    registerStore.subscribe,
    registerStore.getSnapshot
  )
  const isKids = register === 'kids'
  const rooms = useFetch('/rooms')
  const exhibits = useFetch('/exhibits')

  const anyLoading = rooms.status === 'loading' || exhibits.status === 'loading'
  const errorState = rooms.status === 'error' ? rooms : exhibits.status === 'error' ? exhibits : null

  if (anyLoading) return <Loading />
  if (errorState) return <ErrorState message={errorState.error} onRetry={() => { rooms.retry(); exhibits.retry() }} />

  const groups = rooms.data.map((room) => ({
    ...room,
    items: exhibits.data.filter((e) => e.room === room.id),
  }))

  return (
    <>
      <Link to="/" className="back-link">Retour à l’accueil</Link>
      <h1>Le musée, salle par salle</h1>
      <p className="lead">
        La liste complète des 6 salles et de leurs {pluralExhibits(exhibits.data.length)}.
        Une alternative simple au plan interactif.
      </p>

      {groups.map((room) => (
        <section key={room.id} className="list-room">
          <h2 className="list-room-title">
            <span className="list-room-dot" style={{ background: roomAccent(room.id) }} aria-hidden="true" />
            <Link to={`/room/${room.id}`}>{room.name}</Link>
            <span className="badge">{pluralExhibits(room.exhibit_count)}</span>
          </h2>
          <p className="list-room-desc">{room.description}</p>
          <ul className="list-exhibits">
            {room.items.map((ex) => (
              <li key={ex.id}>
                <Link to={`/exhibit/${ex.id}`} className="list-item">
                  <span className="list-item-year">{ex.year}</span>
                  <span className="list-item-name">{ex.name}</span>
                  <span className="list-item-summary">{isKids ? ex.kids || ex.summary : ex.summary}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  )
}
