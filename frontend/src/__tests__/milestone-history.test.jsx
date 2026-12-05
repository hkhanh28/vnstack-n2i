import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { milestone, projection, responseFor } from './history-fixtures.js'
import { pageContract, setupHistoryTests, showPage } from './history-test-support.jsx'

setupHistoryTests()
const load = () => import('../pages/MilestonePage.jsx')
pageContract({ load, route: '/jalon/:id', path: '/jalon/reprogramming-2006', content: 'Une histoire conservée', english: 'A preserved story', empty: 'Jalon introuvable' })
it('shows a friendly unknown id and link back without fabricating a milestone', async () => {
  await showPage(load, '/jalon/:id', '/jalon/xyz')
  expect(await screen.findByRole('heading', { level: 1, name: 'Jalon introuvable' })).toBeTruthy()
  expect(screen.getByRole('link', { name: 'Retour à l’histoire' }).getAttribute('href')).toBe('/histoire')
  expect(screen.queryByRole('checkbox')).toBeNull() // no "simplified text" toggle on a missing page
})
it('renders detailed image metadata, source security attributes and verification date', async () => {
  await showPage(load, '/jalon/:id', '/jalon/reprogramming-2006')
  await screen.findByText('Une histoire conservée')
  expect(screen.getByText('Une légende').getAttribute('lang')).toBe('fr')
  expect(screen.getByRole('link', { name: 'Crédits' }).getAttribute('href')).toBe('/credits#cell-image')
  expect(document.querySelector('figcaption').textContent).not.toContain('CC BY')
  expect(screen.getByText('3 décembre 2026')).toBeTruthy()
  expect(screen.getByText('Une image décrite')).toBeTruthy()
  for (const link of document.querySelectorAll('a[target="_blank"]')) expect(link.rel).toBe('noopener noreferrer')
})
it('labels projections and displays their editorial note and original drawing', async () => {
  await showPage(load, '/jalon/:id', '/jalon/rain-gauge-door-2027')
  expect(await screen.findByText('Projection — ce musée imagine')).toBeTruthy()
  expect(screen.getByText(/Fiction prospective/)).toBeTruthy()
  expect(screen.getByRole('img', { name: /Illustration dessinée pour une projection de 2027/ })).toBeTruthy()
  expect(screen.queryByText('Image perdue')).toBeNull()
})
it('does not claim a missing translation for a projection without a picture', async () => {
  const translated = { ...projection, image_caption: undefined, story_en: 'A translated story', editorial_note_en: 'Prospective fiction.' }
  fetch.mockImplementation(async (url) => ({ ok: true, json: async () => (String(url).includes('future') ? [translated] : String(url).includes('milestones') ? [] : responseFor(url)) }))
  await showPage(load, '/jalon/:id', '/jalon/rain-gauge-door-2027')
  await screen.findByText('Projection — ce musée imagine')
  const { setLanguage } = await import('../language.js')
  act(() => setLanguage('en'))
  expect(await screen.findByText('Prospective fiction.')).toBeTruthy()
  expect(document.querySelector('p.history-notice')).toBeNull()
})
it('starts animated content stopped for reduced motion and draws the first frame at original dimensions', async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }))
  const bitmap = { width: 640, height: 480, close: vi.fn() }, drawImage = vi.fn()
  vi.stubGlobal('createImageBitmap', vi.fn(async () => bitmap))
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ drawImage })
  fetch.mockImplementation(async (url) => String(url).includes('/data/') ? { ok: true, json: async () => String(url).includes('milestones') ? [{ ...milestone, image: { ...milestone.image, animated: true } }] : [] } : { ok: true, blob: async () => new Blob(['frame']) })
  await showPage(load, '/jalon/:id', '/jalon/reprogramming-2006')
  const play = await screen.findByRole('button', { name: 'Lancer l’animation' })
  await waitFor(() => expect(drawImage).toHaveBeenCalledWith(bitmap, 0, 0))
  const canvas = screen.getByRole('img', { name: 'Une cellule' })
  expect(canvas.tagName).toBe('CANVAS'); expect(canvas.width).toBe(640); expect(canvas.height).toBe(480)
  expect(bitmap.close).toHaveBeenCalled()
  fireEvent.click(play)
  expect(screen.getByRole('img', { name: 'Une cellule' }).tagName).toBe('IMG')
  fireEvent.click(screen.getByRole('button', { name: 'Arrêter l’animation' }))
  expect(screen.getByRole('img', { name: 'Une cellule' }).tagName).toBe('CANVAS')
})
it('falls back to a description when a photograph fails', async () => {
  fetch.mockImplementation(async (url) => responseFor(url))
  await showPage(load, '/jalon/:id', '/jalon/reprogramming-2006')
  fireEvent.error(await screen.findByRole('img', { name: 'Une cellule' }))
  expect(screen.getByText('Image indisponible. La description reste accessible.')).toBeTruthy()
  expect(screen.getByText('Une image décrite')).toBeTruthy()
})
