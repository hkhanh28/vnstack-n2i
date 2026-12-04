// Register selector: adult ("adult") vs child ("kids") mode.
// Persisted in localStorage under vnstack.register; every read/write is
// wrapped in try/catch and defaults to the adult register.
const KEY = 'vnstack.register'

let current = typeof window === 'undefined' ? 'adult' : read()
const listeners = new Set()

function read() {
  try {
    const raw = window.localStorage.getItem(KEY)
    const value = raw ? JSON.parse(raw) : null
    return value === 'kids' ? 'kids' : 'adult'
  } catch {
    return 'adult'
  }
}

export function getRegister() {
  return current
}

export function getSnapshot() {
  return current
}

export function setRegister(mode) {
  const next = mode === 'kids' ? 'kids' : 'adult'
  current = next
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    // storage unavailable: keep the in-memory value for this session
  }
  listeners.forEach((listener) => listener())
}

export function subscribe(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const REGISTER_KEY = KEY
