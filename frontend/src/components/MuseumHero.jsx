import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ROOM_ORDER } from '../museum.js'
import { useReducedMotion, useScrollPosition } from '../visuals.js'
export default function MuseumHero() {
  const [index, setIndex] = useState(0), reduced = useReducedMotion(), ref = useRef(null)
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
  return <section className="museum-hero" ref={ref} aria-label="Bienvenue au musée">
    {[Math.max(0, index - 1), index].filter((v, i, a) => a.indexOf(v) === i).map((value) => <img key={value}
      className={`hero-cover${value === index ? ' current' : ''}`} src={`${import.meta.env.BASE_URL}rooms/${ROOM_ORDER[value % 6]}.webp`}
      alt="" width="1600" height="1000" decoding="async" fetchPriority={value === 0 ? 'high' : 'auto'} />)}
    <div className="hero-shade" aria-hidden="true" />
    <div className="hero-editorial"><span className="eyebrow">Une archive du futur · 2006—2046</span>
      <h1>Le Musée des Réussites<br /><em>de l’Humanité</em></h1>
      <p>Ce que nous avons accompli mérite qu’on s’en souvienne.</p>
      <div className="hero-actions"><a className="btn" href="#souvenirs" onClick={(event) => {
        event.preventDefault(); document.getElementById('souvenirs')?.scrollIntoView({ behavior: reduced ? 'instant' : 'smooth' })
      }}>Restituer un souvenir</a><Link to="/plan">Se repérer dans le musée</Link></div>
    </div><span className="hero-scroll" aria-hidden="true">Défiler pour se souvenir <span>│</span></span>
  </section>
}
