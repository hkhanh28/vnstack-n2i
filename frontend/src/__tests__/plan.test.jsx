import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import PlanPage from '../pages/PlanPage.jsx'
const rooms = ['energy','health','space','society','nature','culture'].map((id) => ({ id, name: id, description: `La salle ${id}` }))
vi.mock('../hooks.js', () => ({ useFetch: () => ({ status: 'ok', data: rooms }) }))
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); localStorage.clear(); sessionStorage.clear() })
function renderPlan() { return render(<MemoryRouter><PlanPage /></MemoryRouter>) }
function reducedMotion() {
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }))
}
it('allows touch-only room choice, keyboard movement, and restores footprints this session', async () => {
  reducedMotion()
  const view = renderPlan()
  fireEvent.click(screen.getByRole('button', { name: /space À découvrir/ }))
  await waitFor(() => expect(screen.getByRole('link', { name: 'Visiter cette salle' }).getAttribute('href')).toBe('/room/space'))
  fireEvent.keyDown(screen.getByRole('group', { name: /^Plan,/ }), { key: 'ArrowDown' })
  await waitFor(() => expect(screen.getByRole('link', { name: 'Visiter cette salle' }).getAttribute('href')).toBe('/room/culture'))
  expect(JSON.parse(localStorage.getItem('vnstack.planVisits')).ids).toContain('culture')
  view.unmount(); renderPlan()
  expect(screen.getByRole('button', { name: /culture Passage gardé/ })).toBeTruthy()
})
it('can visit every room using touch alone when storage is blocked', async () => {
  reducedMotion()
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw Error('blocked') })
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw Error('blocked') })
  renderPlan()
  for (const room of rooms) {
    fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${room.name} `) }))
    await waitFor(() => expect(screen.getByRole('link', { name: 'Visiter cette salle' }).getAttribute('href')).toBe(`/room/${room.id}`))
  }
  expect(screen.getByRole('status').textContent).toContain('6 salles parcourues sur 6')
})
