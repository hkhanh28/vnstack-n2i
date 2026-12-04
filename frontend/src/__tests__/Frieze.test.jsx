// Frieze tests: one dot per year 2006-2046, anchors for years with an
// exhibit, "année perdue" spans for the gaps, first exhibit wins per year,
// and dot positions across the span.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import Frieze from '../components/Frieze.jsx'

const EXHIBITS = [
  { id: 'a-2006', name: 'Alpha', year: 2006, room: 'energy' },
  { id: 'b-2012', name: 'Bravo', year: 2012, room: 'space' },
  { id: 'b2-2012', name: 'Second', year: 2012, room: 'health' },
  { id: 'z-2046', name: 'Zulu', year: 2046, room: 'culture' },
]

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, json: async () => ({}) })))
})

afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); localStorage.clear() })

describe('Frieze', () => {
  it('renders an anchor per year with an exhibit, linking to the exhibit', () => {
    render(<Frieze exhibits={EXHIBITS} />)
    const alpha = screen.getByLabelText('Alpha, 2006')
    expect(alpha.tagName).toBe('A')
    expect(alpha.getAttribute('href')).toBe('#/exhibit/a-2006')
    expect(screen.getByLabelText('Bravo, 2012').getAttribute('href')).toBe('#/exhibit/b-2012')
    expect(screen.getByLabelText('Zulu, 2046').getAttribute('href')).toBe('#/exhibit/z-2046')
  })

  it('draws a lost-year span for every year without an exhibit', () => {
    render(<Frieze exhibits={EXHIBITS} />)
    expect(screen.getByLabelText('Année perdue : 2007')).toBeTruthy()
    expect(screen.getByLabelText('Année perdue : 2045')).toBeTruthy()
    expect(screen.getAllByLabelText(/Année perdue : \d+/)).toHaveLength(38) // 41 years, 3 filled
  })

  it('keeps only the first exhibit of a shared year', () => {
    render(<Frieze exhibits={EXHIBITS} />)
    expect(screen.queryAllByLabelText('Second, 2012')).toHaveLength(0)
  })

  it('positions the dots across the 2006-2046 span', () => {
    render(<Frieze exhibits={EXHIBITS} />)
    expect(screen.getByLabelText('Alpha, 2006').style.left).toBe('0%')
    expect(screen.getByLabelText('Bravo, 2012').style.left).toBe('15%')
    expect(screen.getByLabelText('Zulu, 2046').style.left).toBe('100%')
  })

  it('labels the frieze and shows a dot for every year in the span', () => {
    render(<Frieze exhibits={EXHIBITS} />)
    const frieze = screen.getByLabelText('Frise chronologique des expositions, de 2006 à 2046')
    expect(frieze.querySelectorAll('.frieze-year')).toHaveLength(41)
    expect(frieze.querySelectorAll('a.frieze-year')).toHaveLength(3)
  })
})
