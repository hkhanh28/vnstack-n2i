import { useSyncExternalStore } from 'react'

const listeners = new Set()
let language = 'fr'
try { language = localStorage.getItem('vnstack.language') === 'en' ? 'en' : 'fr' } catch { /* use French */ }

export const getLanguage = () => language
export function setLanguage(next) {
  if (!['fr', 'en'].includes(next) || next === language) return
  language = next
  try { localStorage.setItem('vnstack.language', next) } catch { /* keep session choice */ }
  listeners.forEach((notify) => notify())
}
export function useLanguage() {
  return useSyncExternalStore((notify) => {
    listeners.add(notify)
    return () => listeners.delete(notify)
  }, getLanguage)
}

export function localizedPath(path) {
  const [pathname, query = ''] = path.split('?')
  const params = new URLSearchParams(query)
  params.set('lang', language)
  return `${pathname}?${params}`
}
