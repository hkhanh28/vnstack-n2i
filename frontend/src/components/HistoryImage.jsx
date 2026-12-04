import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../language.js'
import { useT } from '../i18n.js'
import { useReducedMotion } from '../visuals.js'
import { LocalText, pick } from './HistoryShared.jsx'
import StoryIllustration, { StorySticker } from './StoryIllustration.jsx'

function AnimatedImage({ image }) {
  const language = useLanguage(), t = useT(), reduced = useReducedMotion()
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
      {!playing && frame !== 'ok' && <div className="history-image-fallback" role="status"><span aria-hidden="true"><StorySticker index={5} label="" /></span><p>{frame === 'loading' ? t('histImg.frame') : t('histImg.unavailable')}</p></div>}
    </div>
    <button type="button" aria-pressed={playing} onClick={() => setPlaying((p) => !p)}>{playing ? t('histImg.pause') : t('histImg.play')}</button>
  </>
}
export default function HistoryImage({ item, detailed = false }) {
  const language = useLanguage(), t = useT(), image = item.image
  const [failed, setFailed] = useState(null)
  const projection = item.kind === 'projection'
  return <figure className={detailed ? 'history-image history-image-detailed' : 'history-image'}>
    {projection ? <div className="history-image-frame history-projection-art"><StoryIllustration chapter={{ room_id: item.room }} index={item.year % 12} fillFrame label={t('histImg.projectionIllustration', { year: item.year, room: t(`rooms.${item.room}`) })} /></div>
      : !image || failed === image.url ? <div className="history-image-lost"><span aria-hidden="true"><StorySticker index={5} label="" /></span><p>{t('histImg.unavailable')}</p></div>
      : image.animated ? <AnimatedImage key={image.url} image={image} /> : <div className="history-image-frame"><img src={image.url} alt={pick(image, 'alt', language)} loading="lazy" width="960" height="720" onError={() => setFailed(image.url)} /></div>}
    <figcaption>
      {projection ? <span>{t('histImg.drawn')}</span> : image && <><span>{image.credit}</span><Link to={`/credits#${image.id || item.id}`}>{t('histImg.credits')}</Link></>}
    </figcaption>
    {detailed && <details><summary>{t('histImg.description')}</summary>{item.image_caption && <LocalText item={item} field="image_caption" language={language} />}<LocalText item={item.description_longue ? item : image} field="description_longue" language={language} /></details>}
  </figure>
}
