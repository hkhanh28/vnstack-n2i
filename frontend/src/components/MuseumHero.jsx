import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ROOM_ORDER } from '../museum.js'
import { useReducedMotion, useScrollPosition } from '../visuals.js'
import { useT } from '../i18n.js'
export default function MuseumHero() {
  const [index, setIndex] = useState(0), reduced = useReducedMotion(), ref = useRef(null), t = useT()
  useScrollPosition(ref)
  useEffect(() => {
    const preload = document.createElement('link')
    preload.rel = 'preload'; preload.as = 'image'; preload.href = `${import.meta.env.BASE_URL}rooms/${ROOM_ORDER[0]}.webp`
    document.head.append(preload)
    return () => preload.remove()
  }, [])
  useEffect(() => {
    if (reduced) return
    const timer = setInterval(() => { if (!document.hidden) setIndex((i) => i + 1) }, 7000)
    return () => clearInterval(timer)
  }, [reduced])
  return <section className="museum-hero" ref={ref} aria-label={t('hero.aria')}>
    {[Math.max(0, index - 1), index].filter((v, i, a) => a.indexOf(v) === i).map((value) => <img key={value}
      className={`hero-cover${value === index ? ' current' : ''}`} src={`${import.meta.env.BASE_URL}rooms/${ROOM_ORDER[value % 6]}.webp`}
      alt="" width="1600" height="1000" decoding="async" />)}
    <div className="hero-shade" aria-hidden="true" />
    <div className="hero-editorial"><span className="eyebrow">{t('hero.eyebrow')}</span>
      <h1 tabIndex={-1}>{t('hero.title1')}<br /><em>{t('hero.title2')}</em></h1>
      <p>{t('hero.intro')}</p>
      <div className="hero-actions"><a className="btn" href="#souvenirs" onClick={(event) => {
        event.preventDefault(); document.getElementById('souvenirs')?.scrollIntoView({ behavior: reduced ? 'instant' : 'smooth' })
      }}>{t('hero.restore')}</a><Link to="/plan">{t('hero.find')}</Link></div>
    </div><span className="hero-scroll" aria-hidden="true">{t('hero.scroll')} <span>│</span></span>
  </section>
}
