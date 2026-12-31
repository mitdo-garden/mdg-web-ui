import { describe, expect, it } from 'vitest'
import { flowerOf } from './beds.js'
import { KINDS, LOOK, OTHERS, SPECIES } from './components/Plant.jsx'
import { ANIMALS, animalGeometry } from './animals3d.js'

const many = Array.from({ length: 300 }, (_, i) => ({ id: `t${i}` }))
const grown = (bed) => {
  const counts = {}
  for (const t of many) { const kind = flowerOf(bed, t); counts[kind] = (counts[kind] || 0) + 1 }
  return Object.entries(counts).sort((a, b) => b[1] - a[1])
}

describe('plants of a bed', () => {
  it('grows mostly one plant, with other plants and animals', () => {
    for (const tag of ['english', 'aws', 'go', 'databases', 'b1', 'verb']) {
      const all = grown({ tag })
      const kinds = all.filter(([kind]) => !ANIMALS.includes(kind))
      expect(kinds.length).toBeGreaterThanOrEqual(3)
      expect(kinds.length).toBeLessThanOrEqual(4)
      expect(kinds[0][1]).toBeGreaterThan(60)
      expect(SPECIES).toContain(kinds[0][0])
      for (const list of [OTHERS, ANIMALS]) expect(all.filter(([kind]) => list.includes(kind)).length).toBeGreaterThan(0)
    }
  })
  it('keeps the plant of a tempo', () => {
    expect(many.map((t) => flowerOf({ tag: 'english' }, t))).toEqual(many.map((t) => flowerOf({ tag: 'english' }, t)))
  })
  it('grows everything where there is no topic', () => {
    expect(grown({ tag: null })).toHaveLength(KINDS.length)
    for (const kind of SPECIES) expect(LOOK[kind]).toHaveLength(4)
  })
  it('shares the animals out evenly, and each tempo keeps its own', () => {
    const list = Array.from({ length: 400 }, (_, i) => ({ id: `new${i}` }))
    const kinds = () => list.map((t) => flowerOf({ tag: 'go' }, t)).filter((kind) => ANIMALS.includes(kind))
    const first = kinds()
    const uses = ANIMALS.map((kind) => first.filter((k) => k === kind).length)
    expect(Math.min(...uses)).toBeGreaterThan(0)
    expect(kinds()).toEqual(first)
  })
  it('sculpts every animal, bigger when better known, standing on the ground', () => {
    for (const kind of ANIMALS) {
      const tall = [1, 2, 3, 4, 5].map((level) => {
        const g = animalGeometry(kind, level, level % 3)
        for (const name of ['position', 'normal', 'color']) expect(g.attributes[name].array.every(Number.isFinite)).toBe(true)
        expect(Math.max(...g.index.array)).toBeLessThan(g.attributes.position.count)
        expect(g.morphAttributes.position[0].array.some((v) => v) || kind === 'rabbit').toBe(true)
        expect(Math.abs(g.boundingBox.min.y)).toBeLessThan(0.05)
        return g.boundingBox.max.y
      })
      expect(tall).toEqual([...tall].sort((a, b) => a - b))
      expect(tall[4] / tall[0]).toBeGreaterThan(3)
    }
  })
})
