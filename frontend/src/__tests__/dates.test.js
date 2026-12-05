import { describe, expect, it } from 'vitest'
import { formatDay } from '../dates.js'

describe('formatDay', () => {
  it('formats a saved day in the visitor language', () => {
    expect(formatDay('2026-12-05', 'fr')).toBe('5 décembre 2026')
    expect(formatDay('2026-12-05', 'en')).toBe('5 December 2026')
  })
  it('returns the raw value when it is not a date', () => {
    expect(formatDay('soon', 'en')).toBe('soon')
  })
})
