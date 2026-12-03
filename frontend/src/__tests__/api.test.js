// The site is French: every API GET must carry lang=fr so the backend never
// localizes to English because of the browser's Accept-Language header.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { fetchJson, withLang } from '../api.js'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('withLang', () => {
  it('appends lang=fr to plain paths', () => {
    expect(withLang('/exhibits')).toBe('/exhibits?lang=fr')
  })

  it('appends lang=fr to paths that already have a query', () => {
    expect(withLang('/exhibits?room=energy')).toBe('/exhibits?room=energy&lang=fr')
  })

  it('never duplicates an existing lang parameter', () => {
    expect(withLang('/exhibits?lang=en')).toBe('/exhibits?lang=en')
  })
})

describe('fetchJson', () => {
  it('requests lang=fr on every GET', async () => {
    const calls = []
    vi.stubGlobal('fetch', (url) => {
      calls.push(String(url))
      return Promise.resolve({ ok: true, json: () => Promise.resolve([]) })
    })
    await fetchJson('/exhibits')
    await fetchJson('/exhibits?room=energy')
    await fetchJson('/exhibits/solar-skin')
    expect(calls[0]).toContain('lang=fr')
    expect(calls[1]).toContain('lang=fr')
    expect(calls[1]).toContain('room=energy')
    expect(calls[2]).toContain('lang=fr')
  })
})
