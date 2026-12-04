import { useLanguage } from '../language.js'
import { useStatic } from '../staticData.js'
import { DataState, EmptyState, HistoryLayout, LocalText, useReading } from '../components/HistoryShared.jsx'

const T = {
  fr: { title: 'Les voix que nous imaginons', banner: 'Textes de fiction : aucune de ces voix n’est celle d’une personne réelle', fiction: 'Fiction' },
  en: { title: 'The voices we imagine', banner: 'Fictional texts: none of these voices belongs to a real person', fiction: 'Fiction' },
}
export default function VoicesPage() {
  const language = useLanguage(), t = T[language], reading = useReading(), state = useStatic('temoignages')
  return <HistoryLayout title={t.title} reading={reading} untranslated={state.data?.some((voice) => !voice.text_en)}>
    <p className="history-fiction-banner">{t.banner}</p>
    <DataState states={[state]}>{!state.data?.length ? <EmptyState /> : <div className="history-grid">{state.data.map((voice) => <article key={voice.id} className="history-voice">
      <span className="history-badge">{t.fiction}</span><LocalText as="h2" item={voice} field="persona" language={language} />
      <blockquote><LocalText item={voice} field={reading.field(voice, 'text')} language={language} /></blockquote>
      <LocalText item={voice} field="attribution" language={language} />
    </article>)}</div>}</DataState>
  </HistoryLayout>
}
