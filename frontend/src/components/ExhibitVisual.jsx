// Shared exhibit image with a never-broken fallback.
// Images are resolved by convention: /exhibits/<id>.webp (the API "image"
// field is contract-only and points at files that do not exist). Alt text:
// frontend/public/exhibits/alts.json (French) or alts-en.json (English) when
// present, else the name, which the API already gives in the right language.
import { useEffect, useState } from 'react'
import { useLanguage } from '../language.js'
import { roomAccent, roomGradient } from '../museum.js'
import { sampleAccent } from '../visuals.js'

const altsCache = {}

function loadAlts(language) {
  const file = language === 'en' ? 'alts-en.json' : 'alts.json'
  if (!altsCache[file]) {
    altsCache[file] = fetch(`${import.meta.env.BASE_URL}exhibits/${file}`)
      .then((r) => (r.ok ? r.json() : {}))
      .catch(() => ({}))
  }
  return altsCache[file]
}

export default function ExhibitVisual({ exhibit, room, className = '', eager = false }) {
  const [failed, setFailed] = useState(null)
  const [loaded, setLoaded] = useState(null)
  const [altText, setAltText] = useState(exhibit.name)
  const language = useLanguage()

  useEffect(() => {
    let alive = true
    setAltText(exhibit.name)
    loadAlts(language).then((map) => {
      if (alive && map[exhibit.id]) setAltText(map[exhibit.id])
    })
    return () => {
      alive = false
    }
  }, [exhibit.id, exhibit.name, language])

  const accent = roomAccent(room)
  const cls = `exhibit-visual ${loaded === exhibit.id ? 'image-loaded' : ''} ${className}`.trim()

  return (
    <div className={cls} style={{ '--vis-accent': accent }}>
      {failed === exhibit.id ? (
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
          width="800"
          height="600"
          onLoad={(event) => { setLoaded(exhibit.id); sampleAccent(event.currentTarget, exhibit.id) }}
          onDragStart={(event) => event.preventDefault()}
          className="vis-img"
          onError={() => setFailed(exhibit.id)}
        />
      )}
    </div>
  )
}
