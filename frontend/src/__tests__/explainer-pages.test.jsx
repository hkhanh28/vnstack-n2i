// /methode and /how-it-works share one layout (ExplainerPage in App.jsx).
// Pin the rendered structure so the shared component keeps the exact markup
// each page had when it was written out by hand: back link, title, lead, one
// <section><h2/><p/></section> per topic in order, and the jury block on
// /methode only.
import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from '../App.jsx'
import { translate } from '../i18n.js'
import { setLanguage } from '../language.js'

vi.mock('../hooks.js', () => ({
  useFetch: (path) => ({
    status: 'ok',
    data: path === '/memory' ? { count: 0, total: 36 } : [],
  }),
}))

afterEach(() => {
  cleanup()
  setLanguage('fr')
  vi.unstubAllGlobals()
  window.location.hash = ''
  localStorage.clear()
})

const PAGES = [
  { hash: '#/methode', prefix: 'method', sections: ['model', 'data', 'cost', 'limits', 'degraded'], jury: true },
  { hash: '#/how-it-works', prefix: 'how', sections: ['does', 'data', 'limits', 'degraded', 'privacy'], jury: false },
]

function renderAt(hash, language) {
  localStorage.setItem('vnstack.introSeen', '1')
  vi.stubGlobal('scrollTo', vi.fn())
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => [] })))
  setLanguage(language)
  window.history.replaceState({ key: hash }, '', hash)
  render(<App />)
  return document.querySelector('article.how-it-works')
}

describe.each(['fr', 'en'])('explanation pages in %s', (language) => {
  const tr = (key) => translate(language, key)

  it.each(PAGES)('$hash renders its header and sections in order', ({ hash, prefix, sections, jury }) => {
    const article = renderAt(hash, language)
    expect(document.title).toBe(tr(`${prefix}.docTitle`))

    const [back, h1, lead, ...rest] = article.children
    expect(back.tagName).toBe('A')
    expect(back.className).toBe('back-link')
    expect(back.getAttribute('href')).toBe('#/')
    expect(back.textContent).toBe(tr(`${prefix}.back`))
    expect(h1.outerHTML).toBe(`<h1>${tr(`${prefix}.title`)}</h1>`)
    expect(lead.className).toBe('lead')
    expect(lead.childNodes).toHaveLength(1)
    expect(lead.textContent).toBe(tr(`${prefix}.lead`))

    const topics = rest.slice(0, sections.length)
    expect(topics.map((s) => s.tagName)).toEqual(sections.map(() => 'SECTION'))
    topics.forEach((section, i) => {
      const id = sections[i]
      expect([...section.children].map((c) => c.tagName)).toEqual(['H2', 'P'])
      expect(section.children[0].textContent).toBe(tr(`${prefix}.${id}Title`))
      if (id === 'model') {
        const p = section.children[1]
        expect(p.childNodes).toHaveLength(3)
        expect(p.querySelector('strong').textContent).toBe(tr('method.modelName'))
        expect(p.textContent).toBe(tr('method.modelPre') + tr('method.modelName') + tr('method.modelPost'))
      } else {
        const p = section.children[1]
        expect(p.childNodes).toHaveLength(1)
        expect(p.textContent).toBe(tr(`${prefix}.${id}Text`))
      }
    })

    // Only /methode carries the jury questions block after its sections.
    expect(rest.length).toBe(sections.length + (jury ? 1 : 0))
    if (jury) expect(rest.at(-1).className).toBe('jury-section')
  })
})


describe.each(['fr', 'en'])('page titles in %s', (language) => {
  it('end with the museum name, like the history pages', async () => {
    renderAt('#/no-such-page', language)
    const suffix = language === 'en' ? ' — Museum 2006–2046' : ' — Musée 2006–2046'
    await vi.waitFor(() => expect(document.title).toBe(translate(language, 'notfound.title') + suffix))
  })
})
