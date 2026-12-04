import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { responseFor } from './history-fixtures.js'

beforeEach(() => { vi.resetModules(); vi.stubGlobal('fetch', vi.fn(async (url) => responseFor(url))) })
afterEach(async () => { cleanup(); (await import('../language.js')).setLanguage('fr'); vi.unstubAllGlobals(); localStorage.clear() })
async function show() {
  // Reload only the cache; preserve the language singleton used by the control.
  const { default: Page } = await import('../pages/HistoryPage.jsx')
  return render(<MemoryRouter><Page /></MemoryRouter>)
}
it('renders loading, both collections, credits, timeline dots and all cross-links', async () => {
  let release
  fetch.mockImplementation((url) => new Promise((resolve) => { if (!release) release = []; release.push(() => resolve(responseFor(url))) }))
  await show()
  expect(screen.getAllByRole('status').some((el) => el.textContent.includes('archives'))).toBe(true)
  await act(async () => release.forEach((resolve) => resolve()))
  expect(await screen.findByRole('heading', { name: 'Quatre facteurs' })).toBeTruthy()
  expect(screen.getByText('Projection — ce musée imagine')).toBeTruthy()
  expect(screen.getByRole('img', { name: /Illustration dessinée pour une projection de 2027/ })).toBeTruthy()
  expect(screen.queryByText('Image perdue')).toBeNull()
  expect(screen.getByText('Image author')).toBeTruthy()
  for (const name of ['Parcours', 'Quiz', 'Glossaire', 'Voix']) expect(screen.getByRole('link', { name, exact: true })).toBeTruthy()
  const strip = screen.getByRole('navigation', { name: /Frise/ }), dots = strip.querySelectorAll('a')
  dots[0].focus(); fireEvent.keyDown(strip, { key: 'End' }); expect(document.activeElement).toBe(dots[1])
  fireEvent.keyDown(strip, { key: 'Home' }); expect(document.activeElement).toBe(dots[0])
})
it('shows a retry after failure and recovers', async () => {
  fetch.mockRejectedValue(Error('offline'))
  await show()
  expect((await screen.findAllByRole('button', { name: 'Réessayer' })).length).toBeGreaterThan(0)
  fetch.mockImplementation(async (url) => responseFor(url))
  fireEvent.click(screen.getAllByRole('button', { name: 'Réessayer' })[0])
  expect(await screen.findByRole('heading', { name: 'Quatre facteurs' })).toBeTruthy()
})
it('switches language without refetching, filters and offers simplified and kids text', async () => {
  await show()
  const { setRegister } = await import('../registerStore.js')
  act(() => setRegister('kids'))
  expect((await screen.findAllByText('Une cellule apprend')).length).toBe(2)
  const calls = fetch.mock.calls.length
  const language = await import('../language.js')
  act(() => language.setLanguage('en'))
  expect(await screen.findByRole('heading', { name: 'Four factors' })).toBeTruthy()
  expect(fetch.mock.calls.length).toBe(calls)
  fireEvent.click(screen.getByRole('checkbox', { name: 'Simplified text' }))
  expect(screen.getAllByText('Texte très simple').length).toBe(2)
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'absent' } })
  await waitFor(() => expect(screen.getByText('No documents to display.')).toBeTruthy())
  act(() => language.setLanguage('fr'))
})
