import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import images from '../../public/data/images.json'
import { setupHistoryTests, showPage } from './history-test-support.jsx'

setupHistoryTests()
const load = () => import('../pages/CreditsPage.jsx')
afterEach(() => { delete Element.prototype.scrollIntoView })

it('lists every real image once with authors, licences, source links and stable anchors', async () => {
  fetch.mockResolvedValue({ ok: true, json: async () => [...images, images[0]] })
  await showPage(load, '/credits')
  await waitFor(() => expect(document.querySelectorAll('.credits-entry')).toHaveLength(39))
  for (const image of images) {
    const entry = document.getElementById(image.id)
    expect(entry).toBeTruthy()
    expect(entry.textContent).toContain(image.credit)
    expect(entry.querySelector(`a[href="${image.licence_url}"]`)).toBeTruthy()
    expect(entry.querySelector(`a[href="${image.source_page}"]`)).toBeTruthy()
  }
  for (const link of document.querySelectorAll('a[target="_blank"]')) expect(link.rel).toBe('noopener noreferrer')
  const { setLanguage } = await import('../language.js')
  act(() => setLanguage('en'))
  expect(screen.getByRole('heading', { name: 'Photograph credits' })).toBeTruthy()
  expect(screen.getByText(/The photographs come from Wikimedia Commons/)).toBeTruthy()
})

it('scrolls a caption link to its matching credit entry after data loads', async () => {
  fetch.mockResolvedValue({ ok: true, json: async () => images })
  let scrolled = ''
  Element.prototype.scrollIntoView = vi.fn(function () { scrolled = this.id })
  vi.stubGlobal('requestAnimationFrame', (callback) => { callback(); return 1 })
  vi.stubGlobal('cancelAnimationFrame', vi.fn())
  await showPage(load, '/credits', `/credits#${images[2].id}`)
  await waitFor(() => expect(scrolled).toBe(images[2].id))
})

it('offers a retry instead of an empty page when credit data fails', async () => {
  fetch.mockRejectedValue(new Error('offline'))
  await showPage(load, '/credits')
  const retry = await screen.findByRole('button', { name: 'Réessayer' })
  fetch.mockResolvedValue({ ok: true, json: async () => images })
  fireEvent.click(retry)
  await waitFor(() => expect(document.querySelectorAll('.credits-entry')).toHaveLength(39))
})

it('keeps an illustrated, readable state for an empty registry', async () => {
  fetch.mockResolvedValue({ ok: true, json: async () => [] })
  await showPage(load, '/credits')
  expect(await screen.findByText('Aucun document à afficher.')).toBeTruthy()
  expect(screen.getByRole('img', { name: /Dessin original d’Eddie/ })).toBeTruthy()
})

it('does not crash on an invalid encoded anchor', async () => {
  fetch.mockResolvedValue({ ok: true, json: async () => images })
  await showPage(load, '/credits', '/credits#%E0%A4%A')
  await waitFor(() => expect(document.querySelectorAll('.credits-entry')).toHaveLength(39))
  expect(screen.getByRole('heading', { name: 'Crédits des photographies' })).toBeTruthy()
})
