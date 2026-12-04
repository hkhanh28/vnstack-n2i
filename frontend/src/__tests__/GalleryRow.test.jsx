// GalleryRow tests: prev/next scroll steps, reduced-motion behaviour, wheel
// and keyboard navigation, mouse-drag scrolling and the corridor class.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import GalleryRow from '../components/GalleryRow.jsx'

const { reduced } = vi.hoisted(() => ({ reduced: { value: false } }))

vi.mock('../visuals.js', () => ({
  useReducedMotion: () => reduced.value,
  useExhibitAccent: () => '#fff',
  idHash: () => 5,
  useScrollPosition: () => {},
}))

vi.mock('../components/ExhibitTile.jsx', () => ({
  default: ({ exhibit, onAccent, roomName }) => (
    <article data-testid={`tile-${exhibit.id}`} data-onaccent={typeof onAccent} data-room={roomName || ''}>
      {exhibit.name}
    </article>
  ),
}))

const EXHIBITS = [
  { id: 'a', name: 'Alpha', year: 2010, room: 'energy' },
  { id: 'b', name: 'Bravo', year: 2012, room: 'space' },
]
const ROOMS = [
  { id: 'energy', name: 'Énergie' },
  { id: 'space', name: 'Espace' },
]

function renderRow(props = {}) {
  const onAccent = vi.fn()
  const view = render(<GalleryRow exhibits={EXHIBITS} rooms={ROOMS} corridor onAccent={onAccent} {...props} />)
  return { onAccent, ...view }
}

function firePointer(el, type, init = {}) {
  const ev = new Event(type, { bubbles: true, cancelable: true })
  Object.assign(ev, init)
  fireEvent(el, ev)
}

function wheelOn(row, init) {
  const ev = new Event('wheel', { bubbles: true, cancelable: true })
  Object.assign(ev, init)
  fireEvent(row, ev)
  return ev
}

beforeEach(() => {
  reduced.value = false
  Element.prototype.scrollBy = vi.fn()
  Element.prototype.setPointerCapture = vi.fn()
})

afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); localStorage.clear() })

describe('GalleryRow', () => {
  it('renders the tools, tiles with room names and the corridor class', () => {
    renderRow()
    expect(screen.getByText('Faire défiler les souvenirs')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Objets précédents' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Objets suivants' })).toBeTruthy()
    expect(document.querySelector('.gallery-block.room-corridor')).toBeTruthy()
    expect(screen.getByTestId('tile-a').dataset.room).toBe('Énergie')
    expect(screen.getByTestId('tile-b').dataset.room).toBe('Espace')
  })

  it('passes onAccent to every tile', () => {
    renderRow()
    expect(screen.getByTestId('tile-a').dataset.onaccent).toBe('function')
    expect(screen.getByTestId('tile-b').dataset.onaccent).toBe('function')
  })

  it('scrolls the row when the prev/next buttons are clicked', () => {
    renderRow()
    fireEvent.click(screen.getByRole('button', { name: 'Objets précédents' }))
    expect(Element.prototype.scrollBy).toHaveBeenCalledWith({ left: -360, behavior: 'smooth' })
    fireEvent.click(screen.getByRole('button', { name: 'Objets suivants' }))
    expect(Element.prototype.scrollBy).toHaveBeenCalledWith({ left: 360, behavior: 'smooth' })
  })

  it('uses instant scrolling when reduced motion is on', () => {
    reduced.value = true
    renderRow()
    fireEvent.click(screen.getByRole('button', { name: 'Objets suivants' }))
    expect(Element.prototype.scrollBy).toHaveBeenCalledWith({ left: 360, behavior: 'instant' })
  })

  it('navigates with the arrow keys on the row', () => {
    renderRow()
    const row = screen.getByRole('region', { name: /Galerie d’objets/ })
    fireEvent.keyDown(row, { key: 'ArrowRight' })
    expect(Element.prototype.scrollBy).toHaveBeenCalledWith({ left: 360, behavior: 'smooth' })
    fireEvent.keyDown(row, { key: 'ArrowLeft' })
    expect(Element.prototype.scrollBy).toHaveBeenCalledWith({ left: -360, behavior: 'smooth' })
  })

  it('scrolls on wheel when the row overflows, for every delta mode', () => {
    renderRow()
    const row = screen.getByRole('region', { name: /Galerie d’objets/ })
    Object.defineProperty(row, 'scrollWidth', { value: 1200, configurable: true })
    Object.defineProperty(row, 'clientWidth', { value: 400, configurable: true })
    for (const deltaMode of [0, 1, 2]) {
      row.scrollLeft = 0
      const ev = wheelOn(row, { deltaY: 50, deltaX: 0, deltaMode, ctrlKey: false })
      expect(ev.defaultPrevented).toBe(true)
    }
    expect(row.scrollLeft).toBe(20000)
  })

  it('ignores ctrl-wheel, sideways wheel and wheel at the end of the row', () => {
    renderRow()
    const row = screen.getByRole('region', { name: /Galerie d’objets/ })
    Object.defineProperty(row, 'scrollWidth', { value: 1200, configurable: true })
    Object.defineProperty(row, 'clientWidth', { value: 400, configurable: true })
    expect(wheelOn(row, { deltaY: 50, deltaX: 0, deltaMode: 0, ctrlKey: true }).defaultPrevented).toBe(false)
    expect(wheelOn(row, { deltaY: 10, deltaX: 100, deltaMode: 0, ctrlKey: false }).defaultPrevented).toBe(false)
    row.scrollLeft = 900
    expect(wheelOn(row, { deltaY: 50, deltaX: 0, deltaMode: 0, ctrlKey: false }).defaultPrevented).toBe(false)
  })

  it('ignores wheel when reduced motion is on', () => {
    reduced.value = true
    renderRow()
    const row = screen.getByRole('region', { name: /Galerie d’objets/ })
    const ev = wheelOn(row, { deltaY: 50, deltaX: 0, deltaMode: 0, ctrlKey: false })
    expect(ev.defaultPrevented).toBe(false)
  })

  it('drag-scrolls with the mouse and cancels the following click', () => {
    renderRow()
    const row = screen.getByRole('region', { name: /Galerie d’objets/ })
    firePointer(row, 'pointerdown', { pointerType: 'mouse', clientX: 300, buttons: 1 })
    firePointer(row, 'pointermove', { clientX: 300 }) // no buttons: ignored
    expect(row.scrollLeft).toBe(0)
    firePointer(row, 'pointermove', { clientX: 100, buttons: 1 })
    expect(row.scrollLeft).toBe(200)
    firePointer(row, 'pointerup', {})
    const click = new MouseEvent('click', { bubbles: true, cancelable: true })
    fireEvent(screen.getByTestId('tile-a'), click)
    expect(click.defaultPrevented).toBe(true)
  })

  it('ignores non-mouse pointers', () => {
    renderRow()
    const row = screen.getByRole('region', { name: /Galerie d’objets/ })
    firePointer(row, 'pointerdown', { pointerType: 'touch', clientX: 300 })
    firePointer(row, 'pointermove', { clientX: 100, buttons: 1 })
    expect(row.scrollLeft).toBe(0)
  })
})
