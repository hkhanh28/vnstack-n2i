// The site is French: every API GET must carry lang=fr so the backend never
// localizes to English because of the browser's Accept-Language header.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { assertSafePath, fetchJson, postJson, safeApiUrl, withLang } from '../api.js'
import { API_URL } from '../api.js'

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

describe('safeApiUrl', () => {
  it('resolves a valid same-origin path against API_URL', () => {
    expect(safeApiUrl('/exhibits')).toBe(`${API_URL}/exhibits`)
    expect(safeApiUrl('/exhibit/solar-skin?lang=fr')).toBe(`${API_URL}/exhibit/solar-skin?lang=fr`)
  })

  it.each([
    '//evil.com/exhibits',
    'https://evil.com/exhibits',
    '/../private',
    '/a/../b',
    '\\\\server\\share',
    'javascript:alert(1)',
    '/exhibits\\..\\private',
    `/x\u0000y`,
    '/exhibits%2F%2Feval',
  ])('rejects a non-same-origin or traversal path: %s', (path) => {
    expect(() => safeApiUrl(path)).toThrow('Unsafe API path')
  })
})

describe('postJson', () => {
  it('posts to the same-origin path and returns the parsed body', async () => {
    const calls = []
    vi.stubGlobal('fetch', (url, opts) => {
      calls.push([String(url), opts])
      return Promise.resolve({ ok: true, json: () => Promise.resolve({ answer: 'ok' }) })
    })
    const body = { question: 'r' }
    const out = await postJson('/curator/ask', body)
    expect(out).toEqual({ answer: 'ok' })
    expect(calls[0][0]).toBe(`${API_URL}/curator/ask`)
    expect(calls[0][1].method).toBe('POST')
    expect(calls[0][1].body).toBe(JSON.stringify(body))
  })

  it('surfaces the {"error":"..."} contract message on a 4xx', async () => {
    vi.stubGlobal('fetch', () => Promise.resolve({
      ok: false, status: 422, json: () => Promise.resolve({ error: 'bad request' }),
    }))
    await expect(postJson('/curator/ask', {})).rejects.toThrow('bad request')
  })

  it('never posts to an external host', async () => {
    const calls = []
    vi.stubGlobal('fetch', (url) => {
      calls.push(String(url))
      return Promise.resolve({ ok: true, json: () => Promise.resolve({}) })
    })
    await expect(postJson('https://evil.example/t', {})).rejects.toThrow('Unsafe API path')
    expect(calls).toHaveLength(0)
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
