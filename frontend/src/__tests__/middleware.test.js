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

  it('lets link-preview bots fall through to the HTML page', async () => {
    for (const ua of ['Mozilla/5.0 (compatible; Discordbot/2.0; +https://discordapp.com)', 'Slackbot-LinkExpanding 1.0', 'WhatsApp/2.23', 'facebookexternalhit/1.1']) {
      expect(await middleware(fakeRequest({ headers: { 'user-agent': ua, accept: '*/*' } }))).toBeUndefined()
    }
  })

  it('serves exhibit images and alts.json as static files, even to image requests', async () => {
    const fetchSpy = vi.fn()
    vi.stubGlobal('fetch', fetchSpy)
    for (const url of ['https://example.com/exhibits/solar-skin.webp', 'https://example.com/exhibits/alts.json']) {
      const request = fakeRequest({ url, headers: { 'user-agent': 'Mozilla/5.0', accept: 'image/avif,image/webp,*/*' } })
      expect(await middleware(request)).toBeUndefined()
    }
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('proxies the JSON routes and tells the museum which address the visitor typed', async () => {
    const fetchSpy = vi.fn(() => Promise.resolve({ status: 200, headers: { get: () => 'application/json' }, body: '[]' }))
    vi.stubGlobal('fetch', fetchSpy)
    expect(config.matcher).toEqual(expect.arrayContaining(['/rooms', '/exhibits', '/exhibits/:path*']))
    await middleware(fakeRequest({ url: 'https://vnstack-n2i.vercel.app/exhibits/solar-skin?lang=en' }))
    const [target, init] = fetchSpy.mock.calls[0]
    expect(target).toBe('https://vnstack-api.onrender.com/exhibits/solar-skin?lang=en')
    expect(init.headers['x-museum-origin']).toBe('https://vnstack-n2i.vercel.app')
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

  it('answers every cold request, not only the first one', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new TypeError('fetch failed'))))
    for (let i = 0; i < 3; i += 1) {
      const response = await middleware(fakeRequest({ headers: { 'user-agent': 'curl/8', accept: '*/*' } }))
      expect(response.status).toBe(503)
      expect(response.headers.get('retry-after')).toBe('30')
      expect(await response.text()).toMatch(/se réveille/)
    }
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