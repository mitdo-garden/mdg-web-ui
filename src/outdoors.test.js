import { describe, expect, it } from 'vitest'
import { createHerd, onLawn, placeOutside, radiusFor } from './outdoors3d.js'

const plots = [{ x: -4, z: 0, w: 6, d: 4, bed: { key: 'a' } }, { x: 4, z: 0, w: 6, d: 4, bed: { key: 'b' } }]
const list = Array.from({ length: 24 }, (_, i) => ({ id: `t${i}`, bed: i % 2 ? 'a' : 'b' }))
const radius = radiusFor(plots, 7.5, list.length)

describe('the lawn', () => {
  it('has room for everything outside the beds', () => {
    const places = [...placeOutside(list, plots, radius).values()]
    expect(radiusFor(plots, 7.5, 0)).toBe(7.5)
    for (const p of places) {
      expect(onLawn(plots, p.x, p.z, 1.3)).toBe(true)
      expect(Math.min(...places.filter((o) => o !== p).map((o) => Math.hypot(o.x - p.x, o.z - p.z)))).toBeGreaterThan(0.9)
    }
  })
  it('lets the animals run, never through a bed or a thing, and stops the one pointed at', () => {
    const places = placeOutside(list, plots, radius)
    const things = list.slice(12).map((t) => places.get(t.id))
    const beasts = list.slice(0, 12).map((t, i) => ({ id: t.id, kind: ['fox', 'rabbit', 'sheep'][i % 3], ...places.get(t.id), home: places.get(t.id), facing: 0, slow: i % 4 === 0 }))
    const step = createHerd(beasts, { plots, things, radius })
    const gone = beasts.map(() => 0)
    for (let i = 0; i < 3000; i++) {
      const held = i > 2000 ? beasts[0].id : null
      const before = beasts.map((b) => [b.x, b.z])
      step(1 / 30, held, 1)
      beasts.forEach((b, k) => {
        gone[k] += Math.hypot(b.x - before[k][0], b.z - before[k][1])
        if (!onLawn(plots, b.x, b.z, 0.9) || Math.hypot(b.x, b.z) > radius) throw new Error(`${b.id} left the lawn`)
        if (things.some((o) => Math.hypot(o.x - b.x, o.z - b.z) < 0.8)) throw new Error(`${b.id} ran into something`)
      })
      if (held) expect([beasts[0].x, beasts[0].z]).toEqual(before[0])
    }
    expect(Math.min(...gone)).toBeGreaterThan(5) // every one of them, also the slow ones
    expect(Math.cos(beasts[0].facing - 1)).toBeCloseTo(1)
  })
})
