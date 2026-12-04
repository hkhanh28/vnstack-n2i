import { useState, useSyncExternalStore } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useFetch } from '../hooks.js'
import { ErrorState, Loading } from '../ui.jsx'
import { usePageTitle } from '../usePageTitle.js'
import { useLanguage } from '../language.js'
import { useT } from '../i18n.js'
import { idHash, useExhibitAccent } from '../visuals.js'
import { notebookUrl, sharedIds } from '../notebook.js'
import ExhibitVisual from '../components/ExhibitVisual.jsx'
import MuseumArtwork from '../components/MuseumArtwork.jsx'
import * as carnetStore from '../carnetStore.js'

function ScrapbookCard({ exhibit, date, roomName }) {
  const accent = useExhibitAccent(exhibit), language = useLanguage(), t = useT()
  return <Link to={`/exhibit/${exhibit.id}`} className="carnet-card"
    style={{ '--room-c': accent, '--exhibit-c': accent, '--tilt': `${idHash(exhibit.id) % 401 / 100 - 2}deg` }}>
    <ExhibitVisual exhibit={exhibit} room={exhibit.room} className="vis-carnet" />
    <span className="carnet-card-body"><span className="carnet-card-meta"><time>{exhibit.year}</time><span lang={language}>{roomName}</span></span>
      <span className="carnet-card-name" lang={language}>{exhibit.name}</span>
      <span className="carnet-card-date">{date ? t('carnet.savedOn', { date: new Date(`${date}T00:00:00`).toLocaleDateString(language === 'en' ? 'en-GB' : 'fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) }) : t('carnet.passed')}</span>
    </span>
  </Link>
}
export default function CarnetPage() {
  const t = useT(), language = useLanguage()
  usePageTitle(t('carnet.docTitle'))
  const carnet = useSyncExternalStore(carnetStore.subscribe, carnetStore.getCarnet)
  const objects = useFetch('/exhibits'), rooms = useFetch('/rooms'), [params] = useSearchParams()
  const [share, setShare] = useState(''), [shareStatus, setShareStatus] = useState('')
  const isShared = params.has('ids')
  const entries = isShared ? sharedIds(params.get('ids')).map((id) => [id, null]) : Object.entries(carnet).sort((a,b) => b[1].localeCompare(a[1]))
  const saved = entries.filter(([id]) => objects.data?.some((ex) => ex.id === id))
  const error = objects.status === 'error' ? objects : rooms.status === 'error' ? rooms : null
  async function shareNotebook() {
    const url = notebookUrl(saved.map(([id]) => id))
    setShare(url)
    setShareStatus(t('carnet.copyHint'))
    try { await navigator.clipboard.writeText(url); setShareStatus(t('carnet.copied')) }
    catch { setShareStatus(t('carnet.copyHint')) }
  }
  // French counts 0 as singular (« 0 souvenir »), English does not.
  const singular = language === 'en' ? saved.length === 1 : saved.length < 2
  const noun = t(singular ? 'carnet.nounOne' : 'carnet.nounOther')
  const total = objects.data?.length || 36
  return <article className="carnet-page">
    <Link className="back-link" to="/">{t('carnet.back')}</Link>
    <header className="carnet-head"><span className="eyebrow">{t('carnet.eyebrow')}</span><h1>{isShared ? t('carnet.h1Shared') : t('carnet.h1')}</h1>
      <p className="lead">{t('carnet.lead')}</p>
      <p className="carnet-note" aria-live="polite">{isShared ? t('carnet.noteShared', { saved: `${saved.length} ${noun}`, total }) : t('carnet.noteOwn', { saved: `${saved.length} ${noun}`, total })}</p>
      {isShared && <p>{t('carnet.authorsNote')} <Link to="/carnet">{t('carnet.findMine')}</Link></p>}
      {saved.length > 0 && <div className="carnet-actions"><button className="btn" type="button" onClick={shareNotebook}>{t('carnet.share')}</button><button className="btn" type="button" onClick={() => window.print()}>{t('carnet.print')}</button></div>}
      {share && <div className="notebook-share"><p role="status">{shareStatus}</p><label htmlFor="notebook-url">{t('carnet.linkLabel')}</label><input id="notebook-url" value={share} readOnly onFocus={(event) => event.target.select()} /></div>}
    </header>
    {(objects.status === 'loading' || rooms.status === 'loading') && <Loading />}
    {error && <ErrorState message={error.error} onRetry={() => { objects.retry(); rooms.retry() }} />}
    {objects.status === 'ok' && rooms.status === 'ok' && (saved.length ? <div className="carnet">{saved.map(([id,date]) => {
      const exhibit = objects.data.find((ex) => ex.id === id)
      return <ScrapbookCard key={id} exhibit={exhibit} date={date} roomName={rooms.data.find((r) => r.id === exhibit.room)?.name || exhibit.room} />
    })}</div> : <div className="carnet-empty"><MuseumArtwork /><div><p className="carnet-empty-title">{t('carnet.emptyTitle')}</p><p>{t('carnet.emptyText')}</p><Link className="btn" to="/salles">{t('carnet.emptyCta')}</Link></div></div>)}
  </article>
}
