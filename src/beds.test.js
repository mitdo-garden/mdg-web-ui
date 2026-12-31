import { describe, expect, it } from 'vitest'
import { flowerOf } from './beds.js'
import { KINDS, LOOK, OTHERS, SPECIES } from './components/Plant.jsx'
import { ANIMALS, THINGS, flat, shapesOf } from './creatures.js'

const many = Array.from({ length: 300 }, (_, i) => ({ id: `t${i}` }))
const grown = (bed) => {
  const counts = {}
  for (const t of many) { const kind = flowerOf(bed, t); counts[kind] = (counts[kind] || 0) + 1 }
  return Object.entries(counts).sort((a, b) => b[1] - a[1])
}

describe('plants of a bed', () => {
  it('grows mostly one plant, with other plants, an animal and a garden thing', () => {
    for (const tag of ['english', 'aws', 'go', 'databases', 'b1', 'verb']) {
      const kinds = grown({ tag })
      expect(kinds.length).toBeGreaterThanOrEqual(5)
      expect(kinds.length).toBeLessThanOrEqual(6)
      expect(kinds[0][1]).toBeGreaterThan(60)
      expect(SPECIES).toContain(kinds[0][0])
      for (const list of [OTHERS, ANIMALS, THINGS]) expect(kinds.filter(([kind]) => list.includes(kind)).length).toBeGreaterThan(0)
    }
  })
  it('keeps the plant of a tempo', () => {
    expect(many.map((t) => flowerOf({ tag: 'english' }, t))).toEqual(many.map((t) => flowerOf({ tag: 'english' }, t)))
  })
  it('grows everything where there is no topic', () => {
    expect(grown({ tag: null })).toHaveLength(KINDS.length)
    for (const kind of SPECIES) expect(LOOK[kind]).toHaveLength(4)
  })
  it('draws every animal and thing at every level, bigger when better known', () => {
    for (const kind of [...ANIMALS, ...THINGS]) {
      const heights = [1, 2, 3, 4, 5].map((level) => {
        for (const thirst of [0, 1, 2]) {
          for (const s of flat(shapesOf(kind, level, thirst))) {
            expect(s.color).toMatch(/^#[0-9a-f]{6}$/)
            expect((s.points ? s.points.flat() : [s.x, s.y, s.rx, s.ry, s.turn]).every(Number.isFinite)).toBe(true)
          }
        }
        return Math.max(...flat(shapesOf(kind, level, 0)).map((s) => (s.points ? Math.max(...s.points.map(([, y]) => -y)) : s.ry - s.y)))
      })
      expect(heights).toEqual([...heights].sort((a, b) => a - b))
      expect(heights[4] / heights[0]).toBeGreaterThan(3)
    }
  })
})
