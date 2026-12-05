// Roue du Temps page tests: renders, the spin hits the API with the stored
// session id, the degraded-mode badge shows, and a 429 yields the friendly
// in-character message. Reduced motion is forced so no timers are involved.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import RouePage, { wedgePath } from '../pages/RouePage.jsx'
import { ROOM_ORDER } from '../museum.js'

function renderPage() {
  return render(
    <MemoryRouter>
      <RouePage />
    </MemoryRouter>
  )
}

const rooms = [
  { id: 'energy', name: 'Énergie' },
  { id: 'health', name: 'Santé' },
  { id: 'space', name: 'Espace' },
  { id: 'society', name: 'Société' },
  { id: 'nature', name: 'Nature' },
  { id: 'culture', name: 'Culture' },
]
const exhibits = [
  { id: 'solar-skin', name: 'Solar Skin', room: 'energy', year: 2031, summary: 'Un rideau solaire.' },
  { id: 'miroir-pliant', name: 'Le miroir en accordéon', room: 'space', year: 2039, summary: 'Un miroir pliant.' },
]

const { mockUseFetch } = vi.hoisted(() => ({
  mockUseFetch: (url) => {
    if (url === '/rooms') return { status: 'ok', data: rooms }
    if (url === '/exhibits') return { status: 'ok', data: exhibits }
    return { status: 'error', error: `unexpected ${url}` }
  },
}))

vi.mock('../hooks.js', () => ({
  useFetch: (url) => mockUseFetch(url),
}))

const SPIN_RESPONSE = {
  year: 2031,
  exhibit_id: 'solar-skin',
  tokens_won: 3,
  tokens_total: 5,
  streak: 1,
  jackpot: false,
  mise: 1,
  mise_budget: 19,
  ai_comment: 'Le rideau qui coud la lumière du jour en électricité.',
  ai_comment_degraded: true,
}

function mockFetchFor(spinResponse) {
  return vi.fn(async (input) => {
    if (String(input).includes('/wheel/spin')) return spinResponse
    return { ok: true, status: 200, json: async () => ({}) }
  })
}

function forceReducedMotion() {
  vi.stubGlobal('matchMedia', () => ({
    matches: true,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
  }))
}

