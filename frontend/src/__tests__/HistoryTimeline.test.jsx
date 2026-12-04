// HistoryTimeline tests: fetches milestones.json, keeps only FEATURED ids
// that have an image url, renders the seam card, switches language, scrolls
// with the nav buttons and falls back to null on failure.
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import HistoryTimeline from '../components/HistoryTimeline.jsx'
import * as language from '../language.js'

const FEATURED = [
  ['reprogramming-2006', 2006, 'Quatre facteurs', 'Four factors'],
  ['kepler-2009', 2009, 'Kepler regarde', 'Kepler looks'],
  ['crispr-2012', 2012, 'Ciseaux génétiques', 'Genetic scissors'],
  ['philae-2014', 2014, 'Philae se pose', 'Philae lands'],
  ['alphago-2016', 2016, 'AlphaGo gagne', 'AlphaGo wins'],
  ['data-rights-2018', 2018, 'Droits numériques', 'Digital rights'],
  ['alphafold-2020', 2020, 'AlphaFold plie', 'AlphaFold folds'],
  ['ingenuity-2021', 2021, 'Ingenuity vole', 'Ingenuity flies'],
].map(([id, year, title, title_en]) => ({
  id,
  year,
  title,
  title_en,
  summary: `Résumé ${id}`,
  summary_en: `Summary ${id}`,
  image: { url: `https://example.org/${id}.jpg`, alt: `Alt ${id}`, alt_en: `Alt ${id} en`, credit: 'Museum', licence: 'CC BY' },
}))

const MILESTONES = [
  ...FEATURED,
  { id: 'ghost', year: 2007, title: 'Sans image', image: null },
  { id: 'empty-url', year: 2008, title: 'Sans url', image: { url: '', alt: 'x', credit: 'x', licence: 'x' } },
]

function milestoneFetch({ ok = true, reject = false } = {}) {
  return vi.fn(async () => {
    if (reject) throw new Error('offline')
    return { ok, json: async () => MILESTONES }
  })
}

beforeEach(() => {
  vi.stubGlobal('fetch', milestoneFetch())
  Element.prototype.scrollBy = vi.fn()
})

afterEach(async () => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  localStorage.clear()
  act(() => language.setLanguage('fr'))
})

async function show() {
  const view = render(<MemoryRouter><HistoryTimeline /></MemoryRouter>)
  await screen.findByRole('heading', { name: /Vingt ans/ })
  return view
}

describe('HistoryTimeline', () => {
  it('renders the heading, the featured cards and the seam card', async () => {
    await show()
    expect(screen.getByRole('heading', { name: 'Vingt ans que nous pouvons encore prouver.' })).toBeTruthy()
    expect(screen.getByText('Ce qui a vraiment eu lieu · 2006—2025')).toBeTruthy()
    for (const m of FEATURED) {
      expect(screen.getByRole('heading', { name: m.title })).toBeTruthy()
    }
    expect(screen.getAllByRole('listitem')).toHaveLength(9) // 8 cards + seam
    expect(screen.getAllByRole('img')).toHaveLength(8)
    for (const img of screen.getAllByRole('img')) expect(img.getAttribute('loading')).toBe('lazy')
    expect(screen.getByLabelText('Le musée continue en 2046')).toBeTruthy()
    expect(screen.getByText('2026 → 2046')).toBeTruthy()
    expect(screen.getByText('Et ce qui vient après ?')).toBeTruthy()
    expect(screen.getByText('Entrer dans les salles qui s’effacent').getAttribute('href')).toBe('#souvenirs')
    expect(screen.queryByText('Sans image')).toBeNull()
    expect(screen.queryByText('Sans url')).toBeNull()
  })

  it('scrolls to the rooms instead of changing the route', async () => {
    await show()
    const target = document.createElement('section')
    target.id = 'souvenirs'
    target.scrollIntoView = vi.fn()
    document.body.appendChild(target)
    const before = window.location.hash
    const click = new MouseEvent('click', { bubbles: true, cancelable: true })
    screen.getByText('Entrer dans les salles qui s’effacent').dispatchEvent(click)
    expect(click.defaultPrevented).toBe(true)
    expect(target.scrollIntoView).toHaveBeenCalledTimes(1)
    expect(window.location.hash).toBe(before)
    target.remove()
  })

  it('switches to English copy', async () => {
    await show()
    act(() => language.setLanguage('en'))
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Twenty years we can still prove.' })).toBeTruthy())
    expect(screen.getByText('What really happened · 2006—2025')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Previous' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Next' })).toBeTruthy()
    expect(screen.getByLabelText('The museum continues in 2046')).toBeTruthy()
    expect(screen.getByText('And what comes after?')).toBeTruthy()
    expect(screen.getByText('Enter the fading rooms')).toBeTruthy()
    expect(document.querySelectorAll('img')[0].getAttribute('alt')).toBe('Alt reprogramming-2006 en')
  })

  it('scrolls the track with the nav buttons', async () => {
    await show()
    const track = screen.getByRole('list', { name: 'Frise des jalons réels' })
    Object.defineProperty(track, 'clientWidth', { value: 500, configurable: true })
    fireEvent.click(screen.getByRole('button', { name: 'Suivants' }))
    expect(Element.prototype.scrollBy).toHaveBeenCalledWith({ left: 400, behavior: 'smooth' })
    fireEvent.click(screen.getByRole('button', { name: 'Précédents' }))
    expect(Element.prototype.scrollBy).toHaveBeenCalledWith({ left: -400, behavior: 'smooth' })
  })

  it('renders nothing when the fetch rejects', async () => {
    vi.stubGlobal('fetch', milestoneFetch({ reject: true }))
    const { container } = render(<MemoryRouter><HistoryTimeline /></MemoryRouter>)
    await waitFor(() => expect(container.querySelector('.history-section')).toBeNull())
  })

  it('scrolls without animation when reduced motion is requested', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }))
    await show()
    fireEvent.click(screen.getByRole('button', { name: 'Suivants' }))
    expect(Element.prototype.scrollBy).toHaveBeenCalledWith({ left: 0, behavior: 'auto' })
  })

  it('renders nothing when the response is not ok', async () => {
    vi.stubGlobal('fetch', milestoneFetch({ ok: false }))
    const { container } = render(<MemoryRouter><HistoryTimeline /></MemoryRouter>)
    await waitFor(() => expect(container.querySelector('.history-section')).toBeNull())
  })
})
