// @vitest-environment node
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

// Reads the museum palette tokens straight from france.css and checks WCAG AA.
// (Vitest stubs CSS imports, so the file is read from disk.)
const css = readFileSync(fileURLToPath(new URL('../styles/france.css', import.meta.url)), 'utf8')
const root = css.slice(css.indexOf(':root'), css.indexOf('}', css.indexOf(':root')))

function token(name) {
  const line = root.split('\n').find((l) => l.trim().startsWith(`--${name}:`))
  if (!line) throw new Error(`missing token --${name}`)
  const hex = line.split(':')[1].trim().slice(0, 7)
  expect(hex).toMatch(/^#[0-9A-Fa-f]{6}$/)
  return hex
}

function luminance(hex) {
  const channels = [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255)
  const [r, g, b] = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

const PAIRS = [
  ['text', 'bg'], ['text', 'surface'], ['text', 'surface-2'],
  ['muted', 'bg'], ['muted', 'surface'], ['muted', 'surface-2'],
  ['link', 'bg'], ['link', 'surface'],
  ['fr-red-deep', 'bg'], ['fr-red-deep', 'surface'],
  ['fr-navy', 'fr-paper'], ['fr-navy', 'fr-ivory'],
  ['accent-text', 'accent'], ['fr-white', 'fr-red-deep'], ['fr-white', 'fr-navy'],
  ['badge-text', 'badge-bg'], ['error-text', 'error-bg'],
]

describe('museum palette (france.css)', () => {
  it('page background is a warm ivory, not pure white', () => {
    expect(token('bg').toUpperCase()).not.toBe('#FFFFFF')
    expect(token('surface').toUpperCase()).not.toBe('#FFFFFF')
  })

  it.each(PAIRS)('%s on %s meets WCAG AA (>= 4.5:1)', (fg, bg) => {
    expect(contrast(token(fg), token(bg))).toBeGreaterThanOrEqual(4.5)
  })

  it('focus ring stays visible on the ivory background (>= 3:1)', () => {
    expect(contrast(token('focus'), token('bg'))).toBeGreaterThanOrEqual(3)
  })

  it('contrast helper matches the WCAG reference values', () => {
    expect(contrast('#000000', '#FFFFFF')).toBeCloseTo(21, 5)
    expect(contrast('#777777', '#777777')).toBeCloseTo(1, 5)
  })
})
