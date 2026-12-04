// Pure helpers in museum.js: per-room accents, gradient pairs, fallbacks.
import { describe, expect, it } from 'vitest'
import { ROOM_ACCENTS, ROOM_ORDER, roomAccent, roomGradient } from '../museum.js'

describe('museum identity helpers', () => {
  it('exposes one accent per room and a stable order', () => {
    expect(ROOM_ORDER).toEqual(
      ['energy', 'health', 'space', 'society', 'nature', 'culture'])
    for (const id of ROOM_ORDER) {
      expect(ROOM_ACCENTS[id]).toMatch(/^#[0-9A-F]{6}$/i)
    }
  })

  it('returns a neutral fallback accent for unknown rooms', () => {
    expect(roomAccent('does-not-exist')).toBe('#ABA398')
    expect(roomAccent('energy')).toBe(ROOM_ACCENTS.energy)
  })

  it('builds a gradient string from the room accent', () => {
    const grad = roomGradient('energy')
    expect(grad).toContain('linear-gradient(135deg,')
    expect(grad).toContain(ROOM_ACCENTS.energy.slice(1))
    expect(roomGradient('nope')).toContain('ABA398')
  })
})