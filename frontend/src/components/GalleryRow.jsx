import { useEffect, useRef } from 'react'
import ExhibitTile from './ExhibitTile.jsx'
import { useReducedMotion } from '../visuals.js'
import { useT } from '../i18n.js'
export default function GalleryRow({ exhibits, rooms = [], corridor = false, onAccent }) {
  const row = useRef(null), drag = useRef(null), reduced = useReducedMotion(), t = useT()
  function step(direction) {
    const el = row.current
    el.scrollBy({ left: direction * ((el.querySelector('article')?.getBoundingClientRect().width || 332) + 28), behavior: reduced ? 'instant' : 'smooth' })
  }
  useEffect(() => {
    const el = row.current
    function wheel(event) {
      if (reduced || event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return
      const delta = event.deltaY * (event.deltaMode === 1 ? 20 : event.deltaMode === 2 ? el.clientWidth : 1)
      if ((delta > 0 && el.scrollLeft < el.scrollWidth - el.clientWidth - 2) || (delta < 0 && el.scrollLeft > 2)) {
        event.preventDefault(); el.scrollLeft += delta
      }
    }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => el.removeEventListener('wheel', wheel)
  }, [reduced])
  return <div className={`gallery-block${corridor ? ' room-corridor' : ''}`}>
    <div className="gallery-tools"><span>{t('gallery.scroll')}</span><div>
      <button type="button" onClick={() => step(-1)} aria-label={t('gallery.prevAria')}>{t('gallery.prev')}</button>
      <button type="button" onClick={() => step(1)} aria-label={t('gallery.nextAria')}>{t('gallery.next')}</button>
    </div></div>
    <div className="gallery-row" ref={row} tabIndex={0} role="region" aria-label={t('gallery.aria')}
      onKeyDown={(e) => { if (['ArrowRight', 'ArrowLeft'].includes(e.key)) { e.preventDefault(); step(e.key === 'ArrowRight' ? 1 : -1) } }}
      onScroll={(e) => e.currentTarget.style.setProperty('--depth', `${-e.currentTarget.scrollLeft * .12}px`)}
      onPointerDown={(e) => { if (e.pointerType === 'mouse' && !e.target.closest('button')) drag.current = { x: e.clientX, left: row.current.scrollLeft, moved: false } }}
      onPointerMove={(e) => {
        if (!drag.current || !e.buttons) return
        const distance = e.clientX - drag.current.x
        if (Math.abs(distance) > 6) { drag.current.moved = true; row.current.scrollLeft = drag.current.left - distance; row.current.setPointerCapture(e.pointerId) }
      }}
      onPointerUp={() => { if (drag.current && !drag.current.moved) drag.current = null }}
      onPointerCancel={() => { drag.current = null }}
      onClickCapture={(e) => { if (drag.current?.moved) { e.preventDefault(); e.stopPropagation(); drag.current = null } }}>
      {exhibits.map((exhibit) => <ExhibitTile key={exhibit.id} exhibit={exhibit} onAccent={onAccent}
        roomName={rooms.find((room) => room.id === exhibit.room)?.name} />)}
    </div>
  </div>
}
