import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useLanguage } from '../language.js'
import { useT } from '../i18n.js'
import { useStatic } from '../staticData.js'
import { DataState, EmptyState, HistoryLayout, LocalText, pick } from '../components/HistoryShared.jsx'

export default function CreditsPage() {
  const t = useT(), language = useLanguage(), location = useLocation(), state = useStatic('images')
  const images = [...new Map((state.data || []).map((image) => [image.id, image])).values()]
  useEffect(() => {
    if (state.status !== 'ok' || !location.hash) return
    let id
    try { id = decodeURIComponent(location.hash.slice(1)) } catch { return }
    const frame = requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: 'start' }))
    return () => cancelAnimationFrame(frame)
  }, [location.hash, state.status])
  return <HistoryLayout title={t('credits.title')}>
    <p className="history-lead">{t('credits.intro')}</p>
    <p>{t('credits.cropNote')}</p>
    <DataState states={[state]}>{images.length ? <ul className="credits-grid">{images.map((image) => <li key={image.id} id={image.id} className="credits-entry">
      <h2>{pick(image, 'alt', language)}</h2>
      <p><strong>{t('credits.author')}</strong> {image.credit}</p>
      <p><strong>{t('histImg.licence')}</strong> <a href={image.licence_url} target="_blank" rel="noopener noreferrer">{image.licence}</a></p>
      <a href={image.source_page} target="_blank" rel="noopener noreferrer">{t('histImg.source')}</a>
      {image.changes && <LocalText item={image} field="changes" language={language} className="credits-changes" />}
    </li>)}</ul> : <EmptyState />}</DataState>
  </HistoryLayout>
}
