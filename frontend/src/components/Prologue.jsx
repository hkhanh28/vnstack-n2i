import { useRef } from 'react'
import { useScrollPosition } from '../visuals.js'
const SCENES = [
  { image: 'boite-des-voix', title: 'Tout semble s’effacer.', text: '2046. Dans ce musée, les objets attendent encore que quelqu’un se souvienne.' },
  { image: 'alphabet-de-terre', title: 'Il reste une trace.', text: 'Un geste, une voix, une invention. Quarante années de petites et de grandes réussites, gardées ici.' },
  { image: 'lampe-a-manivelle', title: 'Votre regard les ramène.', text: 'Devenez Gardien de mémoire. Prenez le temps de regarder : chaque souvenir restitué compte.' },
]
function Scene({ scene, index, onDone }) {
  const ref = useRef(null)
  useScrollPosition(ref)
  return <section ref={ref} className="intro-scene">
    <img src={`${import.meta.env.BASE_URL}exhibits/${scene.image}.webp`} alt="" decoding="async" loading={index ? 'lazy' : 'eager'} width="1200" height="900" />
    <div className="intro-copy"><span className="eyebrow">2046 · Gardien de mémoire</span>
      {index === 0 ? <h1>{scene.title}</h1> : <h2>{scene.title}</h2>}<p>{scene.text}</p>
      {index === 2 && <button className="btn" type="button" onClick={onDone}>Entrer dans le musée</button>}
    </div>
  </section>
}
export default function Prologue({ onDone }) {
  return <div className="introduction"><button type="button" className="intro-skip" onClick={onDone}>Passer l’introduction</button>
    {SCENES.map((scene, index) => <Scene key={scene.image} scene={scene} index={index} onDone={onDone} />)}
  </div>
}
