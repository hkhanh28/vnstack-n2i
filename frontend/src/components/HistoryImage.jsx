import { useEffect, useRef, useState } from 'react'
import { useLanguage } from '../language.js'
import { useReducedMotion } from '../visuals.js'
import { LocalText, pick } from './HistoryShared.jsx'

const T = {
  fr: { lost: 'Image perdue', imagined: 'Aucune photographie ne documenterait cette projection.', unavailable: 'Image indisponible. La description reste accessible.', pause: 'Arrêter l’animation', play: 'Lancer l’animation', frame: 'Préparation de l’image fixe…', source: 'Page source de l’image', licence: 'Licence', description: 'Description détaillée de l’image' },
  en: { lost: 'Lost image', imagined: 'No photograph would document this projection.', unavailable: 'Image unavailable. Its description remains accessible.', pause: 'Stop animation', play: 'Start animation', frame: 'Preparing the still frame…', source: 'Image source page', licence: 'Licence', description: 'Detailed image description' },
}
function AnimatedImage({ image }) {
  const language = useLanguage(), t = T[language], reduced = useReducedMotion()
  const [playing, setPlaying] = useState(!reduced)
  const [frame, setFrame] = useState('loading')
  const canvas = useRef(null)
  useEffect(() => { if (reduced) setPlaying(false) }, [reduced])
  useEffect(() => {
    let alive = true
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 15000)
    async function draw() {
      try {
        const response = await fetch(image.url, { signal: controller.signal })
        if (!response.ok) throw Error('Image unavailable')
        // createImageBitmap of an animated Blob decodes its first frame.
        const bitmap = await createImageBitmap(await response.blob())
        try {
          if (!alive || !canvas.current) return
          const target = canvas.current
          target.width = bitmap.width; target.height = bitmap.height
          const context = target.getContext('2d')
          if (!context) throw Error('Canvas unavailable')
          context.drawImage(bitmap, 0, 0)
          setFrame('ok')
        } finally { bitmap.close() }
      } catch { if (alive) setFrame('error') }
      finally { clearTimeout(timeout) }
    }
    // Async fetch + decode is intentionally fire-and-forget; every branch is
    // guarded by try/catch and the state only updates while the effect is alive.
    draw().catch(() => { if (alive) setFrame('error') })
    return () => { alive = false; controller.abort(); clearTimeout(timeout) }
  }, [image.url])
  return <>
    <div className="history-image-frame">
      {playing && <img src={image.url} alt={pick(image, 'alt', language)} onError={() => { setPlaying(false); setFrame('error') }} />}
      <canvas ref={canvas} hidden={playing || frame !== 'ok'} role="img" aria-label={pick(image, 'alt', language)}>{pick(image, 'alt', language)}</canvas>
      {!playing && frame !== 'ok' && <p role="status">{frame === 'loading' ? t.frame : t.unavailable}</p>}
    </div>
    <button type="button" aria-pressed={playing} onClick={() => setPlaying((p) => !p)}>{playing ? t.pause : t.play}</button>
  </>
}
export default function HistoryImage({ item, detailed = false }) {
  const language = useLanguage(), t = T[language], image = item.image
  const [failed, setFailed] = useState(false)
  const projection = item.kind === 'projection' || item.image_lost
  return <figure className="history-image">
    {projection || !image || failed ? <div className="history-image-lost"><span aria-hidden="true">{t.lost}</span><p>{projection ? t.imagined : t.unavailable}</p></div>
      : image.animated ? <AnimatedImage image={image} /> : <div className="history-image-frame"><img src={image.url} alt={pick(image, 'alt', language)} loading="lazy" width="960" height="720" onError={() => setFailed(true)} /></div>}
    <figcaption>
      {detailed && item.image_caption && <LocalText item={item} field="image_caption" language={language} />}
      {image && <><span>{image.credit}</span>{detailed && <> · <span>{t.licence}: <a href={image.licence_url} target="_blank" rel="noopener noreferrer">{image.licence}</a></span><br /><a href={image.source_page} target="_blank" rel="noopener noreferrer">{t.source}</a></>}</>}
    </figcaption>
    {detailed && <details><summary>{t.description}</summary><LocalText item={item.description_longue ? item : image} field="description_longue" language={language} /></details>}
  </figure>
}
