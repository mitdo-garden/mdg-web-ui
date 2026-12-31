import { describe, expect, it } from 'vitest'
import { flowerOf, groupBeds, shareKinds } from './beds.js'
import { KINDS, LOOK, SPECIES } from './components/Plant.jsx'
import { ANIMALS, animalGeometry } from './animals3d.js'

const garden = (name, topics, count) => groupBeds(Array.from({ length: count }, (_, i) => (
  { id: `${name}${i}`, confidence: (i % 5) + 1, due: Date.now() + 1e9, tags: topics ? [`${name}-${i % topics}`] : [] })))
const kindsIn = (beds) => beds.flatMap((bed) => bed.tempos.map((t) => flowerOf(bed, t)))
const missing = (beds, list) => { const kinds = kindsIn(beds); return list.filter((kind) => !kinds.includes(kind)) }

describe('what a tempo is', () => {
  it('shows every plant and every animal, whatever the topics', () => {
    for (const topics of [0, 1, 2, 5, 9]) {
      for (const count of [40, 71, 300]) {
        const beds = garden(`a${topics}-${count}-`, topics, count)
        shareKinds(beds)
        expect(missing(beds, KINDS)).toEqual([])
      }
    }
  })
  it('shows all 16 plants from exactly 16 plants on, and no plant twice before', () => {
    for (let count = 1; count < 45; count++) {
      const beds = garden(`b${count}-`, 1, count)
      shareKinds(beds)
      const plants = kindsIn(beds).filter((kind) => SPECIES.includes(kind))
      expect(new Set(plants).size).toBe(Math.min(plants.length, SPECIES.length))
    }
  })
  it('fills the gap after deletes, and changes nothing else', () => {
    const beds = garden('c', 3, 60)
    shareKinds(beds)
    const before = new Map(beds.flatMap((bed) => bed.tempos.map((t) => [t.id, flowerOf(bed, t)])))
    const gone = ['rose', 'cactus', 'rabbit']
    const left = groupBeds(beds.flatMap((bed) => bed.tempos).filter((t) => !gone.includes(before.get(t.id))))
    shareKinds(left)
    expect(missing(left, KINDS)).toEqual([])
    const changed = left.flatMap((bed) => bed.tempos.filter((t) => flowerOf(bed, t) !== before.get(t.id)))
    expect(changed).toHaveLength(3)
  })
  it('keeps the kind of a tempo, also when others are added', () => {
    const list = garden('d', 4, 50)
    shareKinds(list)
    const before = new Map(list.flatMap((bed) => bed.tempos.map((t) => [t.id, flowerOf(bed, t)])))
    const more = garden('d', 4, 90)
    shareKinds(more)
    for (const bed of more) for (const t of bed.tempos) if (before.has(t.id)) expect(flowerOf(bed, t)).toBe(before.get(t.id))
  })
  it('gives a topic its own plant most often', () => {
    const beds = garden('e', 1, 90)
    shareKinds(beds)
    const [most, next] = SPECIES.map((kind) => kindsIn(beds).filter((k) => k === kind).length).sort((a, b) => b - a)
    expect(most).toBeGreaterThan(next * 2)
    for (const kind of SPECIES) expect(LOOK[kind]).toHaveLength(4)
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
