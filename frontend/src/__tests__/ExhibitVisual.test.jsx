// ExhibitVisual: the alt text follows the visitor language (alts.json in
// French, alts-en.json in English) and falls back to the exhibit name.
import { act, cleanup, render, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import ExhibitVisual from '../components/ExhibitVisual.jsx'
import * as language from '../language.js'

const ALTS = {
  'alts.json': { 'solar-skin': 'Un rideau aux bandes solaires.' },
  'alts-en.json': { 'solar-skin': 'A curtain with solar strips.' },
}

afterEach(() => { cleanup(); vi.unstubAllGlobals(); act(() => language.setLanguage('fr')) })

it('uses the alt text of the current language and switches with it', async () => {
  const fetchMock = vi.fn((url) => Promise.resolve({ ok: true, json: async () => ALTS[String(url).split('/').pop()] || {} }))
  vi.stubGlobal('fetch', fetchMock)
  const { container } = render(<ExhibitVisual exhibit={{ id: 'solar-skin', name: 'Peau solaire' }} room="energy" />)
  await waitFor(() => expect(container.querySelector('img').getAttribute('alt')).toBe('Un rideau aux bandes solaires.'))
  act(() => language.setLanguage('en'))
  await waitFor(() => expect(container.querySelector('img').getAttribute('alt')).toBe('A curtain with solar strips.'))
  expect(fetchMock.mock.calls.map(([url]) => String(url).split('/').pop())).toEqual(['alts.json', 'alts-en.json'])
})

it('falls back to the exhibit name when no alt text exists', async () => {
  vi.stubGlobal('fetch', vi.fn(() => Promise.resolve({ ok: true, json: async () => ({}) })))
  const { container } = render(<ExhibitVisual exhibit={{ id: 'unknown-object', name: 'Objet inconnu' }} room="energy" />)
  await waitFor(() => expect(container.querySelector('img').getAttribute('alt')).toBe('Objet inconnu'))
})
