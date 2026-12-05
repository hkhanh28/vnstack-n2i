import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import ExhibitTile from '../components/ExhibitTile.jsx'

afterEach(() => { cleanup(); vi.unstubAllGlobals(); localStorage.removeItem('vnstack.revealed') })
it('keeps object links and labels available through the veil and restores a persisted memory', () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({}) }))
  const exhibit = { id: 'solar-skin', name: 'Peau solaire', room: 'energy', year: 2031 }
  const view = render(<MemoryRouter><ExhibitTile exhibit={exhibit} roomName="Énergie" /></MemoryRouter>)
  expect(screen.getByRole('link', { name: 'Peau solaire' }).getAttribute('href')).toBe('/exhibit/solar-skin')
  expect(screen.getByText('En train de s’effacer')).toBeTruthy()
  const reveal = screen.getByRole('button', { name: /^Révéler le souvenir\s*·\s*Peau solaire$/ })
  fireEvent.click(reveal)
  expect(reveal.getAttribute('aria-pressed')).toBe('true')
  expect(JSON.parse(localStorage.getItem('vnstack.revealed'))).toContain('solar-skin')
  view.unmount()
  render(<MemoryRouter><ExhibitTile exhibit={exhibit} /></MemoryRouter>)
  expect(screen.getByRole('button', { name: /^Souvenir restitué\s*·\s*Peau solaire$/ }).getAttribute('aria-pressed')).toBe('true')
})
