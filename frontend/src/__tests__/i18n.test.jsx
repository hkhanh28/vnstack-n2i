import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MESSAGES, t, translate, useT } from '../i18n.js'
import { getLanguage, setLanguage } from '../language.js'
import LanguageControl from '../components/LanguageControl.jsx'
import App from '../App.jsx'

afterEach(() => { cleanup(); setLanguage('fr'); vi.unstubAllGlobals() })

const frKeys = Object.keys(MESSAGES.fr)
const enKeys = Object.keys(MESSAGES.en)

describe('i18n dictionary parity', () => {
  it('every key in fr exists in en and vice versa', () => {
    expect(enKeys.sort()).toEqual(frKeys.sort())
  })

  it('has no empty strings in either language', () => {
    const empty = frKeys.filter((key) => !MESSAGES.fr[key].trim())
      .concat(enKeys.filter((key) => !MESSAGES.en[key].trim()))
    expect(empty).toEqual([])
  })

  it('every key resolves to a string in both languages', () => {
    for (const key of frKeys) {
      expect(typeof translate('fr', key)).toBe('string')
      expect(typeof translate('en', key)).toBe('string')
    }
  })
})

describe('t() resolution', () => {
  it('returns the FR text by default (FR default unchanged)', () => {
    expect(getLanguage()).toBe('fr')
    expect(t('nav.rooms')).toBe('Salles')
    expect(t('nav.carnet')).toBe('Mon carnet')
    expect(t('status.restored')).toBe('Souvenir restitué')
  })

  it('returns the EN text in English', () => {
    setLanguage('en')
    expect(t('nav.rooms')).toBe('Rooms')
    expect(t('nav.carnet')).toBe('My scrapbook')
  })

  it('falls back to FR when the EN key is missing, never showing the raw key', () => {
    const original = MESSAGES.en['nav.wheel']
    delete MESSAGES.en['nav.wheel']
    expect(translate('en', 'nav.wheel')).toBe(MESSAGES.fr['nav.wheel'])
    expect(translate('en', 'nav.wheel')).not.toContain('nav.wheel')
    MESSAGES.en['nav.wheel'] = original
    // A totally unknown key renders empty, never the dotted key.
    expect(translate('fr', 'does.not.exist')).toBe('')
  })

  it('substitutes {vars} in both languages', () => {
    expect(translate('fr', 'memory.label', { pct: 42 })).toBe('Mémoire du musée : 42 %')
    expect(translate('en', 'memory.label', { pct: 42 })).toBe('Museum memory: 42%')
  })
})

describe('useT() hook', () => {
  function Probe() {
    const tr = useT()
    return <p>{tr('nav.rooms')}</p>
  }

  it('re-renders when the language changes', () => {
    render(<><LanguageControl /><Probe /></>)
    expect(screen.getByText('Salles')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'EN' }))
    expect(screen.getByText('Rooms')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'FR' }))
    expect(screen.getByText('Salles')).toBeTruthy()
  })
})

describe('App shell language switch', () => {
  it('switching to EN changes the navigation labels', async () => {
    // Mock every catalogue fetch the shell makes; the nav is language-driven.
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => [] })))
    render(<App />)
    // FR default
    expect(screen.getByRole('link', { name: 'Salles' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Mon carnet' })).toBeTruthy()
    expect(screen.getAllByRole('link', { name: 'Comment ça marche' }).length).toBeGreaterThan(0)
    // EN
    fireEvent.click(screen.getByRole('button', { name: 'EN' }))
    expect(screen.getByRole('link', { name: 'Rooms' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'My scrapbook' })).toBeTruthy()
    expect(screen.getAllByRole('link', { name: 'How it works' }).length).toBeGreaterThan(0)
  })
  it('keeps the document lang in sync with the UI language', () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => [] })))
    render(<App />)
    expect(document.documentElement.lang).toBe('fr')
    fireEvent.click(screen.getByRole('button', { name: 'EN' }))
    expect(document.documentElement.lang).toBe('en')
  })
})
