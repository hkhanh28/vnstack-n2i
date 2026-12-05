// Exhibit page: full-bleed hero with title overlay, story + impact in a
// readable column, metadata card, click-to-zoom lightbox, prev/next thumbs.
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useFetch } from '../hooks.js'
import { ErrorState, Loading } from '../ui.jsx'
import { usePageTitle } from '../usePageTitle.js'
import { useExhibitAccent } from '../visuals.js'
import { useLanguage } from '../language.js'
import { formatDay } from '../dates.js'
import { useT } from '../i18n.js'
import ExhibitVisual from '../components/ExhibitVisual.jsx'
import VoiceGuide from '../components/VoiceGuide.jsx'
import Reveal from '../Reveal.jsx'
import * as carnetStore from '../carnetStore.js'
import * as revealStore from '../revealStore.js'
import * as registerStore from '../registerStore.js'
function Neighbour({ exhibit, next, language }) {
  const accent = useExhibitAccent(exhibit)
  const t = useT()
  return <Link to={`/exhibit/${exhibit.id}`} className={`sib-item${next ? ' sib-next' : ''}`} style={{ '--exhibit-c': accent }}>
    <ExhibitVisual exhibit={exhibit} room={exhibit.room} className="vis-thumb" />
    <span className="sib-label" lang={language}><small>{next ? t('exhibit.next') : t('exhibit.prev')}</small>{exhibit.name}</span><span className="badge">{exhibit.year}</span>
  </Link>
}

