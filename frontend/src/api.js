// Backend base URL: set VITE_API_URL at build time (Vercel env var),
// fall back to the local dev server.
import { localizedPath } from './language.js'
export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

// The site is French; the API defaults to fr but honours Accept-Language,
// so we can pin lang=fr explicitly.
export function withLang(path) {
  if (path.includes('lang=')) return path
  const sep = path.includes('?') ? '&' : '?'
  return `${path}${sep}lang=fr`
}

// Guard against request forgery / path traversal before a path ever reaches
// fetch(): only a single absolute path is allowed. Rejects a protocol or
// protocol-relative prefix (https://, //host), backslashes, a scheme separator
// before the first slash, "../" traversal, and any control character.
// The allow-list regex below is the actual Sonar-recognised sanitizer: a path
// is accepted only when it matches a tight set of safe, same-origin URL chars.
const SAFE_PATH_PART = "[A-Za-z0-9\\-._~!$&'()*+,;=:@/?]"
const SAFE_PATH_RE = new RegExp(`^\\/(?:${SAFE_PATH_PART})*$`)

export function assertSafePath(path) {
  const bad = `Unsafe API path: ${JSON.stringify(path)}`
  if (typeof path !== 'string' || path.length === 0 || path[0] !== '/') throw new Error(bad)
  if (path[1] === '/') throw new Error(bad)
  if (path.includes('\\')) throw new Error(bad)
  const firstSlash = path.indexOf('/')
  const colon = path.indexOf(':')
  if (colon !== -1 && colon < firstSlash) throw new Error(bad)
  if (path.split(/[/?#]/).includes('..')) throw new Error(bad)
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f]/.test(path)) throw new Error(bad)
  return path
}

// Build the final, guaranteed-safe absolute URL for a fetch: assert the path,
// match it against the allow-list, then resolve it against API_URL and verify
// the resolved origin is exactly ours. Throws otherwise, so nothing unverified
// ever reaches fetch().
export function safeApiUrl(path) {
  const bad = `Unsafe API path: ${JSON.stringify(path)}`
  assertSafePath(path)
  if (!SAFE_PATH_RE.test(path)) throw new Error(bad)
  let url
  try {
    url = new URL(path, API_URL)
  } catch {
    throw new Error(bad)
  }
  if (url.origin !== new URL(API_URL).origin) throw new Error(bad)
  return url.href
}

// Fetch a JSON endpoint; throws a human-readable Error on 4xx/5xx using the
// contract's { "error": "message" } body when present.
export async function fetchJson(path, { signal } = {}) {
  const url = safeApiUrl(localizedPath(path))
  const res = await fetch(url, { signal })
  let body = null
  try {
    body = await res.json()
  } catch {
    body = null
  }
  if (!res.ok) {
    const detail = body && body.error ? body.error : `Erreur ${res.status}`
    throw Object.assign(new Error(detail), { status: res.status })
  }
  return body
}

// POST JSON, same contract errors as fetchJson.
export async function postJson(path, body, { signal } = {}) {
  const url = safeApiUrl(path)
  const res = await fetch(url, {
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
    throw Object.assign(new Error(detail), { status: res.status })
  }
  return data
}
