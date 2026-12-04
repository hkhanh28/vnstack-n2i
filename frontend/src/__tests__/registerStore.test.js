// registerStore.js: adult/kids register persisted under vnstack.register,
// with try/catch around every storage access defaulting to adult.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const KEY = 'vnstack.register'

let store

async function load() {
  vi.resetModules()
  store = await import('../registerStore.js')
}

beforeEach(async () => {
  localStorage.clear()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  await load()
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  localStorage.clear()
})

describe('registerStore', () => {
  it('exports the storage key', () => {
    expect(store.REGISTER_KEY).toBe(KEY)
  })

  it('defaults to adult when nothing is stored', () => {
    expect(store.getRegister()).toBe('adult')
    expect(store.getSnapshot()).toBe('adult')
  })

  it('parses a stored kids register on init', async () => {
    localStorage.setItem(KEY, JSON.stringify('kids'))
    await load()
    expect(store.getRegister()).toBe('kids')
    expect(store.getSnapshot()).toBe('kids')
  })

  it('treats any non-kids stored value as adult on init', async () => {
    localStorage.setItem(KEY, JSON.stringify('teen'))
    await load()
    expect(store.getRegister()).toBe('adult')
  })

  it('setRegister(kids) updates, persists and notifies', () => {
    const listener = vi.fn()
    store.subscribe(listener)
    store.setRegister('kids')
    expect(store.getRegister()).toBe('kids')
    expect(store.getSnapshot()).toBe('kids')
    expect(localStorage.getItem(KEY)).toBe(JSON.stringify('kids'))
    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('setRegister with an invalid value defaults to adult', () => {
    const listener = vi.fn()
    store.subscribe(listener)
    store.setRegister('teacher')
    expect(store.getRegister()).toBe('adult')
    expect(localStorage.getItem(KEY)).toBe(JSON.stringify('adult'))
    store.setRegister(null)
    expect(store.getRegister()).toBe('adult')
    store.setRegister('ADULT')
    expect(store.getRegister()).toBe('adult')
    expect(listener).toHaveBeenCalledTimes(3)
  })

  it('still updates in memory and notifies when storage writes throw', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota exceeded')
    })
    const listener = vi.fn()
    store.subscribe(listener)
    expect(() => store.setRegister('kids')).not.toThrow()
    expect(store.getRegister()).toBe('kids')
    expect(listener).toHaveBeenCalledTimes(1)
    expect(localStorage.getItem(KEY)).toBeNull()
  })

  it('returns an unsubscribe function that stops notifications', () => {
    const listener = vi.fn()
    const unsubscribe = store.subscribe(listener)
    store.setRegister('kids')
    expect(listener).toHaveBeenCalledTimes(1)
    unsubscribe()
    store.setRegister('adult')
    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('defaults to adult when window is undefined at import time', async () => {
    vi.stubGlobal('window', undefined)
    await load()
    expect(store.getRegister()).toBe('adult')
    const listener = vi.fn()
    store.subscribe(listener)
    expect(() => store.setRegister('kids')).not.toThrow()
    expect(store.getRegister()).toBe('kids')
    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('defaults to adult when the initial storage read throws', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('storage blocked')
    })
    await load()
    expect(store.getRegister()).toBe('adult')
    vi.restoreAllMocks()
    const listener = vi.fn()
    store.subscribe(listener)
    store.setRegister('kids')
    expect(store.getRegister()).toBe('kids')
    expect(listener).toHaveBeenCalledTimes(1)
  })
})
