import { useRef } from 'react'
import { useScrollPosition } from '../visuals.js'
import { useT } from '../i18n.js'

const SCENES = [
  { image: 'boite-des-voix', titleKey: 'prologue.scene1Title', textKey: 'prologue.scene1Text' },
  { image: 'alphabet-de-terre', titleKey: 'prologue.scene2Title', textKey: 'prologue.scene2Text' },
  { image: 'lampe-a-manivelle', titleKey: 'prologue.scene3Title', textKey: 'prologue.scene3Text' },
]
function Scene({ scene, index, onDone }) {
  const t = useT()
  const ref = useRef(null)
  useScrollPosition(ref)
  return <section ref={ref} className="intro-scene">
    <img src={`${import.meta.env.BASE_URL}exhibits/${scene.image}.webp`} alt="" decoding="async" loading={index ? 'lazy' : 'eager'} width="1200" height="900" />
    <div className="intro-copy"><span className="eyebrow">{t('prologue.eyebrow')}</span>
      {index === 0 ? <h1>{t(scene.titleKey)}</h1> : <h2>{t(scene.titleKey)}</h2>}<p>{t(scene.textKey)}</p>
      {index === 2 && <button className="btn" type="button" onClick={onDone}>{t('prologue.enter')}</button>}
    </div>
  </section>
}
export default function Prologue({ onDone }) {
  const t = useT()
  return <div className="introduction"><button type="button" className="intro-skip" onClick={onDone}>{t('prologue.skip')}</button>
    {SCENES.map((scene, index) => <Scene key={scene.image} scene={scene} index={index} onDone={onDone} />)}
  </div>
}
