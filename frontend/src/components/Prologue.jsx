// Prologue — three full-height scenes, each with an exhibit image behind it
// at low brightness with a slow parallax drift, so no screen is ever empty.
// "Passer l'introduction" and "Entrer dans le musée" set vnstack.introSeen.
// Under prefers-reduced-motion the three scenes form one static page.
import { useEffect, useRef, useState } from 'react'

const SCENES = [
  { id: 1, img: 'solar-skin', big: true, text: 'Tout semble s’effacer.' },
  {
    id: 2,
    img: 'carnet-des-bourgeons',
    text: 'Ce musée garde les inventions et les découvertes de 2006 à 2046. Mais les noms s’estompent, les dates se brouillent, les visages derrière les objets s’éloignent, un à un.',
  },
  { id: 3, img: 'atlas-du-ciel', final: true, text: 'Voulez-vous nous aider à nous souvenir ?' },
]

export default function Prologue({ onDone }) {
  const [reduced] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
  const refs = useRef({})
  const [seen, setSeen] = useState({})

  useEffect(() => {
    if (reduced || typeof IntersectionObserver === 'undefined') {
      setSeen({ 1: true, 2: true, 3: true })
      return
    }
    const obs = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const id = Number(entry.target.dataset.scene)
            setSeen((s) => (s[id] ? s : { ...s, [id]: true }))
            obs.unobserve(entry.target)
          }
        }
      },
      { threshold: 0.4 }
    )
    Object.values(refs.current).forEach((el) => el && obs.observe(el))
    return () => obs.disconnect()
  }, [reduced])

  function finish() {
    try {
      window.localStorage.setItem('vnstack.introSeen', '1')
    } catch {
      // storage unavailable: the introduction simply shows again later
    }
    onDone()
  }

  return (
    <div className="prologue">
      {SCENES.map((scene) => (
        <section
          key={scene.id}
          ref={(el) => {
            refs.current[scene.id] = el
          }}
          data-scene={scene.id}
          className={`pro-scene${seen[scene.id] ? ' in' : ''}`}
        >
          <div className="pro-bg" aria-hidden="true">
            <img
              src={`${import.meta.env.BASE_URL}exhibits/${scene.img}.webp`}
              alt=""
              loading={scene.id === 1 ? 'eager' : 'lazy'}
              decoding="async"
            />
          </div>
          <div className="pro-scene-inner">
            {scene.big ? (
              <h1 className="pro-big">{scene.text}</h1>
            ) : scene.final ? (
              <>
                <h2 className="pro-question">{scene.text}</h2>
                <p className="pro-invite">
                  Chaque exposition révélée ravive un fragment de cette mémoire.
                </p>
                <div className="pro-actions">
                  <button type="button" className="btn" onClick={finish}>
                    Entrer dans le musée
                  </button>
                  <button type="button" className="pro-skip" onClick={finish}>
                    Passer l’introduction
                  </button>
                </div>
              </>
            ) : (
              <p className="pro-text">{scene.text}</p>
            )}
          </div>
        </section>
      ))}
    </div>
  )
}
