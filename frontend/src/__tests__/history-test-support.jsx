import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { responseFor } from './history-fixtures.js'

export function setupHistoryTests() {
  beforeEach(() => {
    vi.resetModules()
    vi.stubGlobal('fetch', vi.fn(async (url) => responseFor(url)))
    vi.stubGlobal('scrollTo', vi.fn())
  })
  afterEach(async () => {
    cleanup()
    ;(await import('../language.js')).setLanguage('fr')
    vi.unstubAllGlobals(); vi.restoreAllMocks(); localStorage.clear()
  })
}
export async function showPage(loader, route = '/', path = route) {
  const { default: Page } = await loader()
  return render(<MemoryRouter initialEntries={[path]}><Routes><Route path={route} element={<Page />} /></Routes></MemoryRouter>)
}
export function pageContract({ load, route, path, content, english, empty }) {
  it('shows loading before the mocked collection content', async () => {
    const pending = []
    fetch.mockImplementation((url) => new Promise((resolve) => pending.push(() => resolve(responseFor(url)))))
    await showPage(load, route, path)
    expect(screen.getByText('Nous retrouvons les archives…')).toBeTruthy()
    await act(async () => pending.forEach((resolve) => resolve()))
    expect((await screen.findAllByText(content)).length).toBeGreaterThan(0)
  })
  it('offers retry on failure, then recovers', async () => {
    fetch.mockRejectedValue(Error('offline'))
    await showPage(load, route, path)
    const retry = await screen.findByRole('button', { name: 'Réessayer' })
    fetch.mockImplementation(async (url) => responseFor(url))
    fireEvent.click(retry)
    expect((await screen.findAllByText(content)).length).toBeGreaterThan(0)
  })
  it('changes visible text when the language changes', async () => {
    await showPage(load, route, path)
    await screen.findAllByText(content)
    const { setLanguage } = await import('../language.js')
    act(() => setLanguage('en'))
    expect((await screen.findAllByText(english)).length).toBeGreaterThan(0)
  })
  it('handles an empty collection', async () => {
    fetch.mockResolvedValue({ ok: true, json: async () => [] })
    await showPage(load, route, path)
    expect(await screen.findByText(empty || 'Aucun document à afficher.')).toBeTruthy()
  })
}
