// One-shot "ask the Copilote" channel: any page (jury demo buttons on
// /methode and the home page) can open the floating chat with a question
// already sent. ChatWidget subscribes; ask() bumps a sequence number so the
// widget re-renders even when the same question is asked twice in a row.
let seq = 0
let pending = null
const listeners = new Set()

export function subscribe(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function getSnapshot() {
  return seq
}

export function getPendingQuestion() {
  return pending
}

export function ask(question) {
  const text = String(question || '').trim()
  if (!text) return
  pending = text
  seq += 1
  listeners.forEach((listener) => listener())
}

export function clearPending() {
  pending = null
}
