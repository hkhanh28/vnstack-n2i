import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import LanguageControl from '../components/LanguageControl.jsx'
import { getLanguage, setLanguage } from '../language.js'
import { fetchJson } from '../api.js'
import { useFetch } from '../hooks.js'

afterEach(() => { cleanup(); setLanguage('fr'); vi.unstubAllGlobals() })

it('defaults to explicit French even when the browser prefers English, preserving filters', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => [] }))
  expect(getLanguage()).toBe('fr')
  await fetchJson('/exhibits?room=culture&query=terre')
  const url = new URL(fetch.mock.calls[0][0])
  expect(url.searchParams.get('lang')).toBe('fr')
  expect(url.searchParams.get('room')).toBe('culture')
  expect(url.searchParams.get('query')).toBe('terre')
})

it('FR/EN control refetches an open catalogue and overrides an existing language parameter', async () => {
  vi.stubGlobal('fetch', vi.fn(async (url) => ({ ok: true,
    json: async () => ({ name: new URL(url).searchParams.get('lang') === 'en' ? 'An Alphabet in Clay' : 'Alphabet de terre' }),
  })))
  function Catalogue() {
    const state = useFetch('/exhibits/alphabet-de-terre?lang=fr')
    return <><LanguageControl /><p>{state.data?.name}</p></>
  }
  render(<Catalogue />)
  await screen.findByText('Alphabet de terre')
  fireEvent.click(screen.getByRole('button', { name: 'EN' }))
  await screen.findByText('An Alphabet in Clay')
  expect(screen.getByRole('button', { name: 'EN' }).getAttribute('aria-pressed')).toBe('true')
  fireEvent.click(screen.getByRole('button', { name: 'FR' }))
  await waitFor(() => expect(screen.getByText('Alphabet de terre')).toBeTruthy())
})
