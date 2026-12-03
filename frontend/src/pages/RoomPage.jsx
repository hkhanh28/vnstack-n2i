import { Link, useParams } from 'react-router-dom'
import { useFetch } from '../hooks.js'
import { usePageTitle } from '../usePageTitle.js'
import { useLanguage } from '../language.js'
import { ErrorState, Loading } from '../ui.jsx'
import { roomAccent } from '../museum.js'
import GalleryRow from '../components/GalleryRow.jsx'
export default function RoomPage() {
  const { id } = useParams(), rooms = useFetch('/rooms'), exhibits = useFetch(`/exhibits?room=${encodeURIComponent(id)}`)
  const language = useLanguage(), room = rooms.data?.find((r) => r.id === id)
  usePageTitle(room?.name || 'Salle du musée')
  if (rooms.status === 'loading' || exhibits.status === 'loading') return <Loading />
  const error = rooms.status === 'error' ? rooms : exhibits.status === 'error' ? exhibits : null
  if (error) return <ErrorState message={error.error} onRetry={() => { rooms.retry(); exhibits.retry() }} />
  if (!room) return <><h1>Cette salle s’est égarée.</h1><Link to="/salles">Retrouver les salles</Link></>
  return <article className="room-page" style={{ '--room-c': roomAccent(id) }}>
    <header className="room-hero"><img src={`${import.meta.env.BASE_URL}rooms/${id}.webp`} alt="" width="1600" height="900" decoding="async" />
      <div><Link to="/">Le musée</Link><span className="eyebrow">{exhibits.data.length} souvenirs à restituer</span><h1 lang={language}>{room.name}</h1></div></header>
    <p className="room-intro" lang={language}>{room.description}</p>
    <h2>Le corridor des souvenirs</h2><p>Un regard suffit parfois à retrouver ce que l’on croyait perdu.</p>
    {exhibits.data.length ? <GalleryRow exhibits={exhibits.data} rooms={rooms.data} corridor /> : <p>Les objets de cette salle attendent leur retour. <Link to="/salles">Retrouver les autres souvenirs</Link>.</p>}
  </article>
}
