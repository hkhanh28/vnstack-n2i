import { useEffect, useRef, useState } from 'react'
import { useLanguage } from '../language.js'

// Years picked so the strip covers the whole 2006-2025 span with varied images.
const FEATURED = ['reprogramming-2006', 'kepler-2009', 'crispr-2012', 'philae-2014', 'alphago-2016',
  'data-rights-2018', 'alphafold-2020', 'ingenuity-2021']

export default function HistoryTimeline() {
  const language = useLanguage(), en = language === 'en', track = useRef(null)
  const [items, setItems] = useState([])
  useEffect(() => {
    let alive = true
    fetch(`${import.meta.env.BASE_URL}data/milestones.json`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('milestones'))))
      .then((all) => {
        if (!alive) return
        const byId = new Map(all.map((m) => [m.id, m]))
        const picked = FEATURED.map((id) => byId.get(id)).filter((m) => m && m.image && m.image.url)
        setItems(picked)
      })
      .catch(() => { if (alive) setItems([]) })
    return () => { alive = false }
  }, [])
  if (items.length === 0) return null
  const scroll = (dir) => track.current?.scrollBy({ left: dir * track.current.clientWidth * 0.8, behavior: 'smooth' })
  return <section className="history-section" aria-labelledby="history-title">
    <div className="section-heading"><div>
      <span className="eyebrow">{en ? 'What really happened · 2006—2025' : 'Ce qui a vraiment eu lieu · 2006—2025'}</span>
      <h2 id="history-title">{en ? 'Twenty years we can still prove.' : 'Vingt ans que nous pouvons encore prouver.'}</h2></div>
      <div className="history-nav">
        <button type="button" onClick={() => scroll(-1)} aria-label={en ? 'Previous' : 'Précédents'}>←</button>
        <button type="button" onClick={() => scroll(1)} aria-label={en ? 'Next' : 'Suivants'}>→</button>
      </div></div>
    <p className="section-intro">{en
      ? 'Real discoveries, real photographs, each one sourced. Behind them, the museum keeps inventing what comes next.'
      : 'De vraies découvertes, de vraies photographies, chacune sourcée. Derrière elles, le musée imagine la suite.'}</p>
    <ol className="history-track" ref={track} tabIndex={0} aria-label={en ? 'Timeline of real milestones' : 'Frise des jalons réels'}>
      {items.map((m) => <li key={m.id} className="history-card">
        <figure>
          <img src={m.image.url} alt={en ? m.image.alt_en : m.image.alt} loading="lazy" decoding="async" width="480" height="320"
            onError={(e) => { e.currentTarget.style.visibility = 'hidden' }} />
          <figcaption>{m.image.credit} · {m.image.licence}</figcaption>
        </figure>
        <div className="history-body">
          <span className="history-year">{m.year}</span>
          <h3>{en ? m.title_en : m.title}</h3>
          <p>{en ? m.summary_en : m.summary}</p>
        </div>
      </li>)}
      <li className="history-card history-seam" aria-label={en ? 'The museum continues in 2046' : 'Le musée continue en 2046'}>
        <div className="history-body">
          <span className="history-year">2026 → 2046</span>
          <h3>{en ? 'And what comes after?' : 'Et ce qui vient après ?'}</h3>
          <p>{en ? 'From here the objects are imagined, and the memory fades. Reveal them one by one.'
            : 'À partir d’ici les objets sont imaginés, et la mémoire s’efface. Révélez-les un par un.'}</p>
          <a className="btn" href="#souvenirs">{en ? 'Enter the fading rooms' : 'Entrer dans les salles qui s’effacent'}</a>
        </div>
      </li>
    </ol>
  </section>
}
