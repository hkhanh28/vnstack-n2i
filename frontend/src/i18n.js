// Central UI dictionary (UI chrome only — nav, buttons, labels, states,
// page copy). Exhibit/room/milestone content travels via the API ?lang=
// parameter and never lives here.
//
// Flat dictionary: every key is a "dotted key" (nav.rooms, wheel.spin, …).
// The strings live in locales/fr.json and locales/en.json (plain JSON, so no
// comments: keys stay grouped by prefix, nav.*, story.*, …). fr is the source
// of truth; en must mirror it exactly (enforced by test). Placeholders are
// written {name}.
// t(key, vars) falls back to the French text when the English key is
// missing, and never renders a raw key.
import { useCallback } from 'react'
import { getLanguage, useLanguage } from './language.js'
import fr from './locales/fr.json'
import en from './locales/en.json'

export const MESSAGES = { fr, en }

// Read a dotted key from a flat dictionary (keys are literal, e.g. 'nav.rooms').
function at(dict, key) {
  const value = dict?.[key]
  return typeof value === 'string' ? value : undefined
}

function format(template, vars) {
  if (!vars) return template
  return template.replace(/\{(\w+)\}/g, (match, name) =>
    vars[name] !== undefined ? String(vars[name]) : match
  )
}

// Translate a dotted key into `language`; falls back to the French text and
// never renders a raw key (returns '' only when even fr is missing).
export function translate(language, key, vars) {
  const text = at(language === 'en' ? MESSAGES.en : MESSAGES.fr, key) ?? at(MESSAGES.fr, key)
  return typeof text === 'string' ? format(text, vars) : ''
}

// Non-hook flavour: reads the current language at call time. Safe inside any
// component that already subscribes to useLanguage()/useT().
export function t(key, vars) {
  return translate(getLanguage(), key, vars)
}

// Hook flavour: re-renders the component when the language changes.
export function useT() {
  const language = useLanguage()
  return useCallback((key, vars) => translate(language, key, vars), [language])
}
