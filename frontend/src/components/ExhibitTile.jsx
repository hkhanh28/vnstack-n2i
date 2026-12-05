import { useState, useSyncExternalStore } from 'react'
import { Link } from 'react-router-dom'
import ExhibitVisual from './ExhibitVisual.jsx'
import { useLanguage } from '../language.js'
import { useT } from '../i18n.js'
import { idHash, useExhibitAccent } from '../visuals.js'
import * as revealStore from '../revealStore.js'
export default function ExhibitTile({ exhibit, roomName, onAccent }) {
  const accent = useExhibitAccent(exhibit), language = useLanguage(), t = useT()
  useSyncExternalStore(revealStore.subscribe, revealStore.getSnapshot)
  const [opened, setOpened] = useState(false)
  const revealed = opened || revealStore.getRevealedIds().includes(exhibit.id), hash = idHash(exhibit.id)
  return <article className={`memory-tile${revealed ? ' is-revealed' : ''}`}
    style={{ '--exhibit-c': accent, '--hole-x': `${35 + hash % 30}%`, '--hole-y': `${35 + (hash >> 3) % 25}%` }}
    onPointerEnter={() => onAccent?.(accent)} onFocus={() => onAccent?.(accent)}>
    <div className="tile-image">
      <Link to={`/exhibit/${exhibit.id}`} aria-label={t('tile.see', { name: exhibit.name })}>
        <ExhibitVisual exhibit={exhibit} room={exhibit.room} className="tile-visual" />
      </Link>
      <div className="peephole-veil" aria-hidden="true" />
      <button className="reveal-memory" type="button" aria-pressed={revealed} onClick={() => {
          setOpened(true); revealStore.revealExhibit(exhibit.id)
        }}>{revealed ? t('status.restored') : t('tile.reveal')}<span className="sr-only" lang={language}> · {exhibit.name}</span></button>
    </div>
    <div className="wall-label">
      <div className="label-top"><span>{roomName || exhibit.room}</span><time>{exhibit.year}</time></div>
      <h3 lang={language}><Link to={`/exhibit/${exhibit.id}`}>{exhibit.name}</Link></h3>
      <p className="memory-status">{revealed ? t('status.restored') : t('status.fading')}</p>
    </div>
  </article>
}
