import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import ExhibitPage from '../pages/ExhibitPage.jsx'
const object = { id: 'alphabet-de-terre', name: 'Alphabet de terre', room: 'culture', year: 2030, story: 'Une histoire', impact: 'Un impact', fragment: 'Une lettre reste.', inventor: 'Un atelier' }
vi.mock('../hooks.js', () => ({ useFetch: (path) => ({ status: 'ok', data: path === '/rooms' ? [{ id: 'culture', name: 'Culture' }] : path?.startsWith('/exhibits?') ? [object] : object }) }))
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks() })
it('opens a modal, keeps Tab on its close control, and restores focus on Escape', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({}) }))
  HTMLDialogElement.prototype.showModal = vi.fn(function () { this.setAttribute('open', '') })
  render(<MemoryRouter initialEntries={['/exhibit/alphabet-de-terre']}><Routes><Route path="/exhibit/:id" element={<ExhibitPage />} /></Routes></MemoryRouter>)
  const hero = screen.getByRole('button', { name: 'Année 2030 · Alphabet de terre · agrandir l’image' })
  hero.focus(); fireEvent.click(hero)
  expect(screen.getByRole('dialog')).toBeTruthy()
  const close = screen.getByRole('button', { name: /Fermer/ })
  expect(document.activeElement).toBe(close)
  fireEvent.keyDown(close, { key: 'Tab' })
  expect(document.activeElement).toBe(close)
  fireEvent.keyDown(close, { key: 'Escape' })
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(document.activeElement).toBe(hero)
  expect(document.body.style.overflow).toBe('')
})
