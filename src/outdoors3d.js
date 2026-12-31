/** The lawn around the beds: where the tempos that are not plants stand, and how the animals run about. */
import { rand } from './shapes3d.js'

const TAU = Math.PI * 2
const PACE = { chicken: 1.3, duck: 1, rabbit: 2.3, cat: 1.9, sheep: 1.1, fox: 2.2 }
const LEASH = 5 // how far an animal goes from its place

/** Is there grass at this point, at least `room` away from every bed? */
export const onLawn = (plots, x, z, room) => plots.every((p) => Math.abs(x - p.x) > p.w / 2 + room || Math.abs(z - p.z) > p.d / 2 + room)

/** The radius the garden needs, so that `count` animals and things have room beside the beds. */
export function radiusFor(plots, radius, count) {
  if (!count) return radius
  let r = Math.max(5, radius)
  for (; r < radius + 14; r += 0.5) {
    let free = 0
    for (let x = -r; x <= r; x += 0.8) for (let z = -r; z <= r; z += 0.8) if (Math.hypot(x, z) < r - 0.3 && onLawn(plots, x, z, 1.35)) free += 0.64
    if (free > count * 3.8) break
  }
  return r
}

/** A place on the lawn for each of `list` ([{ id, bed }]), apart from each other and near their bed. */
export function placeOutside(list, plots, radius) {
  const places = new Map()
  for (const { id, bed } of [...list].sort((a, b) => (a.id < b.id ? -1 : 1))) {
    const own = plots.find((p) => p.bed.key === bed)
    let best = null
    let score = -Infinity
    for (let i = 0; i < 60; i++) {
      const a = rand(`${id}a${i}`) * TAU
      const d = Math.sqrt(rand(`${id}d${i}`)) * (radius - 0.3)
      const [x, z] = [Math.cos(a) * d, Math.sin(a) * d]
      const near = Math.min(2.4, ...[...places.values()].map((o) => Math.hypot(o.x - x, o.z - z)))
      // Nothing free at all: better on the edge of a bed than nowhere.
      const s = near * 2 - (own ? Math.hypot(own.x - x, own.z - z) * 0.12 : 0) + z * 0.03 - (onLawn(plots, x, z, 1.35) ? 0 : 50)
      if (s > score) { score = s; best = { x, z } }
    }
    places.set(id, best)
  }
  return places
}

/**
 * The animals. Each runs to a spot nearby, looks round for a moment, and runs on; `slow` ones are due and walk.
 * `beasts`: [{ id, kind, slow, x, z, facing, home: { x, z } }], changed in place. `things`: places to keep away from.
 */
export function createHerd(beasts, { plots, things, radius }) {
  for (const b of beasts) Object.assign(b, { rest: rand(b.id) * 0.6, goal: null, stride: rand(b.id) * 6, hop: 0 })

  function clearWay(b, x, z) {
    if (Math.hypot(x, z) > radius - 0.2) return false
    if (beasts.some((o) => o !== b && Math.hypot((o.goal || o).x - x, (o.goal || o).z - z) < 1.1)) return false
    const steps = Math.ceil(Math.hypot(x - b.x, z - b.z) / 0.25)
    for (let i = 1; i <= steps; i++) {
      const [px, pz] = [b.x + ((x - b.x) * i) / steps, b.z + ((z - b.z) * i) / steps]
      if (!onLawn(plots, px, pz, 0.95) || things.some((o) => Math.hypot(o.x - px, o.z - pz) < 0.95)) return false
    }
    return true
  }

  function choose(b) {
    for (let i = 0; i < 10; i++) {
      const a = Math.random() * TAU
      const d = 1.2 + Math.random() * 3.6
      const [x, z] = [b.x + Math.cos(a) * d, b.z + Math.sin(a) * d]
      if (Math.hypot(x - b.home.x, z - b.home.z) < LEASH && clearWay(b, x, z)) return { x, z }
    }
    return null
  }

  const turn = (b, to, k) => { b.facing += Math.atan2(Math.sin(to - b.facing), Math.cos(to - b.facing)) * Math.min(1, k) }

  /** `held` is the animal being pointed at: it stops and looks at the camera, in direction `eye`. */
  return function step(dt, held, eye) {
    for (const b of beasts) {
      if (b.id === held) { b.goal = null; b.rest = 0.8; b.hop = 0; turn(b, eye, dt * 6); continue }
      if (!b.goal) {
        b.hop = 0
        b.rest -= dt
        if (b.rest > 0) continue
        b.goal = choose(b)
        if (!b.goal) { b.rest = 0.2; continue }
      }
      const [dx, dz] = [b.goal.x - b.x, b.goal.z - b.z]
      const left = Math.hypot(dx, dz)
      const pace = b.slow ? 0.55 : 1
      const go = Math.min(left, PACE[b.kind] * pace * dt)
      if (left > 0.01) {
        turn(b, Math.atan2(dx, dz), dt * 9)
        b.x += (dx / left) * go
        b.z += (dz / left) * go
      }
      b.stride += dt * pace * (b.kind === 'rabbit' ? 8 : 11)
      b.hop = b.kind === 'rabbit' ? 1 : 0.35
      if (left - go < 0.02) { b.goal = null; b.rest = 0.3 + Math.random() * 1.2 }
    }
  }
}
