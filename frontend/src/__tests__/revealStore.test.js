// revealStore.js: which fog cards the visitor has revealed, in localStorage.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const KEY = 'vnstack.revealed'

let store

async function load() {
  vi.resetModules()
  store = await import('../revealStore.js')
}

beforeEach(async () => {
  localStorage.clear()
  await load()
})
afterEach(() => localStorage.clear())

describe('revealStore', () => {
  it('starts with no revealed ids and an empty snapshot', () => {
    expect(store.getRevealedIds()).toEqual([])
    expect(store.getSnapshot()).toBe(0)
  })

  it('reveals an exhibit and persists the list', () => {
    store.revealExhibit('solar-skin')
    expect(store.getRevealedIds()).toEqual(['solar-skin'])
    expect(store.getSnapshot()).toBe(1)
    expect(localStorage.getItem(KEY)).toContain('solar-skin')
  })

  it('does not reveal the same id twice', () => {
    store.revealExhibit('x')
    store.revealExhibit('x')
    store.revealExhibit('y')
    expect(store.getRevealedIds()).toEqual(['x', 'y'])
    expect(store.getSnapshot()).toBe(2)
  })

  it('notifies subscribers only on a real change', () => {
    const fn = vi.fn()
    const unsubscribe = store.subscribe(fn)
    store.revealExhibit('x')
    expect(fn).toHaveBeenCalledTimes(1)
    store.revealExhibit('x') // already revealed -> no notification
    expect(fn).toHaveBeenCalledTimes(1)
    unsubscribe()
    store.revealExhibit('y')
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('reads a previously stored reveal list on load', async () => {
    localStorage.setItem(KEY, JSON.stringify(['a', 'b']))
    await load()
    expect(store.getRevealedIds()).toEqual(['a', 'b'])
    expect(store.getSnapshot()).toBe(2)
  })

  it('survives a thrown localStorage', () => {
    const originalGet = Storage.prototype.getItem
    Storage.prototype.getItem = () => {
      throw new Error('blocked')
    }
    try {
      expect(store.getRevealedIds()).toEqual([])
      expect(store.getSnapshot()).toBe(0)
    } finally {
      Storage.prototype.getItem = originalGet
    }
  })

  it('drops non-string entries and falls back to an empty list on bad JSON', () => {
    localStorage.setItem(KEY, JSON.stringify([1, 'ok', {}, null]))
    expect(store.getRevealedIds()).toEqual(['ok'])
    localStorage.setItem(KEY, 'not-json[[[')
    expect(store.getRevealedIds()).toEqual([])
  })
})