import { useParams } from 'react-router-dom'
import { useLanguage } from '../language.js'
import { useStatic } from '../staticData.js'
import HistoryImage from '../components/HistoryImage.jsx'
import { DataState, HistoryLayout, KindBadge, LocalText, RoomBadge, Sources, fieldLanguage, pick, useReading } from '../components/HistoryShared.jsx'

const T = {
  fr: { title: 'Jalon', missing: 'Jalon introuvable', missingText: 'Ce souvenir ne figure pas dans nos archives. Retrouvez les autres jalons dans l’histoire du musée.', verified: 'Sources vérifiées le', editorial: 'Note éditoriale' },
  en: { title: 'Milestone', missing: 'Milestone not found', missingText: 'This memory is missing from our archives. Find other milestones in the museum’s history.', verified: 'Sources checked on', editorial: 'Editorial note' },
}
export default function MilestonePage() {
  const { id } = useParams(), language = useLanguage(), t = T[language], reading = useReading()
  const history = useStatic('milestones'), future = useStatic('future')
  const ready = history.status === 'ok' && future.status === 'ok'
  const item = [...(history.data || []), ...(future.data || [])].find((entry) => entry.id === id)
  const title = item ? pick(item, 'title', language) : ready ? t.missing : t.title
  return <HistoryLayout title={title} titleLanguage={item ? fieldLanguage(item, 'title', language) : language} reading={reading} untranslated={!!item && language === 'en' && (!item[`${reading.field(item)}_en`] || !item.image_caption_en || (item.kind === 'projection' && !item.editorial_note_en))}>
    <DataState states={[history, future]}>
      {!item ? <p>{t.missingText}</p> : <div className="history-detail">
        <div className="history-meta"><time>{item.year}</time><RoomBadge room={item.room} /><KindBadge item={item} /></div>
        <LocalText className="history-lead" item={item} field={reading.field(item)} language={language} />
        {item.kind === 'projection' && <aside className="history-notice"><h2>{t.editorial}</h2><LocalText item={item} field="editorial_note" language={language} /></aside>}
        <HistoryImage key={item.id} item={item} detailed />
        <Sources sources={item.sources} />
        {item.verified_on && <p>{t.verified} <time dateTime={item.verified_on}>{new Intl.DateTimeFormat(language, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${item.verified_on}T12:00:00Z`))}</time></p>}
      </div>}
    </DataState>
  </HistoryLayout>
}
