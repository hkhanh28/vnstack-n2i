// Room page tests: loading/error states, unknown room id, and the populated
// vs empty gallery branches.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import RoomPage from '../pages/RoomPage.jsx'

const { mockUseFetch, setRooms, setExhibits } = vi.hoisted(() => {
  const rooms = { status: 'loading', data: null, error: '', retry: null }
  const exhibits = { status: 'loading', data: null, error: '', retry: null }
  return {
    mockUseFetch: (url) => (url === '/rooms' ? rooms : exhibits),
    setRooms: (patch) => Object.assign(rooms, patch),
    setExhibits: (patch) => Object.assign(exhibits, patch),
  }
})

vi.mock('../hooks.js', () => ({ useFetch: (url) => mockUseFetch(url) }))
vi.mock('../visuals.js', () => ({ useReducedMotion: () => false, useExhibitAccent: () => '#fff', idHash: () => 7, useScrollPosition: () => {} }))
vi.mock('../components/ExhibitTile.jsx', () => ({ default: ({ exhibit }) => <article data-testid={`tile-${exhibit.id}`}>{exhibit.name}</article> }))

const ROOMS = [{ id: 'energy', name: 'Énergie', description: 'La salle des courants.' }]
const EXHIBITS = [
  { id: 'solar-skin', name: 'Solar Skin', room: 'energy', year: 2031 },
  { id: 'wind-loom', name: 'Wind Loom', room: 'energy', year: 2033 },
]

function renderPage(id = 'energy') {
  return render(
    <MemoryRouter initialEntries={[`/room/${id}`]}>
      <Routes><Route path="/room/:id" element={<RoomPage />} /></Routes>
    </MemoryRouter>
  )
}

beforeEach(() => {
  setRooms({ status: 'loading', data: null, error: '', retry: vi.fn() })
  setExhibits({ status: 'loading', data: null, error: '', retry: vi.fn() })
})

afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); localStorage.clear() })

describe('RoomPage', () => {
  it('shows Loading while either fetch is pending', () => {
    renderPage()
    expect(screen.getByRole('status').textContent).toContain('Chargement')
  })

  it('shows ErrorState for either endpoint and retries both', () => {
    const roomsRetry = vi.fn()
    const exhibitsRetry = vi.fn()
    setRooms({ status: 'error', data: null, error: 'salles cassées', retry: roomsRetry })
    setExhibits({ status: 'ok', data: [], retry: exhibitsRetry })
    renderPage()
    expect(screen.getByRole('alert')).toBeTruthy()
    expect(screen.getByText('salles cassées')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Réessayer' }))
    expect(roomsRetry).toHaveBeenCalledTimes(1)
    expect(exhibitsRetry).toHaveBeenCalledTimes(1)
    cleanup()
    setRooms({ status: 'ok', data: ROOMS, retry: vi.fn() })
    setExhibits({ status: 'error', data: null, error: 'objets cassés', retry: exhibitsRetry })
    renderPage()
    expect(screen.getByText('objets cassés')).toBeTruthy()
  })

  it('says the room got lost when the id matches nothing', () => {
    setRooms({ status: 'ok', data: ROOMS })
    setExhibits({ status: 'ok', data: [] })
    renderPage('space')
    expect(screen.getByText('Cette salle s’est égarée.')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Retrouver les salles' }).getAttribute('href')).toBe('/salles')
  })

  it('renders the room hero, description and the corridor gallery when exhibits exist', () => {
    setRooms({ status: 'ok', data: ROOMS })
    setExhibits({ status: 'ok', data: EXHIBITS })
    renderPage()
    expect(screen.getByRole('heading', { level: 1, name: 'Énergie' })).toBeTruthy()
    expect(screen.getByText('La salle des courants.')).toBeTruthy()
    expect(screen.getByText('2 souvenirs à restituer')).toBeTruthy()
    expect(screen.getByRole('region', { name: /Galerie d’objets/ })).toBeTruthy()
    expect(document.querySelector('.room-corridor')).toBeTruthy()
    expect(screen.getByText('Solar Skin')).toBeTruthy()
    expect(screen.getByText('Wind Loom')).toBeTruthy()
  })

  it('tells visitors the objects are waiting to return when the room is empty', () => {
    setRooms({ status: 'ok', data: ROOMS })
    setExhibits({ status: 'ok', data: [] })
    renderPage()
    expect(screen.getByText(/Les objets de cette salle attendent leur retour/)).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Retrouver les autres souvenirs' })).toBeTruthy()
  })
})
