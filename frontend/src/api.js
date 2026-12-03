// Backend base URL: set VITE_API_URL at build time (Vercel env var),
// fall back to the local dev server.
export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

// The site is French; the API defaults to fr but honours Accept-Language,
// so we pin lang=fr explicitly — otherwise an English browser would get
// the _en catalogue fields (name_en, summary_en, ...).
export function withLang(path) {
  if (path.includes('lang=')) return path
  const sep = path.includes('?') ? '&' : '?'
  return `${path}${sep}lang=fr`
}

// Fetch a JSON endpoint; throws a human-readable Error on 4xx/5xx using the
// contract's { "error": "message" } body when present.
export async function fetchJson(path, { signal } = {}) {
  const res = await fetch(`${API_URL}${withLang(path)}`, { signal })
  let body = null
  try {
    body = await res.json()
  } catch {
    body = null
  }
  if (!res.ok) {
    const detail = body && body.error ? body.error : `Erreur ${res.status}`
    throw new Error(detail)
  }
  return body
}

// POST JSON, same contract errors as fetchJson.
export async function postJson(path, body, { signal } = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  })
  let data = null
  try {
    data = await res.json()
  } catch {
    data = null
  }
  if (!res.ok) {
    const detail = data && data.error ? data.error : `Erreur ${res.status}`
    throw new Error(detail)
  }
  return data
}
