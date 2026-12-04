// StatusLine tests: restored vs fading text and classes depending on the
// reveal store, plus the custom className passthrough.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import StatusLine from '../components/StatusLine.jsx'

const { reveal } = vi.hoisted(() => {
  const ids = []
  return {
    reveal: {
      ids,
      set: (next) => { ids.length = 0; ids.push(...next) },
      subscribe: vi.fn(() => () => {}),
      getSnapshot: () => ids.length,
      getRevealedIds: () => ids,
    },
  }
})
vi.mock('../revealStore.js', () => reveal)

beforeEach(() => reveal.set([]))
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); localStorage.clear() })

describe('StatusLine', () => {
  it('shows Souvenir restitué with the restored class once revealed', () => {
    reveal.set(['x-1'])
    render(<StatusLine id="x-1" />)
    const line = screen.getByText('Souvenir restitué')
    expect(line.className).toContain('status-restored')
    expect(line.className).not.toContain('status-fading')
  })

  it('shows En train de s’effacer with the fading class before the reveal', () => {
    render(<StatusLine id="x-1" />)
    const line = screen.getByText('En train de s’effacer')
    expect(line.className).toContain('status-fading')
  })

  it('appends a custom className', () => {
    reveal.set(['x-1'])
    render(<StatusLine id="x-1" className="on-tile" />)
    expect(screen.getByText('Souvenir restitué').className).toContain('on-tile')
  })
})
