// The gallery row: all exhibits as a horizontal scroll-snap strip.
// Driven by the wheel, by drag and by arrow keys. Each tile keeps the fog
// peephole; hovering/focusing a tile tints the section background toward
// the exhibit's own colour.
import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import ExhibitVisual from './ExhibitVisual.jsx'
import StatusLine from './StatusLine.jsx'
import { peephole } from '../fog.js'
import * as revealStore from '../revealStore.js'

export default function GalleryRow({ exhibits }) {
  const rowRef = useRef(null)
  const dragRef = useRef({ down: false, x: 0, moved: 0 })

  useEffect(() => {
    const row = rowRef.current
    if (!row) return
    const onWheel = (e) => {
      if (row.scrollWidth > row.clientWidth && Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        e.preventDefault()
        row.scrollLeft += e.deltaY
      }
    }
    row.addEventListener('wheel', onWheel, { passive: false })
    return () => row.removeEventListener('wheel', onWheel)
  }, [])

  function onPointerDown(e) {
    dragRef.current = { down: true, x: e.clientX, moved: 0 }
  }
  function onPointerMove(e) {
    const d = dragRef.current
    if (!d.down) return
    const dx = e.clientX - d.x
    d.moved += Math.abs(dx)
    if (d.moved > 4 && rowRef.current) rowRef.current.scrollLeft -= dx
    d.x = e.clientX
  }
  function onPointerUp() {
    dragRef.current.down = false
  }
  // after a drag, suppress the click so we never navigate or reveal by accident
  function onClickCapture(e) {
    if (dragRef.current.moved > 8) {
      e.preventDefault()
      e.stopPropagation()
      dragRef.current.moved = 0
    }
  }
  function onKeyDown(e) {
    const row = rowRef.current
    if (!row) return
    if (e.key === 'ArrowRight') {
      e.preventDefault()
      row.scrollBy({ left: row.clientWidth * 0.8, behavior: 'smooth' })
    }
    if (e.key === 'ArrowLeft') {
      e.preventDefault()
      row.scrollBy({ left: -row.clientWidth * 0.8, behavior: 'smooth' })
    }
  }
  function tintSection(e) {
    const tile = e.currentTarget
    const color = getComputedStyle(tile).getPropertyValue('--ex-c').trim()
    if (color) tile.closest('.gallery-block')?.style.setProperty('--gallery-c', color)
  }

  return (
    <div
      className="gallery"
      ref={rowRef}
      tabIndex={0}
      aria-label="Galerie : les trente-six expositions du musée. Faites défiler horizontalement, avec les flèches du clavier ou la molette."
      onKeyDown={onKeyDown}
      onClickCapture={onClickCapture}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerLeave={onPointerUp}
    >
      {exhibits.map((ex) => {
        const peep = peephole(ex.id)
        return (
          <div
            key={ex.id}
            className="gallery-tile fog-card"
            style={{ '--peep-a': peep.aperture, '--peep-b': peep.open }}
            onMouseEnter={tintSection}
            onFocus={tintSection}
          >
            <input
              type="checkbox"
              id={`g-fog-${ex.id}`}
              className="fog-toggle"
              aria-label={`Découvrir : ${ex.name}`}
              onChange={(e) => {
                if (e.target.checked) revealStore.revealExhibit(ex.id)
              }}
            />
            <Link to={`/exhibit/${ex.id}`} className="gallery-link">
              <div className="fog-frame gallery-frame">
                <ExhibitVisual exhibit={ex} room={ex.room} className="vis-gallery" />
                <span className="fog-hint">Cliquez pour découvrir</span>
              </div>
              <span className="wall-label">
                <span className="wall-label-name">{ex.name}</span>
                <span className="wall-label-year">{ex.year}</span>
              </span>
              <StatusLine id={ex.id} className="gallery-status" />
            </Link>
            <label htmlFor={`g-fog-${ex.id}`} className="fog-veil" aria-hidden="true">
              <span className="fog-grain" />
            </label>
          </div>
        )
      })}
    </div>
  )
}
