import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../language.js'
import { useStatic } from '../staticData.js'
import HistoryImage from '../components/HistoryImage.jsx'
import { DataState, EmptyState, HistoryLayout, KindBadge, LocalText, pick, useReading } from '../components/HistoryShared.jsx'

const T = {
  fr: { title: 'Parcours de mémoire', start: 'Commencer', ordering: 'Pourquoi cet ordre ?', stop: 'Arrêt', of: 'sur', previous: 'Précédent', next: 'Suivant', finish: 'Terminer le parcours', exit: 'Revenir aux parcours', detail: 'Lire le jalon', completed: 'Parcours terminé. Nous gardons ces traces avec vous.', missing: 'Ce jalon manque dans les archives.' },
  en: { title: 'Memory tours', start: 'Start', ordering: 'Why this order?', stop: 'Stop', of: 'of', previous: 'Previous', next: 'Next', finish: 'Finish the tour', exit: 'Back to tours', detail: 'Read the milestone', completed: 'Tour complete. We keep these traces with you.', missing: 'This milestone is missing from the archives.' },
}
function TourWalk({ tour, items, reading, onExit }) {
  const language = useLanguage(), t = T[language], [index, setIndex] = useState(0), heading = useRef(null)
  const stops = tour.stops || [], stop = stops[index], item = stop && items.find((entry) => entry.id === stop.exhibit_id)
  useEffect(() => { heading.current?.focus({ preventScroll: true }) }, [index])
  if (!stop) return <><EmptyState /><button type="button" onClick={() => onExit(false)}>{t.exit}</button></>
  return <section className="history-reading-column">
    <LocalText as="h2" item={tour} field="title" language={language} />
    <p ref={heading} tabIndex={-1} role="status" aria-live="polite" aria-atomic="true">{t.stop} {index + 1} {t.of} {stops.length}</p>
    <KindBadge item={item || stop} />
    {item ? <><LocalText as="h3" item={item} field="title" language={language} /><time>{item.year}</time><HistoryImage key={item.id} item={item} /><LocalText item={item} field={reading.field(item)} language={language} /></> : <p>{t.missing}</p>}
    <LocalText item={stop} field={reading.field(stop, 'reason')} language={language} />
    <Link to={`/jalon/${stop.exhibit_id}`}>{t.detail} · {item ? pick(item, 'title', language) : stop.exhibit_id}</Link>
    <div className="history-controls"><button type="button" disabled={index === 0} onClick={() => setIndex((n) => n - 1)}>{t.previous}</button>{index < stops.length - 1 ? <button type="button" onClick={() => setIndex((n) => n + 1)}>{t.next}</button> : <button type="button" onClick={() => onExit(true)}>{t.finish}</button>}<button type="button" onClick={() => onExit(false)}>{t.exit}</button></div>
  </section>
}
export default function ToursPage() {
  const language = useLanguage(), t = T[language], reading = useReading()
  const tours = useStatic('parcours'), history = useStatic('milestones'), future = useStatic('future')
  const [active, setActive] = useState(null), [completed, setCompleted] = useState(false), returnFocus = useRef(null)
  const items = [...(history.data || []), ...(future.data || [])], selected = tours.data?.find((tour) => tour.id === active)
  useEffect(() => { if (!active && returnFocus.current) { document.getElementById(returnFocus.current)?.focus() } }, [active])
  return <HistoryLayout title={t.title} reading={reading} untranslated={tours.data?.some((tour) => !tour.introduction_en)}>
    <DataState states={[tours, history, future]}>
      {selected ? <TourWalk key={selected.id} tour={selected} items={items} reading={reading} onExit={(done) => { setCompleted(done); setActive(null) }} /> : <>
        {completed && <p role="status">{t.completed}</p>}
        {!tours.data?.length ? <EmptyState /> : tours.data.map((tour) => <section key={tour.id} className="history-tour">
          <LocalText as="h2" item={tour} field="title" language={language} /><LocalText item={tour} field={reading.field(tour, 'introduction')} language={language} />
          <h3>{t.ordering}</h3><LocalText item={tour} field="ordering_reason" language={language} />
          <button type="button" id={`start-tour-${tour.id}`} onClick={() => { returnFocus.current = `start-tour-${tour.id}`; setCompleted(false); setActive(tour.id) }}>{t.start}<span className="sr-only"> · {pick(tour, 'title', language)}</span></button>
          {!tour.stops?.length ? <EmptyState /> : <ol>{tour.stops.map((stop) => {
            const item = items.find((entry) => entry.id === stop.exhibit_id)
            return <li key={stop.order}><time>{stop.year}</time> · <KindBadge item={item || stop} /><br /><Link to={`/jalon/${stop.exhibit_id}`}>{item ? pick(item, 'title', language) : stop.exhibit_id}</Link><LocalText item={stop} field={reading.field(stop, 'reason')} language={language} /></li>
          })}</ol>}
        </section>)}
      </>}
    </DataState>
  </HistoryLayout>
}
