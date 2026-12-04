import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../language.js'
import { useStatic } from '../staticData.js'
import HistoryImage from '../components/HistoryImage.jsx'
import { DataState, EmptyState, HistoryLayout, KindBadge, LocalText, RoomBadge, RoomName, pick, rooms, useReading } from '../components/HistoryShared.jsx'

const T = {
  fr: { title: 'Une histoire à conserver', intro: 'Des traces documentées de 2006 à 2026, puis des futurs que ce musée imaginerait jusqu’en 2046. Nous gardons la frontière visible.', room: 'Salle', all: 'Toutes les salles', kind: 'Type de récit', both: 'Histoire et projections', history: 'Histoire documentée', projection: 'Projection', search: 'Rechercher dans l’histoire', strip: 'Frise de 2006 à 2046', results: 'documents', detail: 'Lire ce jalon', explore: 'Poursuivre la visite', tours: 'Parcours', quiz: 'Quiz', glossary: 'Glossaire', voices: 'Voix', chapters: 'Chapitres', year: 'Année' },
  en: { title: 'A history to preserve', intro: 'Documented traces from 2006 to 2026, followed by futures this museum would imagine up to 2046. We keep the boundary visible.', room: 'Room', all: 'All rooms', kind: 'Type of narrative', both: 'History and projections', history: 'Documented history', projection: 'Projection', search: 'Search history', strip: 'Timeline from 2006 to 2046', results: 'documents', detail: 'Read this milestone', explore: 'Continue your visit', tours: 'Tours', quiz: 'Quiz', glossary: 'Glossary', voices: 'Voices', chapters: 'Chapters', year: 'Year' },
}
const normalize = (value) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase()
export default function HistoryPage() {
  const language = useLanguage(), t = T[language], reading = useReading()
  const history = useStatic('milestones'), future = useStatic('future'), chapters = useStatic('chapters')
  const [room, setRoom] = useState(''), [kind, setKind] = useState(''), [query, setQuery] = useState('')
  const strip = useRef(null)
  const items = [...(history.data || []), ...(future.data || [])].filter((item) => (!room || item.room === room) && (!kind || item.kind === kind) && normalize(`${item.year} ${pick(item, 'title', language)} ${pick(item, 'summary', language)} ${pick(item, reading.field(item), language)}`).includes(normalize(query.trim()))).sort((a, b) => a.year - b.year || a.id.localeCompare(b.id))
  function moveOnStrip(event) {
    const links = [...strip.current.querySelectorAll('a')], index = links.indexOf(document.activeElement)
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? links.length - 1 : event.key === 'ArrowRight' ? Math.min(index + 1, links.length - 1) : event.key === 'ArrowLeft' ? Math.max(index - 1, 0) : null
    if (next !== null && links[next]) { event.preventDefault(); links[next].focus() }
  }
  return <HistoryLayout title={t.title} reading={reading}>
    <p className="history-lead">{t.intro}</p>
    <form className="history-filters" role="search" onSubmit={(e) => e.preventDefault()}>
      <label>{t.room}<select value={room} onChange={(e) => setRoom(e.target.value)}><option value="">{t.all}</option>{rooms.map((id) => <option value={id} key={id}><RoomName room={id} /></option>)}</select></label>
      <label>{t.kind}<select value={kind} onChange={(e) => setKind(e.target.value)}><option value="">{t.both}</option><option value="history">{t.history}</option><option value="projection">{t.projection}</option></select></label>
      <label>{t.search}<input type="search" value={query} onChange={(e) => setQuery(e.target.value)} /></label>
    </form>
    <DataState states={[history, future]}>
      <p role="status">{items.length} {t.results}</p>
      <nav className="history-strip" aria-label={t.strip} ref={strip} onKeyDown={moveOnStrip}>
        {Array.from({ length: 41 }, (_, i) => i + 2006).map((year) => <div key={year} className="history-year"><time>{year}</time><div>{items.filter((item) => item.year === year).map((item) => <Link key={item.id} to={`/jalon/${item.id}`} className={`history-dot ${item.kind === 'projection' ? 'history-dot-projection' : ''}`} aria-label={`${year} · ${pick(item, 'title', language)} · ${item.kind === 'projection' ? t.projection : t.history}`}><span aria-hidden="true" /></Link>)}</div></div>)}
      </nav>
      {!items.length ? <EmptyState /> : <div className="history-grid">{items.map((item) => <article className="history-card" key={item.id}>
        <HistoryImage item={item} /><div className="history-card-body"><div className="history-meta"><time>{item.year}</time><RoomBadge room={item.room} /></div><KindBadge item={item} /><LocalText as="h2" item={item} field="title" language={language} /><LocalText item={item} field={reading.field(item, 'summary')} language={language} /><Link to={`/jalon/${item.id}`}>{t.detail}<span className="sr-only"> · {pick(item, 'title', language)}</span></Link></div>
      </article>)}</div>}
    </DataState>
    <section className="history-chapters"><h2>{t.chapters}</h2><DataState states={[chapters]}>{chapters.data?.length ? <ul>{chapters.data.map((chapter) => <li key={chapter.id}><Link to={`/chapitre/${chapter.id}`}><LocalText as="span" item={chapter} field="title" language={language} /></Link></li>)}</ul> : <EmptyState />}</DataState></section>
    <nav className="history-crosslinks" aria-label={t.explore}><h2>{t.explore}</h2>{[['/parcours','tours'],['/quiz','quiz'],['/glossaire','glossary'],['/voix','voices']].map(([to, label]) => <Link to={to} key={to}>{t[label]}</Link>)}</nav>
  </HistoryLayout>
}
