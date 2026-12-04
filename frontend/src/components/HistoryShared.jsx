import { useState, useSyncExternalStore } from 'react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../language.js'
import { usePageTitle } from '../usePageTitle.js'

const T = {
  fr: { back: 'Retour à l’histoire', loading: 'Nous retrouvons les archives…', error: 'Les archives sont indisponibles pour le moment.', retry: 'Réessayer', empty: 'Aucun document à afficher.', simple: 'Texte simplifié', notice: 'Version simplifiée (non certifiée FALC)', original: 'Ce texte est disponible en français ; sa traduction anglaise manque dans les archives.', sources: 'Sources', source: 'Consulter la source', history: 'Histoire documentée', projection: 'Projection — ce musée imagine', energy: 'Énergie', health: 'Santé', space: 'Espace', society: 'Société', nature: 'Nature', culture: 'Culture' },
  en: { back: 'Back to history', loading: 'Retrieving the archives…', error: 'The archives are temporarily unavailable.', retry: 'Try again', empty: 'No documents to display.', simple: 'Simplified text', notice: 'Simplified version (not FALC certified)', original: 'This text is available in French; its English translation is missing from the archives.', sources: 'Sources', source: 'Read the source', history: 'Documented history', projection: 'Projection — imagined by this museum', energy: 'Energy', health: 'Health', space: 'Space', society: 'Society', nature: 'Nature', culture: 'Culture' },
}
export const rooms = ['energy', 'health', 'space', 'society', 'nature', 'culture']
export const pick = (item, key, language) => (language === 'en' && item?.[`${key}_en`]) || item?.[key] || ''
export const fieldLanguage = (item, key, language) => language === 'en' && !item?.[`${key}_en`] && item?.[key] ? 'fr' : language
export function LocalText({ item, field, as: Tag = 'p', language, ...props }) {
  return <Tag lang={fieldLanguage(item, field, language)} {...props}>{pick(item, field, language)}</Tag>
}
const subscribeRegister = (notify) => {
  window.addEventListener('storage', notify)
  window.addEventListener('focus', notify)
  return () => { window.removeEventListener('storage', notify); window.removeEventListener('focus', notify) }
}
const getRegister = () => { try { return localStorage.getItem('vnstack.register') === 'kids' ? 'kids' : 'adult' } catch { return 'adult' } }
export function useReading() {
  const register = useSyncExternalStore(subscribeRegister, getRegister)
  const [simple, setSimple] = useState(false)
  return { simple, setSimple, field: (item, usual = 'story') => simple && item?.falc ? 'falc' : register === 'kids' && item?.kids ? 'kids' : usual }
}
export function HistoryLayout({ title, titleLanguage, children, reading, untranslated = false }) {
  const language = useLanguage(), t = T[language]
  usePageTitle(`${title} — Musée 2006–2046`)
  return <article className="history-ui" lang={language}>
    <Link to="/histoire" className="history-back">{t.back}</Link>
    <header className="history-heading"><p className="history-eyebrow">2006–2046</p><h1 lang={titleLanguage}>{title}</h1></header>
    {reading && <div className="history-reading"><label><input type="checkbox" checked={reading.simple} onChange={(e) => reading.setSimple(e.target.checked)} />{t.simple}</label>{reading.simple && <p role="status">{t.notice}</p>}</div>}
    {untranslated && language === 'en' && <p className="history-notice">{t.original}</p>}
    {children}
  </article>
}
export function DataState({ states, children }) {
  const language = useLanguage(), t = T[language]
  const failed = states.filter((s) => s.status === 'error')
  if (failed.length) return <div role="alert" className="history-state"><p>{t.error}</p><button type="button" onClick={() => failed.forEach((s) => s.retry())}>{t.retry}</button></div>
  if (states.some((s) => s.status === 'loading')) return <p role="status" className="history-state">{t.loading}</p>
  return children
}
export function EmptyState() { const language = useLanguage(); return <p role="status" className="history-state">{T[language].empty}</p> }
export function KindBadge({ item }) { const language = useLanguage(); return <span className={`history-badge ${item.kind === 'projection' ? 'history-projection' : ''}`}>{T[language][item.kind === 'projection' ? 'projection' : 'history']}</span> }
export function RoomBadge({ room }) { const language = useLanguage(); return <span className={`history-badge history-room-${room}`}>{T[language][room] || room}</span> }
export function RoomName({ room }) { const language = useLanguage(); return T[language][room] || room }
export function Sources({ sources = [] }) {
  const language = useLanguage(), t = T[language]
  if (!sources.length) return null
  return <section className="history-sources"><h3>{t.sources}</h3><ul>{sources.map((url, i) => <li key={`${url}-${i}`}><a href={url} target="_blank" rel="noopener noreferrer">{t.source} {i + 1} · {new URL(url).hostname}</a></li>)}</ul></section>
}
