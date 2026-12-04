// The site is French: every API GET must carry lang=fr so the backend never
// localizes to English because of the browser's Accept-Language header.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { assertSafePath, fetchJson, withLang } from '../api.js'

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

describe('assertSafePath', () => {
  it.each(['/exhibits', '/exhibits?room=culture&query=terre', '/exhibits/solar-skin', '/curator/ask'])(
    'accepts the valid path %s',
    (path) => expect(assertSafePath(path)).toBe(path),
  )

  it('rejects a protocol-relative host prefix', () => {
    expect(() => assertSafePath('//evil.com/exhibits')).toThrow('Unsafe API path')
  })

  it('rejects an absolute scheme (whole host injection)', () => {
    expect(() => assertSafePath('https://evil.com/exhibits')).toThrow('Unsafe API path')
  })

  it('rejects ../ directory traversal', () => {
    expect(() => assertSafePath('/../x')).toThrow('Unsafe API path')
  })

  it('rejects a colon before the first slash as well as backslashes and control chars', () => {
    expect(() => assertSafePath('javascript:alert(1)')).toThrow('Unsafe API path')
    expect(() => assertSafePath('/exhibits\\..\\private')).toThrow('Unsafe API path')
    expect(() => assertSafePath(`/x\u0000y`)).toThrow('Unsafe API path')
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
