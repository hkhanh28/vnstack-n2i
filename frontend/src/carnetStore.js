// Visitor notebook: exhibits the visitor chooses to remember.
// Persisted in localStorage under "vnstack.carnet", a map of
// exhibit id -> "YYYY-MM-DD" (the day it was saved).
// Reads are wrapped so an empty or blocked storage renders as an
// empty notebook without breaking the page.
const KEY = 'vnstack.carnet'
const listeners = new Set()

function read() {
  try {
    const raw = window.localStorage.getItem(KEY)
    const parsed = JSON.parse(raw || '{}')
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? Object.fromEntries(Object.entries(parsed).filter(([id, date]) => /^[a-z0-9-]+$/.test(id) && typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date))) : {}
  } catch {
    return {}
  }
}

// Stable reference for useSyncExternalStore: mutated only by rememberExhibit.
let cache = read()

function today() {
  const date = new Date()
  return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`
}

export function getCarnet() {
  return cache
}

export function isSaved(id) {
  return Boolean(cache[id])
}

export function rememberExhibit(id) {
  if (cache[id]) {
    const next = { ...cache }
    delete next[id]
    cache = next
  } else {
    cache = { ...cache, [id]: today() }
  }
  try {
    window.localStorage.setItem(KEY, JSON.stringify(cache))
  } catch {
    // storage unavailable: the notebook stays in-session only
  }
  listeners.forEach((fn) => fn())
}

export function subscribe(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}
