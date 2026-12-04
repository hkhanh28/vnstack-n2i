import { useState, useSyncExternalStore } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useFetch } from '../hooks.js'
import { ErrorState, Loading } from '../ui.jsx'
import { usePageTitle } from '../usePageTitle.js'
import { useLanguage } from '../language.js'
import { idHash, useExhibitAccent } from '../visuals.js'
import { notebookUrl, sharedIds } from '../notebook.js'
import ExhibitVisual from '../components/ExhibitVisual.jsx'
import * as carnetStore from '../carnetStore.js'

function ScrapbookCard({ exhibit, date, roomName }) {
  const accent = useExhibitAccent(exhibit), language = useLanguage()
  return <Link to={`/exhibit/${exhibit.id}`} className="carnet-card"
    style={{ '--room-c': accent, '--exhibit-c': accent, '--tilt': `${idHash(exhibit.id) % 401 / 100 - 2}deg` }}>
    <ExhibitVisual exhibit={exhibit} room={exhibit.room} className="vis-carnet" />
    <span className="carnet-card-body"><span className="carnet-card-meta"><time>{exhibit.year}</time><span lang={language}>{roomName}</span></span>
      <span className="carnet-card-name" lang={language}>{exhibit.name}</span>
      <span className="carnet-card-date">{date ? `Sauvé le ${new Date(`${date}T00:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}` : 'Souvenir transmis'}</span>
    </span>
  </Link>
}
export default function CarnetPage() {
  usePageTitle('Le carnet — souvenirs du musée')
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
    setShareStatus('Copiez le lien ci-dessous pour transmettre ces souvenirs.')
    try { await navigator.clipboard.writeText(url); setShareStatus('Lien copié. Ces souvenirs peuvent maintenant voyager.') }
    catch { setShareStatus('Copiez le lien ci-dessous pour transmettre ces souvenirs.') }
  }
  return <article className="carnet-page">
    <Link className="back-link" to="/">Retour au musée</Link>
    <header className="carnet-head"><span className="eyebrow">Une petite archive personnelle</span><h1>{isShared ? 'Un carnet transmis' : 'Mon carnet'}</h1>
      <p className="lead">Les objets dont vous vous souvenez, rassemblés comme des notes fixées à la hâte, avant que la brume ne les reprenne.</p>
      <p className="carnet-note" aria-live="polite">{isShared ? `Ce carnet rassemble ${saved.length} ${saved.length === 1 ? 'souvenir' : 'souvenirs'} sur ${objects.data?.length || 36}.` : `Vous avez sauvé ${saved.length} ${saved.length === 1 ? 'souvenir' : 'souvenirs'} sur ${objects.data?.length || 36}.`}</p>
      {isShared && <p>Les souvenirs de ce carnet restent ceux de son auteur. <Link to="/carnet">Retrouver mon carnet</Link></p>}
      {saved.length > 0 && <div className="carnet-actions"><button className="btn" type="button" onClick={shareNotebook}>Partager mon carnet</button><button className="btn" type="button" onClick={() => window.print()}>Imprimer mon carnet</button></div>}
      {share && <div className="notebook-share"><p role="status">{shareStatus}</p><label htmlFor="notebook-url">Lien du carnet</label><input id="notebook-url" value={share} readOnly onFocus={(event) => event.target.select()} /></div>}
    </header>
    {(objects.status === 'loading' || rooms.status === 'loading') && <Loading />}
    {error && <ErrorState message={error.error} onRetry={() => { objects.retry(); rooms.retry() }} />}
    {objects.status === 'ok' && rooms.status === 'ok' && (saved.length ? <div className="carnet">{saved.map(([id,date]) => {
      const exhibit = objects.data.find((ex) => ex.id === id)
      return <ScrapbookCard key={id} exhibit={exhibit} date={date} roomName={rooms.data.find((r) => r.id === exhibit.room)?.name || exhibit.room} />
    })}</div> : <div className="carnet-empty"><p className="carnet-empty-title">Le carnet attend votre premier souvenir.</p><p>Un objet vous rappelle quelqu’un, un lieu, un geste ? Ouvrez sa fiche et dites « Je me souviens de cet objet ». Il trouvera sa place ici.</p><Link className="btn" to="/salles">Retrouver les objets du musée</Link></div>)}
  </article>
}
