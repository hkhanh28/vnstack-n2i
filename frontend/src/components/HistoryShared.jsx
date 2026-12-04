import { useState, useSyncExternalStore } from 'react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../language.js'
import { useT } from '../i18n.js'
import { usePageTitle } from '../usePageTitle.js'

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
  const language = useLanguage(), t = useT()
  usePageTitle(t('hist.docTitle', { title }))
  return <article className="history-ui" lang={language}>
    <Link to="/histoire" className="history-back">{t('hist.back')}</Link>
    <header className="history-heading"><p className="history-eyebrow">2006–2046</p><h1 lang={titleLanguage}>{title}</h1></header>
    {reading && <div className="history-reading"><label><input type="checkbox" checked={reading.simple} onChange={(e) => reading.setSimple(e.target.checked)} />{t('hist.simple')}</label>{reading.simple && <p role="status">{t('hist.notice')}</p>}</div>}
    {untranslated && language === 'en' && <p className="history-notice">{t('hist.original')}</p>}
    {children}
  </article>
}
export function DataState({ states, children }) {
  const t = useT()
  const failed = states.filter((s) => s.status === 'error')
  if (failed.length) return <div role="alert" className="history-state"><p>{t('hist.error')}</p><button type="button" onClick={() => failed.forEach((s) => s.retry())}>{t('hist.retry')}</button></div>
  if (states.some((s) => s.status === 'loading')) return <p role="status" className="history-state">{t('hist.loading')}</p>
  return children
}
export function EmptyState() { const t = useT(); return <p role="status" className="history-state">{t('hist.empty')}</p> }
export function KindBadge({ item }) { const t = useT(); return <span className={`history-badge ${item.kind === 'projection' ? 'history-projection' : ''}`}>{t(item.kind === 'projection' ? 'hist.projection' : 'hist.documented')}</span> }
export function RoomBadge({ room }) { const t = useT(); return <span className={`history-badge history-room-${room}`}>{t(`rooms.${room}`) || room}</span> }
export function RoomName({ room }) { const t = useT(); return t(`rooms.${room}`) || room }
export function Sources({ sources = [] }) {
  const t = useT()
  if (!sources.length) return null
  return <section className="history-sources"><h3>{t('hist.sources')}</h3><ul>{sources.map((url, i) => <li key={`${url}-${i}`}><a href={url} target="_blank" rel="noopener noreferrer">{t('hist.source')} {i + 1} · {new URL(url).hostname}</a></li>)}</ul></section>
}