beforeEach(() => {
  localStorage.removeItem('vnstack.wheel.session')
  forceReducedMotion()
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('RouePage', () => {
  it('renders the wheel, the buttons and the casino HUD', () => {
    vi.stubGlobal('fetch', mockFetchFor({ ok: true, status: 200, json: async () => ({}) }))
    renderPage()
    expect(screen.getByRole('img', { name: /Roue du Temps/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Tourner la roue' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'All in' })).toBeTruthy()
    expect(screen.getByText('Jetons')).toBeTruthy()
    expect(screen.getByText('Mise')).toBeTruthy()
    expect(screen.getByText('Série')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Une nouvelle rencontre avec le musée' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Six salles à explorer' })).toBeTruthy()
    expect(screen.getByRole('img', { name: /Dessin original d’Eddie/ })).toBeTruthy()
  })

  it('sends the spin to /wheel/spin with the stored session id', async () => {
    const fetchMock = mockFetchFor({ ok: true, status: 200, json: async () => SPIN_RESPONSE })
    vi.stubGlobal('fetch', fetchMock)

    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'Tourner la roue' }))

    // the result card appears with the exhibit, year, tokens and HUD
    expect(await screen.findByText('Solar Skin')).toBeTruthy()
    expect(screen.getByText('Année 2031')).toBeTruthy()
    expect(screen.getByText(/\+3 jetons/)).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Voir la fiche de l’objet' }).getAttribute('href')).toBe('/exhibit/solar-skin')

    // the request carried the session id stored in localStorage
    const sessionId = localStorage.getItem('vnstack.wheel.session')
    expect(sessionId).toBeTruthy()
    const spinCall = fetchMock.mock.calls.find(([url]) => String(url).includes('/wheel/spin'))
    expect(String(spinCall[0])).toContain(`session_id=${sessionId}`)
  })

  it('uses the singular for a single token', async () => {
    vi.stubGlobal('fetch', mockFetchFor({ ok: true, status: 200, json: async () => ({ ...SPIN_RESPONSE, tokens_won: 1 }) }))
    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'Tourner la roue' }))
    expect(await screen.findByText(/\+1 jeton\b/)).toBeTruthy()
    expect(screen.queryByText(/\+1 jetons/)).toBeNull()
  })

  it('stops the wheel on the room of the drawn exhibit', async () => {
    const response = { ...SPIN_RESPONSE, year: 2039, exhibit_id: 'miroir-pliant' }
    vi.stubGlobal('fetch', mockFetchFor({ ok: true, status: 200, json: async () => response }))
    const { container } = renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'Tourner la roue' }))
    expect(await screen.findByText('Le miroir en accordéon')).toBeTruthy()
    // 12 wedges of 30°; the first copy of each room sits at ROOM_ORDER index.
    const segment = ROOM_ORDER.indexOf('space')
    const expected = 4 * 360 + (360 - (segment * 30 + 15)) % 360
    const disc = container.querySelector('.wheel-disc')
    expect(disc.style.transform).toBe(`rotate(${expected}deg)`)
  })

  it('shows the degraded-mode badge on the commentary', async () => {
    vi.stubGlobal('fetch', mockFetchFor({ ok: true, status: 200, json: async () => SPIN_RESPONSE }))
    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'Tourner la roue' }))
    expect(await screen.findByText('Le Conservateur commente')).toBeTruthy()
    expect(screen.getByText('Mode dégradé : réponse de secours')).toBeTruthy()
    expect(screen.getByText(SPIN_RESPONSE.ai_comment)).toBeTruthy()
  })

  it('turns a 429 into the friendly in-character limit message', async () => {
    vi.stubGlobal('fetch', mockFetchFor({
      ok: false,
      status: 429,
      json: async () => ({ error: 'spin limit reached' }),
    }))
    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'Tourner la roue' }))
    expect(await screen.findByText(/limite horaire est atteinte/)).toBeTruthy()
    expect(screen.getByText(/Revenez dans une heure/)).toBeTruthy()
    // the button is usable again
    expect(screen.getByRole('button', { name: 'Tourner la roue' }).disabled).toBe(false)
  })

  it('falls back to ErrorState with a retry button on other errors', async () => {
    vi.stubGlobal('fetch', mockFetchFor({
      ok: false,
      status: 500,
      json: async () => ({ error: 'panne' }),
    }))
    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'Tourner la roue' }))
    expect(await screen.findByRole('alert')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Réessayer' })).toBeTruthy()
  })
})

// Geometry: every wedge must start at the disc centre (150,150) and stay inside
// the 0..300 viewBox. Drawn from the origin instead, three quarters of the
// wheel fall outside the SVG and the page shows a quarter disc.
describe('wheel geometry', () => {
  it('draws each wedge from the disc centre, inside the viewBox', () => {
    const SEGMENTS = 12
    const RADIUS = 140
    const CENTER = 150
    const paths = Array.from({ length: SEGMENTS }, (_, i) =>
      wedgePath(i * (360 / SEGMENTS), (i + 1) * (360 / SEGMENTS), RADIUS, CENTER, CENTER)
    )
    expect(paths).toHaveLength(SEGMENTS)
    for (const d of paths) {
      expect(d.startsWith(`M ${CENTER} ${CENTER} L `)).toBe(true)
      const numbers = d.match(/-?\d+(?:\.\d+)?/g).map(Number)
      for (const n of numbers) {
        expect(n).toBeGreaterThanOrEqual(0)
        expect(n).toBeLessThanOrEqual(300)
      }
    }
  })

  it('places the first wedge at the top of the disc', () => {
    const d = wedgePath(0, 30, 140, 150, 150)
    expect(d).toContain('L 150.00 10.00')
  })

  it('keeps the origin-centred default usable on its own', () => {
    expect(wedgePath(0, 30, 140)).toContain('M 0 0 L 0.00 -140.00')
  })
})
