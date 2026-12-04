// Prologue tests: three scenes, an h1 for the first and h2 for the rest,
// the enter button only in the last scene, and onDone on enter and skip.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import Prologue from '../components/Prologue.jsx'

vi.mock('../visuals.js', () => ({ useScrollPosition: () => {} }))

afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); localStorage.clear() })

describe('Prologue', () => {
  it('renders the three scenes with an h1 first and h2 after', () => {
    render(<Prologue onDone={vi.fn()} />)
    expect(screen.getAllByRole('heading')).toHaveLength(3)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Tout semble s’effacer.')
    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(2)
    expect(screen.getByText(/2046\. Dans ce musée/)).toBeTruthy()
    expect(screen.getByText(/Devenez Gardien de mémoire/)).toBeTruthy()
  })

  it('offers Entrer dans le musée only in the last scene', () => {
    render(<Prologue onDone={vi.fn()} />)
    expect(screen.getAllByRole('button', { name: 'Entrer dans le musée' })).toHaveLength(1)
  })

  it('calls onDone from the final enter button', () => {
    const onDone = vi.fn()
    render(<Prologue onDone={onDone} />)
    fireEvent.click(screen.getByRole('button', { name: 'Entrer dans le musée' }))
    expect(onDone).toHaveBeenCalledTimes(1)
  })

  it('calls onDone from the skip button', () => {
    const onDone = vi.fn()
    render(<Prologue onDone={onDone} />)
    fireEvent.click(screen.getByRole('button', { name: 'Passer l’introduction' }))
    expect(onDone).toHaveBeenCalledTimes(1)
  })
})
