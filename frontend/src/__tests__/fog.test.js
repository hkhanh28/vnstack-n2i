// peephole(id): deterministic fog aperture/open polygons per exhibit id.
import { describe, expect, it } from 'vitest'
import { peephole } from '../fog.js'

describe('peephole', () => {
  it('returns aperture and open polygons for any string id', () => {
    const ids = ['solar-skin', 'room-7', '', 'a b c', 'éclair']
    for (const id of ids) {
      const { aperture, open } = peephole(id)
      expect(aperture).toMatch(/^polygon\(.+\)$/)
      expect(open).toMatch(/^polygon\(.+\)$/)
      expect(aperture.length).toBeGreaterThan(0)
      expect(open.length).toBeGreaterThan(0)
      // each polygon lists the 7 fixed vertices as "x.xx% y.yy%"
      const points = (p) => p.slice(8, -1).split(', ')
      expect(points(aperture)).toHaveLength(7)
      expect(points(open)).toHaveLength(7)
      expect(points(aperture)[0]).toMatch(/^\d+\.\d{2}% \d+\.\d{2}%$/)
      expect(aperture).not.toBe(open)
    }
  })

  it('is deterministic: same id twice gives identical output', () => {
    const ids = ['solar-skin', 'wind-tunnel', 'c']
    for (const id of ids) {
      expect(peephole(id)).toEqual(peephole(id))
      expect(peephole(id).aperture).toBe(peephole(id).aperture)
      expect(peephole(id).open).toBe(peephole(id).open)
    }
  })

  it('gives different output for different ids at least sometimes', () => {
    const ids = ['alpha', 'beta', 'gamma', 'delta', 'epsilon', 'zeta', 'eta', 'theta']
    const outputs = ids.map((id) => JSON.stringify(peephole(id)))
    expect(new Set(outputs).size).toBeGreaterThan(1)
  })
})
