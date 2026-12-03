import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import CarnetPage from '../pages/CarnetPage.jsx'
import { getCarnet } from '../carnetStore.js'
const objects = [{ id: 'alphabet-de-terre', name: 'Alphabet de terre', room: 'culture', year: 2030 }, { id: 'solar-skin', name: 'Peau solaire', room: 'energy', year: 2031 }]
vi.mock('../hooks.js', () => ({ useFetch: (path) => ({ status: 'ok', data: path === '/rooms' ? [{ id: 'culture', name: 'Culture' }] : objects }) }))
afterEach(() => { cleanup(); vi.unstubAllGlobals() })
it('opens a shared carnet without modifying personal saves and offers a copy fallback', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({}) }))
  const personal = { ...getCarnet() }
  render(<MemoryRouter initialEntries={['/carnet?ids=alphabet-de-terre,unknown,alphabet-de-terre']}><CarnetPage /></MemoryRouter>)
  expect(screen.getAllByRole('link', { name: /Alphabet de terre/ })).toHaveLength(1)
  expect(screen.queryByText('Peau solaire')).toBeNull()
  expect(screen.getByText('Souvenir transmis')).toBeTruthy()
  expect(getCarnet()).toEqual(personal)
  fireEvent.click(screen.getByRole('button', { name: 'Partager mon carnet' }))
  await screen.findByText(/Copiez le lien ci-dessous/)
  expect(screen.getByLabelText('Lien du carnet').value).toContain('#/carnet?ids=alphabet-de-terre')
  expect(getCarnet()).toEqual(personal)
})
