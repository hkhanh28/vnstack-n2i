import { useParams } from 'react-router-dom'
import { useLanguage } from '../language.js'
import { useT } from '../i18n.js'
import { useStatic } from '../staticData.js'
import HistoryImage from '../components/HistoryImage.jsx'
import { DataState, HistoryLayout, KindBadge, LocalText, RoomBadge, Sources, fieldLanguage, pick, useReading } from '../components/HistoryShared.jsx'

export default function MilestonePage() {
  const { id } = useParams(), language = useLanguage(), t = useT(), reading = useReading()
  const history = useStatic('milestones'), future = useStatic('future')
  const ready = history.status === 'ok' && future.status === 'ok'
  const item = [...(history.data || []), ...(future.data || [])].find((entry) => entry.id === id)
  const title = item ? pick(item, 'title', language) : ready ? t('milestone.missing') : t('milestone.title')
  return <HistoryLayout title={title} titleLanguage={item ? fieldLanguage(item, 'title', language) : language} reading={item ? reading : undefined} untranslated={!!item && language === 'en' && (!item[`${reading.field(item)}_en`] || (!!item.image_caption && !item.image_caption_en) || (item.kind === 'projection' && !item.editorial_note_en))}>
    <DataState states={[history, future]}>
      {!item ? <p>{t('milestone.missingText')}</p> : <div className="history-detail">
        <div className="history-meta"><time>{item.year}</time><RoomBadge room={item.room} /><KindBadge item={item} /></div>
        <LocalText className="history-lead" item={item} field={reading.field(item)} language={language} />
        {item.kind === 'projection' && <aside className="history-notice"><h2>{t('milestone.editorial')}</h2><LocalText item={item} field="editorial_note" language={language} /></aside>}
        <HistoryImage key={item.id} item={item} detailed />
        <Sources sources={item.sources} heading="h2" />
        {item.verified_on && <p>{t('milestone.verified')} <time dateTime={item.verified_on}>{new Intl.DateTimeFormat(language, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${item.verified_on}T12:00:00Z`))}</time></p>}
      </div>}
    </DataState>
  </HistoryLayout>
}
