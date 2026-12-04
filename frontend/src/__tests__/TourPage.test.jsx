// Tour page tests: loading/error states, chronological sorting, prev/next
// cycling with wrap-around, arrow-key navigation, reveal-store memory status
// and the empty tour message.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import TourPage from '../pages/TourPage.jsx'

const { mockUseFetch, setFetch } = vi.hoisted(() => {
  const state = { status: 'loading', data: null, error: '', retry: null }
  return {
    mockUseFetch: () => ({ status: state.status, data: state.data, error: state.error, retry: state.retry }),
    setFetch: (patch) => Object.assign(state, patch),
  }
})

vi.mock('../hooks.js', () => ({ useFetch: () => mockUseFetch() }))
vi.mock('../visuals.js', () => ({ useExhibitAccent: () => '#fff' }))

const EXHIBITS = [
  { id: 'z-2046', name: 'Zeta', year: 2046, room: 'space', summary: 'La fin.' },
  { id: 'a-2006', name: 'Alpha', year: 2006, room: 'energy', summary: 'Le début.' },
  { id: 'b-2012', name: 'Bravo', year: 2012, room: 'health', summary: 'Le milieu.' },
]

function renderPage() {
  return render(<MemoryRouter><TourPage /></MemoryRouter>)
}

beforeEach(() => {
  setFetch({ status: 'loading', data: null, error: '', retry: vi.fn() })
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, json: async () => ({}) })))
})

afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); localStorage.clear() })

describe('TourPage', () => {
  it('shows the Loading state while the fetch is pending or idle', () => {
    renderPage()
    expect(screen.getByRole('status').textContent).toContain('Chargement')
    cleanup()
    setFetch({ status: 'idle', data: null })
    renderPage()
    expect(screen.getByRole('status').textContent).toContain('Chargement')
  })

  it('renders ErrorState with the message, a back link and a retry button', () => {
    const retry = vi.fn()
    setFetch({ status: 'error', data: null, error: 'panne réseau', retry })
    renderPage()
    expect(screen.getByRole('alert')).toBeTruthy()
    expect(screen.getByText('panne réseau')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Retour à l’accueil' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Réessayer' }))
    expect(retry).toHaveBeenCalledTimes(1)
  })

  it('sorts exhibits by year and renders badge, summary, fiche link and progress', () => {
    setFetch({ status: 'ok', data: EXHIBITS })
    renderPage()
    expect(screen.getByRole('heading', { level: 1, name: 'Alpha' })).toBeTruthy()
    expect(screen.getByText('Année 2006')).toBeTruthy()
    expect(screen.getByText('Le début.')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Voir la fiche' }).getAttribute('href')).toBe('/exhibit/a-2006')
    const progress = screen.getByRole('progressbar')
    expect(progress.textContent).toBe('1 / 3')
    expect(progress.getAttribute('aria-valuemin')).toBe('1')
    expect(progress.getAttribute('aria-valuemax')).toBe('3')
    expect(progress.getAttribute('aria-valuenow')).toBe('1')
    expect(document.querySelector('.tour').style.getPropertyValue('--room-c')).toBe('#fff')
  })

  it('keeps the current step in the URL so Back returns to it', () => {
    setFetch({ status: 'ok', data: EXHIBITS, error: '', retry: vi.fn() })
    render(<MemoryRouter initialEntries={['/tour?n=3']}><TourPage /></MemoryRouter>)
    expect(screen.getByRole('heading', { level: 1, name: 'Zeta' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Exposition suivante' }))
    expect(screen.getByRole('heading', { level: 1, name: 'Alpha' })).toBeTruthy()
  })

  it('cycles through the tour with prev/next, wrapping at both ends', () => {
    setFetch({ status: 'ok', data: EXHIBITS })
    renderPage()
    const next = screen.getByRole('button', { name: 'Exposition suivante' })
    const prev = screen.getByRole('button', { name: 'Exposition précédente' })
    fireEvent.click(next)
    expect(screen.getByRole('heading', { level: 1, name: 'Bravo' })).toBeTruthy()
    expect(screen.getByText('Année 2012')).toBeTruthy()
    expect(screen.getByRole('progressbar').textContent).toBe('2 / 3')
    fireEvent.click(next)
    expect(screen.getByRole('heading', { level: 1, name: 'Zeta' })).toBeTruthy()
    expect(screen.getByRole('progressbar').textContent).toBe('3 / 3')
    fireEvent.click(next)
    expect(screen.getByRole('heading', { level: 1, name: 'Alpha' })).toBeTruthy()
    expect(screen.getByRole('progressbar').textContent).toBe('1 / 3')
    fireEvent.click(prev)
    expect(screen.getByRole('heading', { level: 1, name: 'Zeta' })).toBeTruthy()
    expect(screen.getByRole('progressbar').textContent).toBe('3 / 3')
  })

  it('navigates with the arrow keys on the tour region', () => {
    setFetch({ status: 'ok', data: EXHIBITS })
    renderPage()
    const region = screen.getByRole('region', { name: /Visite guidée chronologique/ })
    fireEvent.keyDown(region, { key: 'ArrowRight' })
    expect(screen.getByRole('heading', { level: 1, name: 'Bravo' })).toBeTruthy()
    fireEvent.keyDown(region, { key: 'ArrowLeft' })
    expect(screen.getByRole('heading', { level: 1, name: 'Alpha' })).toBeTruthy()
  })

  it('breaks year ties by name', () => {
    setFetch({
      status: 'ok',
      data: [
        { id: 'z', name: 'Zulu', year: 2012, room: 'space', summary: 'Z' },
        { id: 'a', name: 'Alpha', year: 2012, room: 'energy', summary: 'A' },
      ],
    })
    renderPage()
    expect(screen.getByRole('heading', { level: 1, name: 'Alpha' })).toBeTruthy()
    expect(screen.getByRole('progressbar').textContent).toBe('1 / 2')
  })

  it('shows Souvenir restitué when the reveal store knows the id, else the fading text', () => {
    setFetch({ status: 'ok', data: EXHIBITS })
    renderPage()
    expect(screen.getByText('En train de s’effacer')).toBeTruthy()
    cleanup()
    localStorage.setItem('vnstack.revealed', JSON.stringify(['a-2006']))
    renderPage()
    expect(screen.getByText('Souvenir restitué')).toBeTruthy()
  })

  it('shows a friendly message when there is nothing to visit', () => {
    setFetch({ status: 'ok', data: [] })
    renderPage()
    expect(screen.getByText('Aucune exposition à visiter pour le moment.')).toBeTruthy()
  })
})
