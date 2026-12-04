// Exhibit page: full-bleed hero with title overlay, story + impact in a
// readable column, metadata card, click-to-zoom lightbox, prev/next thumbs.
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useFetch } from '../hooks.js'
import { ErrorState, Loading } from '../ui.jsx'
import { usePageTitle } from '../usePageTitle.js'
import { roomAccent } from '../museum.js'
import ExhibitVisual from '../components/ExhibitVisual.jsx'
import VoiceGuide from '../components/VoiceGuide.jsx'
import Reveal from '../Reveal.jsx'
import * as carnetStore from '../carnetStore.js'
import * as registerStore from '../registerStore.js'

export default function ExhibitPage() {
  const { id } = useParams()
  const detail = useFetch(`/exhibits/${encodeURIComponent(id)}`)
  const siblings = useFetch(detail.data ? `/exhibits?room=${detail.data.room}` : null)
  const [lightbox, setLightbox] = useState(false)
  const lightboxCloseRef = useRef(null)
  const heroRef = useRef(null)
  const carnet = useSyncExternalStore(carnetStore.subscribe, carnetStore.getCarnet)
  const register = useSyncExternalStore(
    registerStore.subscribe,
    registerStore.getSnapshot
  )
  const isKids = register === 'kids'

  usePageTitle(detail.status === 'ok' ? detail.data.name : 'Exposition')

  useEffect(() => {
    if (!lightbox) return
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setLightbox(false)
        heroRef.current?.focus()
      }
      if (e.key === 'Tab') e.preventDefault() // the close button is the only focusable node
    }
    window.addEventListener('keydown', onKey)
    lightboxCloseRef.current?.focus()
    return () => window.removeEventListener('keydown', onKey)
  }, [lightbox])

  function closeLightbox() {
    setLightbox(false)
    heroRef.current?.focus()
  }

  if (detail.status === 'loading' || detail.status === 'idle') return <Loading />
  if (detail.status === 'error') {
    return (
      <>
        <Link to="/" className="back-link">Retour à l’accueil</Link>
        <ErrorState message={detail.error} onRetry={detail.retry} />
      </>
    )
  }

  const data = detail.data
  const accent = roomAccent(data.room)
  const roomList = siblings.status === 'ok' ? siblings.data : []
  const index = roomList.findIndex((e) => e.id === data.id)
  const prev = index > 0 ? roomList[index - 1] : null
  const next = index >= 0 && index < roomList.length - 1 ? roomList[index + 1] : null

  return (
    <article className="exhibit-page" style={{ '--room-c': accent }}>
      <Link to={`/room/${data.room}`} className="back-link">Retour à la salle</Link>

      {/* full-bleed hero, click to zoom */}
      <Reveal className="exhibit-hero-wrap">
        <button
          type="button"
          ref={heroRef}
          className="exhibit-hero-btn"
          aria-label={`Agrandir l’image de ${data.name}`}
          onClick={() => setLightbox(true)}
        >
          <ExhibitVisual exhibit={data} room={data.room} className="vis-hero" eager />
          <span className="exhibit-overlay" aria-hidden="true" />
          <span className="exhibit-overlay-content">
            <span className="badge">Année {data.year}</span>
            <span className="exhibit-overlay-title">{data.name}</span>
          </span>
        </button>
      </Reveal>

      {/* voice guide, directly under the title */}
      {data.audio || data.summary ? <VoiceGuide exhibit={data} /> : null}

      {/* long image description for blind visitors — omitted when absent */}
      {data.description_longue && (
        <Reveal as="section" className="image-description">
          <h2>Description détaillée de l’image</h2>
          <p>{data.description_longue}</p>
        </Reveal>
      )}

      <div className="exhibit-body">
        <aside className="exhibit-marginalia" aria-label="Fragment du souvenir">
          <p className="exhibit-fragment">{data.fragment}</p>
        </aside>
        <div className="exhibit-main">
          <Reveal>
            <section>
              <h2>L’histoire</h2>
              <p>{isKids ? data.kids || data.summary : data.story}</p>
            </section>
          </Reveal>
          <Reveal>
            <section>
              <h2>Impact</h2>
              <p>{data.impact}</p>
            </section>
          </Reveal>
        </div>

        <aside className="exhibit-aside">
          <Reveal className="meta-card">
            <h2>Fiche</h2>
            <dl>
              <dt>Année</dt>
              <dd>{data.year}</dd>
              <dt>Salle</dt>
              <dd><Link to={`/room/${data.room}`} className="room-badge">{data.room}</Link></dd>
              <dt>Inventeur</dt>
              <dd>{data.inventor}</dd>
            </dl>
            <button
              type="button"
              className={`btn btn-carnet${carnet[data.id] ? ' btn-carnet-saved' : ''}`}
              aria-pressed={Boolean(carnet[data.id])}
              onClick={() => carnetStore.rememberExhibit(data.id)}
            >
              {carnet[data.id]
                ? `Sauvé dans mon carnet · ${carnet[data.id]}`
                : 'Je me souviens de cet objet'}
            </button>
          </Reveal>
        </aside>
      </div>

      {/* prev / next with thumbnails */}
      <nav className="siblings" aria-label="Expositions voisines dans la salle">
        {prev ? (
          <Link to={`/exhibit/${prev.id}`} className="sib-item">
            <ExhibitVisual exhibit={prev} room={data.room} className="vis-thumb" />
            <span className="sib-label">← {prev.name}</span>
            <span className="badge">{prev.year}</span>
          </Link>
        ) : <span className="sib-placeholder" />}
        {next ? (
          <Link to={`/exhibit/${next.id}`} className="sib-item sib-next">
            <ExhibitVisual exhibit={next} room={data.room} className="vis-thumb" />
            <span className="sib-label">{next.name} →</span>
            <span className="badge">{next.year}</span>
          </Link>
        ) : <span className="sib-placeholder" />}
      </nav>

      {lightbox && (
        <div className="lightbox" role="dialog" aria-modal="true" aria-label={`Image agrandie : ${data.name}`}>
          <ExhibitVisual exhibit={data} room={data.room} className="vis-full" eager />
          <button
            type="button"
            ref={lightboxCloseRef}
            className="lightbox-close"
            onClick={closeLightbox}
          >
            Fermer <span aria-hidden="true">×</span>
          </button>
        </div>
      )}
    </article>
  )
}
