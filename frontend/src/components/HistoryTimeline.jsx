import { useEffect, useRef, useState } from 'react'
import { useLanguage } from '../language.js'
import { useT } from '../i18n.js'
import HistoryImage from './HistoryImage.jsx'
import { useReducedMotion } from '../visuals.js'

// Years picked so the strip covers the whole 2006-2025 span with varied images.
const FEATURED = ['reprogramming-2006', 'kepler-2009', 'crispr-2012', 'philae-2014', 'alphago-2016',
  'data-rights-2018', 'alphafold-2020', 'ingenuity-2021']

export default function HistoryTimeline() {
  const language = useLanguage(), en = language === 'en', t = useT(), track = useRef(null)
  const reduced = useReducedMotion()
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
  const scroll = (dir) => track.current?.scrollBy({ left: dir * track.current.clientWidth * 0.8, behavior: reduced ? 'auto' : 'smooth' })
  return <section className="history-section" aria-labelledby="history-title">
    <div className="section-heading"><div>
      <span className="eyebrow">{t('timeline.eyebrow')}</span>
      <h2 id="history-title">{t('timeline.title')}</h2></div>
      <div className="history-nav">
        <button type="button" onClick={() => scroll(-1)} aria-label={t('timeline.prev')}>←</button>
        <button type="button" onClick={() => scroll(1)} aria-label={t('timeline.next')}>→</button>
      </div></div>
    <p className="section-intro">{t('timeline.intro')}</p>
    <ol className="history-track" ref={track} aria-label={t('timeline.trackAria')}>
      {items.map((m) => <li key={m.id} className="history-card">
        <HistoryImage item={m} />
        <div className="history-body">
          <span className="history-year">{m.year}</span>
          <h3>{en ? m.title_en : m.title}</h3>
          <p>{en ? m.summary_en : m.summary}</p>
        </div>
      </li>)}
      <li className="history-card history-seam" aria-label={t('timeline.seamAria')}>
        <div className="history-body">
          <span className="history-year">2026 → 2046</span>
          <h3>{t('timeline.seamTitle')}</h3>
          <p>{t('timeline.seamText')}</p>
          {/* HashRouter reads a bare "#souvenirs" as a route, so scroll by hand. */}
          <a className="btn" href="#souvenirs" onClick={(event) => {
            event.preventDefault(); document.getElementById('souvenirs')?.scrollIntoView({ behavior: reduced ? 'instant' : 'smooth' })
          }}>{t('timeline.cta')}</a>
        </div>
      </li>
    </ol>
  </section>
}
