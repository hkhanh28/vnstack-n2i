// Prologue — four full-height scenes; text surfaces through fog.
// "Passer l'introduction" and "Entrer dans le musée" set vnstack.introSeen.
// Under prefers-reduced-motion the four scenes form one static page.
import { useEffect, useRef, useState } from 'react'

const SCENES = [
  { id: 1, big: true, text: 'Tout semble s’effacer.' },
  {
    id: 2,
    text: 'Ce musée garde ce que l’humanité a inventé et découvert entre 2006 et 2046 — chaque objet, chaque progrès, chaque élan.',
  },
  {
    id: 3,
    text: 'Mais les noms s’estompent. Les dates se brouillent. Les visages derrière les objets s’éloignent, un à un.',
  },
  { id: 4, final: true, text: 'Voulez-vous nous aider à nous souvenir ?' },
]

export default function Prologue({ onDone }) {
  const [reduced] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
  const refs = useRef({})
  const [seen, setSeen] = useState({})

  useEffect(() => {
    if (reduced || typeof IntersectionObserver === 'undefined') {
      setSeen({ 1: true, 2: true, 3: true, 4: true })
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
