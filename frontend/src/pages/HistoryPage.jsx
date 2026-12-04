import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../language.js'
import { useT } from '../i18n.js'
import { useStatic } from '../staticData.js'
import HistoryImage from '../components/HistoryImage.jsx'
import { DataState, EmptyState, HistoryLayout, KindBadge, LocalText, RoomBadge, RoomName, pick, rooms, useReading } from '../components/HistoryShared.jsx'

const normalize = (value) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase()
export default function HistoryPage() {
  const language = useLanguage(), t = useT(), reading = useReading()
  const history = useStatic('milestones'), future = useStatic('future'), chapters = useStatic('chapters')
  const [room, setRoom] = useState(''), [kind, setKind] = useState(''), [query, setQuery] = useState('')
  const strip = useRef(null)
  const items = [...(history.data || []), ...(future.data || [])].filter((item) => (!room || item.room === room) && (!kind || item.kind === kind) && normalize(`${item.year} ${pick(item, 'title', language)} ${pick(item, 'summary', language)} ${pick(item, reading.field(item), language)}`).includes(normalize(query.trim()))).sort((a, b) => a.year - b.year || a.id.localeCompare(b.id))
  function moveOnStrip(event) {
    const links = [...strip.current.querySelectorAll('a')], index = links.indexOf(document.activeElement)
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? links.length - 1 : event.key === 'ArrowRight' ? Math.min(index + 1, links.length - 1) : event.key === 'ArrowLeft' ? Math.max(index - 1, 0) : null
    if (next !== null && links[next]) { event.preventDefault(); links[next].focus() }
  }
  return <HistoryLayout title={t('history.title')} reading={reading}>
    <p className="history-lead">{t('history.intro')}</p>
    <form className="history-filters" role="search" onSubmit={(e) => e.preventDefault()}>
      <label>{t('history.room')}<select value={room} onChange={(e) => setRoom(e.target.value)}><option value="">{t('history.all')}</option>{rooms.map((id) => <option value={id} key={id}><RoomName room={id} /></option>)}</select></label>
      <label>{t('history.kind')}<select value={kind} onChange={(e) => setKind(e.target.value)}><option value="">{t('history.both')}</option><option value="history">{t('history.documented')}</option><option value="projection">{t('history.projection')}</option></select></label>
      <label>{t('history.search')}<input type="search" value={query} onChange={(e) => setQuery(e.target.value)} /></label>
    </form>
    <DataState states={[history, future]}>
      <p role="status">{items.length} {t('history.results')}</p>
      <nav className="history-strip" aria-label={t('history.strip')} ref={strip} onKeyDown={moveOnStrip}>
        {Array.from({ length: 41 }, (_, i) => i + 2006).map((year) => <div key={year} className="history-year"><time>{year}</time><div>{items.filter((item) => item.year === year).map((item) => <Link key={item.id} to={`/jalon/${item.id}`} className={`history-dot ${item.kind === 'projection' ? 'history-dot-projection' : ''}`} aria-label={`${year} · ${pick(item, 'title', language)} · ${item.kind === 'projection' ? t('history.projection') : t('history.documented')}`}><span aria-hidden="true" /></Link>)}</div></div>)}
      </nav>
      {!items.length ? <EmptyState /> : <div className="history-grid">{items.map((item) => <article className="history-card" key={item.id}>
        <HistoryImage item={item} /><div className="history-card-body"><div className="history-meta"><time>{item.year}</time><RoomBadge room={item.room} /></div><KindBadge item={item} /><LocalText as="h2" item={item} field="title" language={language} /><LocalText item={item} field={reading.field(item, 'summary')} language={language} /><Link to={`/jalon/${item.id}`}>{t('history.detail')}<span className="sr-only"> · {pick(item, 'title', language)}</span></Link></div>
      </article>)}</div>}
    </DataState>
    <section className="history-chapters"><h2>{t('history.chapters')}</h2><DataState states={[chapters]}>{chapters.data?.length ? <ul>{chapters.data.map((chapter) => <li key={chapter.id}><Link to={`/chapitre/${chapter.id}`}><LocalText as="span" item={chapter} field="title" language={language} /></Link></li>)}</ul> : <EmptyState />}</DataState></section>
    <nav className="history-crosslinks" aria-label={t('history.explore')}><h2>{t('history.explore')}</h2>{[['/parcours','history.tours'],['/quiz','history.quiz'],['/glossaire','history.glossary'],['/voix','history.voices']].map(([to, label]) => <Link to={to} key={to}>{t(label)}</Link>)}</nav>
  </HistoryLayout>
}
