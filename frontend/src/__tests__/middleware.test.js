import { describe, it, expect, vi, afterEach } from 'vitest'
import middleware, { config } from '../../middleware.js'

function fakeRequest(overrides = {}) {
  return {
    method: overrides.method || 'GET',
    url: overrides.url || 'https://example.com/salles',
    headers: new Map(Object.entries(overrides.headers || { 'user-agent': 'curl/8', accept: '*/*' })),
    get(name) {
      return (this.headers.get && this.headers.get(name)) ?? this.headers.get(name.toLowerCase()) ?? ''
    },
    text: async () => overrides.body || '',
  }
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('edge middleware — curl-moi ça', () => {
  it('serves the six terminal routes it matches', () => {
    expect(config.matcher).toEqual(
      expect.arrayContaining(['/', '/salles', '/salle/:path*', '/expo/:path*', '/souvenir', '/memoire'])
    )
  })

  it('lets browsers fall through to the SPA', async () => {
    const request = fakeRequest({
      headers: { 'user-agent': 'Mozilla/5.0', accept: 'text/html,application/xhtml+xml' },
    })
    const result = await middleware(request)
    expect(result).toBeUndefined()
  })

  it('returns plain text, never HTML, when the upstream times out', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        new Promise((_, reject) => {
          // simulate an aborted / failed upstream (cold Render)
          setTimeout(() => reject(new TypeError('fetch failed')), 1)
        })
      )
    )
    const request = fakeRequest({ headers: { 'user-agent': 'curl/8', accept: '*/*' } })
    const response = await middleware(request)
    expect(response.status).toBe(503)
    expect(response.headers.get('content-type')).toMatch(/^text\/plain/)
    expect(await response.text()).not.toMatch(/<html/i)
  })

  it('fails fast: answers under the timeout window when cold', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        new Promise((resolve) => {
          setTimeout(() => {
            resolve({ status: 200, headers: { get: () => 'text/plain; charset=utf-8' }, body: 'ok' })
          }, 50)
        })
      )
    )
    const request = fakeRequest({ headers: { 'user-agent': 'curl/8', accept: '*/*' } })
    const t0 = Date.now()
    const response = await middleware(request)
    expect(Date.now() - t0).toBeLessThan(1000)
    expect(await response.text()).toBe('ok')
  })
})