// Museum memory: which exhibits the visitor has revealed (fog cards).
// Persisted in localStorage under "vnstack.revealed" (a list of exhibit ids).
// Every read/write is wrapped: when storage is empty, full or throws,
// the memory simply renders as 0 without breaking the page.
const KEY = 'vnstack.revealed'
const listeners = new Set()
let sessionIds = []

export function getRevealedIds() {
  try {
    const raw = window.localStorage.getItem(KEY)
    const parsed = JSON.parse(raw || '[]')
    return Array.isArray(parsed)
      ? parsed.filter((x) => typeof x === 'string')
      : []
  } catch {
    return sessionIds
  }
}

export function revealExhibit(id) {
  const ids = getRevealedIds()
  if (!ids.includes(id)) {
    ids.push(id)
    sessionIds = ids
    try {
      window.localStorage.setItem(KEY, JSON.stringify(ids))
    } catch {
      // storage unavailable: the memory stays in-session only
    }
    listeners.forEach((fn) => fn())
  }
}

export function subscribe(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

// Stable snapshot for useSyncExternalStore: a plain number.
export function getSnapshot() {
  return getRevealedIds().length
}
