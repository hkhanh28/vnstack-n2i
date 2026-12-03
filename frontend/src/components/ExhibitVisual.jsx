// Shared exhibit image with a never-broken fallback.
// Images are resolved by convention: /exhibits/<id>.webp (the API "image"
// field is contract-only and points at files that do not exist). Alt text:
// frontend/public/exhibits/alts.json when present, else the name.
// Each exhibit carries its own accent colour (--ex-c, averaged from its image
// central region, room accent as fallback) cascaded onto the nearest card.
import { useEffect, useRef, useState } from 'react'
import { roomAccent, roomGradient } from '../museum.js'
import { useExhibitColor } from '../useExhibitColor.js'

let altsCache = null

function loadAlts() {
  if (!altsCache) {
    altsCache = fetch(`${import.meta.env.BASE_URL}exhibits/alts.json`)
      .then((r) => (r.ok ? r.json() : {}))
      .catch(() => ({}))
  }
  return altsCache
}

const HOST_SELECTOR = '.card, .exhibit-page, .carnet-card, .sib-item, .gallery-tile, .room-card'

export default function ExhibitVisual({ exhibit, room, className = '', eager = false }) {
  const [failed, setFailed] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [altText, setAltText] = useState(exhibit.name)
  const rootRef = useRef(null)
  const accent = roomAccent(room)
  const color = useExhibitColor(
    exhibit.id,
    `${import.meta.env.BASE_URL}exhibits/${exhibit.id}.webp`,
    accent
  )

  useEffect(() => {
    const el = rootRef.current
    if (!el) return
    el.style.setProperty('--ex-c', color)
    const host = el.closest(HOST_SELECTOR)
    if (host) host.style.setProperty('--ex-c', color)
  }, [color])

  useEffect(() => {
    let alive = true
    loadAlts().then((map) => {
      if (alive && map[exhibit.id]) setAltText(map[exhibit.id])
    })
    return () => {
      alive = false
    }
  }, [exhibit.id])

  const cls = `exhibit-visual ${className}${loaded ? ' vis-loaded' : ''}`.trim()

  return (
    <div ref={rootRef} className={cls} style={{ '--vis-accent': accent, '--ex-c': color }}>
      {failed ? (
        <div className="vis-fallback" role="img" aria-label={altText}
             style={{ background: roomGradient(room), color: accent }}>
          <svg viewBox="0 0 48 48" aria-hidden="true" className="vis-glyph">
            <path d="M8 40v-14c0-8.8 7.2-16 16-16s16 7.2 16 16v14"
                  fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M4 40h40" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
          <span className="vis-fallback-name">{exhibit.name}</span>
        </div>
      ) : (
        <img
          src={`${import.meta.env.BASE_URL}exhibits/${exhibit.id}.webp`}
          alt={altText}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          className="vis-img"
          onLoad={() => setLoaded(true)}
          onError={() => { setFailed(true); setLoaded(true) }}
        />
      )}
    </div>
  )
}
