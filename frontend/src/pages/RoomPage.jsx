import { useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useFetch } from '../hooks.js'
import { usePageTitle } from '../usePageTitle.js'
import { useLanguage } from '../language.js'
import { useT } from '../i18n.js'
import { ErrorState, Loading } from '../ui.jsx'
import { roomAccent } from '../museum.js'
import GalleryRow from '../components/GalleryRow.jsx'
export default function RoomPage() {
  const { id } = useParams(), rooms = useFetch('/rooms'), exhibits = useFetch(`/exhibits?room=${encodeURIComponent(id)}`)
  const language = useLanguage(), t = useT(), room = rooms.data?.find((r) => r.id === id)
  usePageTitle(t('hist.docTitle', { title: room?.name || t('room.title') }))
  const hero = `${import.meta.env.BASE_URL}rooms/${id}.webp`
  // Start the cover download with the API calls, not after them (faster LCP).
  useEffect(() => { const image = new Image(); image.src = hero }, [hero])
  if (rooms.status === 'loading' || exhibits.status === 'loading') return <Loading />
  const error = rooms.status === 'error' ? rooms : exhibits.status === 'error' ? exhibits : null
  if (error) return <ErrorState message={error.error} onRetry={() => { rooms.retry(); exhibits.retry() }} notFound={error.notFound} />
  if (!room) return <><h1>{t('room.lost')}</h1><Link to="/salles">{t('room.find')}</Link></>
  return <article className="room-page" style={{ '--room-c': roomAccent(id) }}>
    <header className="room-hero">
      {/* React 18 passes only the lowercase attribute through. */}
      {/* eslint-disable-next-line react/no-unknown-property */}
      <img src={hero} alt="" width="1600" height="900" decoding="async" fetchpriority="high" />
      <div><Link to="/">{t('room.museum')}</Link><span className="eyebrow">{t('room.count', { count: exhibits.data.length })}</span><h1 lang={language}>{room.name}</h1></div></header>
    <p className="room-intro" lang={language}>{room.description}</p>
    <h2>{t('room.corridor')}</h2><p>{t('room.corridorIntro')}</p>
    {exhibits.data.length ? <GalleryRow exhibits={exhibits.data} rooms={rooms.data} corridor /> : <p>{t('room.waiting')} <Link to="/salles">{t('room.other')}</Link>.</p>}
  </article>
}