export default function ExhibitPage() {
  const { id } = useParams()
  const detail = useFetch(`/exhibits/${encodeURIComponent(id)}`)
  const siblings = useFetch(detail.data ? `/exhibits?room=${encodeURIComponent(detail.data.room)}` : null)
  const rooms = useFetch('/rooms')
  const accent = useExhibitAccent(detail.data)
  const language = useLanguage()
  const t = useT()
  useSyncExternalStore(revealStore.subscribe, revealStore.getSnapshot)
  const [lightbox, setLightbox] = useState(false)
  const lightboxCloseRef = useRef(null)
  const heroRef = useRef(null)
  const dialogRef = useRef(null)
  const carnet = useSyncExternalStore(carnetStore.subscribe, carnetStore.getCarnet)
  const register = useSyncExternalStore(
    registerStore.subscribe,
    registerStore.getSnapshot
  )
  const isKids = register === 'kids'

  usePageTitle(t('hist.docTitle', { title: detail.status === 'ok' ? detail.data.name : t('exhibit.docTitle') }))

  useEffect(() => {
    if (!lightbox) return
    const trigger = heroRef.current
    dialogRef.current?.showModal()
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setLightbox(false)
        heroRef.current?.focus()
      }
      if (e.key === 'Tab') { e.preventDefault(); lightboxCloseRef.current?.focus() }
    }
    window.addEventListener('keydown', onKey)
    lightboxCloseRef.current?.focus()
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = previousOverflow
      trigger?.focus()
    }
  }, [lightbox])

  function closeLightbox() {
    setLightbox(false)
    heroRef.current?.focus()
  }

  if (detail.status === 'loading' || detail.status === 'idle') return <Loading />
  if (detail.status === 'error') {
    return (
      <>
        <Link to="/" className="back-link">{t('exhibit.backHome')}</Link>
        <ErrorState message={detail.error} onRetry={detail.retry} notFound={detail.notFound} />
      </>
    )
  }

  const data = detail.data
  const roomName = rooms.data?.find((r) => r.id === data.room)?.name || data.room
  const revealed = revealStore.getRevealedIds().includes(data.id)
  const roomList = siblings.status === 'ok' ? siblings.data : []
  const index = roomList.findIndex((e) => e.id === data.id)
  const prev = index > 0 ? roomList[index - 1] : null
  const next = index >= 0 && index < roomList.length - 1 ? roomList[index + 1] : null

  return (
    <article className="exhibit-page" style={{ '--room-c': accent, '--exhibit-c': accent }}>
      <Link to={`/room/${data.room}`} className="back-link">{t('exhibit.backRoom')}</Link>

      {/* full-bleed hero, click to zoom */}
      <Reveal className="exhibit-hero-wrap">
        <button
          type="button"
          ref={heroRef}
          className="exhibit-hero-btn"
          aria-label={t('exhibit.zoomAria', { year: t('exhibit.year', { year: data.year }), name: data.name })}
          onClick={() => { revealStore.revealExhibit(data.id); setLightbox(true) }}
        >
          <ExhibitVisual exhibit={data} room={data.room} className="vis-hero" eager />
          <span className="exhibit-overlay" aria-hidden="true" />
          <span className="exhibit-overlay-content">
            <span className="badge">{t('exhibit.year', { year: data.year })}</span>{' '}
            <span className="exhibit-overlay-title" lang={language}>{data.name}</span>
          </span>
        </button>
      </Reveal>
      <h1 className="visually-hidden" lang={language}>{data.name}</h1>
      <p className="memory-status" role="status">{revealed ? t('status.restored') : t('status.fading')} · {t('exhibit.clickHint')}</p>

      {/* voice guide, directly under the title */}
      {data.audio || data.summary ? <VoiceGuide exhibit={data} /> : null}

      {/* long image description for blind visitors — omitted when absent */}
      {data.description_longue && (
        <Reveal as="section" className="image-description">
          <h2>{t('exhibit.imageDescription')}</h2>
          <p>{data.description_longue}</p>
        </Reveal>
      )}

      <div className="exhibit-body">
        <aside className="exhibit-fragment" lang={language}><span>{t('exhibit.fragmentLabel')}</span><blockquote>{data.fragment || data.summary}</blockquote></aside>
        <div className="exhibit-main">
          <p className="lead" lang={language}>{data.summary}</p>
          <Reveal>
            <section>
              <h2>{t('exhibit.story')}</h2>
              <p lang={language}>{isKids ? data.kids || data.summary : data.story}</p>
            </section>
          </Reveal>
          <Reveal>
            <section>
              <h2>{t('exhibit.impact')}</h2>
              <p lang={language}>{data.impact}</p>
            </section>
          </Reveal>
        </div>

        <aside className="exhibit-aside">
          <Reveal className="meta-card">
            <h2>{t('exhibit.fiche')}</h2>
            <dl>
              <dt>{t('exhibit.yearLabel')}</dt>
              <dd>{data.year}</dd>
              <dt>{t('exhibit.roomLabel')}</dt>
              <dd><Link className="exhibit-room-badge" lang={language} to={`/room/${data.room}`}>{roomName}</Link></dd>
              <dt>{t('exhibit.inventor')}</dt>
              <dd>{data.inventor}</dd>
            </dl>
            <button
              type="button"
              className={`btn btn-carnet${carnet[data.id] ? ' btn-carnet-saved' : ''}`}
              aria-pressed={Boolean(carnet[data.id])}
              onClick={() => carnetStore.rememberExhibit(data.id)}
            >
              {carnet[data.id]
                ? t('exhibit.saved', { date: formatDay(carnet[data.id], language) })
                : t('exhibit.remember')}
            </button>
          </Reveal>
        </aside>
      </div>

      {/* prev / next with thumbnails */}
      <nav className="siblings" aria-label={t('exhibit.siblingsAria')}>
        {prev ? <Neighbour exhibit={prev} language={language} /> : <span className="sib-placeholder" />}
        {next ? <Neighbour exhibit={next} next language={language} /> : <span className="sib-placeholder" />}
      </nav>

      {lightbox && (
        <dialog ref={dialogRef} className="lightbox" aria-label={t('exhibit.lightboxAria', { name: data.name })} onCancel={(event) => { event.preventDefault(); closeLightbox() }}>
          <ExhibitVisual exhibit={data} room={data.room} className="vis-full" eager />
          <button
            type="button"
            ref={lightboxCloseRef}
            className="lightbox-close"
            onClick={closeLightbox}
          >
            {t('exhibit.close')} <span aria-hidden="true">×</span>
          </button>
        </dialog>
      )}
    </article>
  )
}
