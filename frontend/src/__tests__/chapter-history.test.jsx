import { fireEvent, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { chapter } from './history-fixtures.js'
import { pageContract, setupHistoryTests, showPage } from './history-test-support.jsx'

setupHistoryTests()
const load = () => import('../pages/ChapterPage.jsx')
pageContract({ load, route: '/chapitre/:id', path: '/chapitre/pandemic-night', content: 'Notre introduction', english: 'Our introduction', empty: 'Chapitre introuvable' })
it('marks the editorial quote and changes step progress with keyboard-focusable controls', async () => {
  fetch.mockResolvedValue({ ok: true, json: async () => [chapter, { ...chapter, id: 'next', title: 'La suite' }] })
  await showPage(load, '/chapitre/:id', '/chapitre/pandemic-night')
  await screen.findByText('Citation éditoriale')
  expect(screen.getByText('Notre citation').closest('blockquote')).toBeTruthy()
  expect(screen.getByRole('status').textContent).toBe('Étape 1 sur 2')
  fireEvent.click(screen.getByRole('button', { name: 'Étape suivante' }))
  expect(screen.getByRole('status').textContent).toBe('Étape 2 sur 2')
  expect(document.activeElement.getAttribute('aria-labelledby')).toBe('chapter-step-1')
  expect(screen.getByRole('button', { name: 'Étape suivante' }).disabled).toBe(true)
  fireEvent.click(screen.getByRole('button', { name: 'Étape précédente' }))
  expect(screen.getByRole('status').textContent).toBe('Étape 1 sur 2')
  expect(screen.getByRole('link', { name: /Chapitre suivant/ }).getAttribute('href')).toBe('/chapitre/next')
  expect(screen.getAllByRole('link', { name: /Lire le jalon/ }).length).toBe(2)
})
it('offers a previous chapter from the middle and shows honest French fallback', async () => {
  fetch.mockResolvedValue({ ok: true, json: async () => [{ ...chapter, id: 'before' }, { ...chapter, introduction_en: undefined }, { ...chapter, id: 'after' }] })
  await showPage(load, '/chapitre/:id', '/chapitre/pandemic-night')
  await screen.findByText('Notre introduction')
  const { setLanguage } = await import('../language.js')
  const { act } = await import('@testing-library/react')
  act(() => setLanguage('en'))
  expect(screen.getByRole('link', { name: /Previous chapter/ }).getAttribute('href')).toBe('/chapitre/before')
  expect(screen.getByText(/English translation is missing/)).toBeTruthy()
  expect(screen.getByText('Notre introduction').getAttribute('lang')).toBe('fr')
})
