import { useLanguage } from '../language.js'
import { useT } from '../i18n.js'
import { useStatic } from '../staticData.js'
import { DataState, EmptyState, HistoryLayout, LocalText, useReading } from '../components/HistoryShared.jsx'

export default function VoicesPage() {
  const language = useLanguage(), t = useT(), reading = useReading(), state = useStatic('temoignages')
  return <HistoryLayout title={t('voices.title')} reading={reading} untranslated={state.data?.some((voice) => !voice.text_en)}>
    <p className="history-fiction-banner">{t('voices.banner')}</p>
    <DataState states={[state]}>{!state.data?.length ? <EmptyState /> : <div className="history-grid">{state.data.map((voice) => <article key={voice.id} className="history-voice">
      <span className="history-badge">{t('voices.fiction')}</span><LocalText as="h2" item={voice} field="persona" language={language} />
      <blockquote><LocalText item={voice} field={reading.field(voice, 'text')} language={language} /></blockquote>
      <LocalText item={voice} field="attribution" language={language} />
    </article>)}</div>}</DataState>
  </HistoryLayout>
}
