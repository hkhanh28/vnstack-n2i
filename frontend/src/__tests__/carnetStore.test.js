// Visitor notebook (carnetStore.js): remember / forget exhibits in localStorage.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const KEY = 'vnstack.carnet'

let store

// carnetStore keeps an in-module `cache` (built at import time) for
// useSyncExternalStore, so each test reloads the module for a clean slate.
async function load() {
  vi.resetModules()
  store = await import('../carnetStore.js')
}

beforeEach(async () => {
  localStorage.clear()
  await load()
})
afterEach(() => localStorage.clear())

describe('carnetStore', () => {
  it('starts empty and reports unsaved ids', () => {
    expect(store.getCarnet()).toEqual({})
    expect(store.isSaved('a')).toBe(false)
  })

  it('reads existing entries instead of the empty cache', async () => {
    localStorage.setItem(KEY, JSON.stringify({ a: '2026-12-01' }))
    await load() // re-import so the cache picks up the stored value
    expect(store.isSaved('a')).toBe(true)
    expect(store.getCarnet()).toEqual({ a: '2026-12-01' })
  })

  it('remembers an exhibit and picks the day it was saved', () => {
    const before = new Date().toISOString().slice(0, 10)
    expect(store.rememberExhibit('a')).toBeUndefined()
    expect(store.isSaved('a')).toBe(true)
    expect(localStorage.getItem(KEY)).toContain('"a"')
    const saved = store.getCarnet().a
    expect(saved >= before).toBe(true)
  })

  it('forgets an exhibit when remembered again (toggle)', () => {
    store.rememberExhibit('a')
    expect(store.isSaved('a')).toBe(true)
    store.rememberExhibit('a')
    expect(store.isSaved('a')).toBe(false)
    expect(store.getCarnet().a).toBeUndefined()
  })

  it('notifies subscribers on change and unsubscribes cleanly', () => {
    const fn = vi.fn()
    const unsubscribe = store.subscribe(fn)
    store.rememberExhibit('a')
    expect(fn).toHaveBeenCalledTimes(1)
    unsubscribe()
    store.rememberExhibit('b')
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('survives a blocked localStorage and keeps in-session state', () => {
    const originalSet = Storage.prototype.setItem
    Storage.prototype.setItem = () => {
      throw new Error('quota')
    }
    try {
      store.rememberExhibit('a')
      expect(store.isSaved('a')).toBe(true) // still works in-session
    } finally {
      Storage.prototype.setItem = originalSet
    }
  })

  it('treats a corrupted stored value as an empty notebook', () => {
    localStorage.setItem(KEY, 'not-json[[[')
    expect(store.getCarnet()).toEqual({})
    expect(store.isSaved('a')).toBe(false)
  })
})