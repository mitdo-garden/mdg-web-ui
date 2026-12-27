/**
 * The land around the beds: rolling ground with an uneven edge, and a belt of
 * mixed woodland. Everything is worked out from the garden's size, so the same
 * garden always gets the same trees.
 */
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { ball, fern, grassTuft, mapleLeaf, ovalLeaf, paint, rand, shrub, stone, sunflower } from './shapes3d.js'

const smooth = (a, b, v) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k) }
const wave = (x, z) => (Math.sin(x * 0.33 + 1.3) * Math.cos(z * 0.29 - 0.6) + Math.sin(x * 0.13 - z * 0.17 + 2.1)) / 2

/** `inner`: flat ground for the beds. `scale`: larger gardens get larger trees. */
export function landFor(inner, season) {
  const scale = Math.min(1.5, Math.max(1, inner / 14))
  const outer = inner + 5.5 + 2.5 * scale
  const edge = (turn) => outer * (1 + Math.sin(turn * 3 + 0.7) * 0.022 + Math.sin(turn * 7 + 2) * 0.014)
  // The cabin stands just outside the path, facing the beds.
  const cabin = -(inner + 1.3 + 3.1 * scale)
  // In summer there is a pond beside it.
  const far = inner + 1.9 + 1.9 * scale
  const pond = season === 'summer' ? { x: far * 0.5, z: far * -0.866, r: 1.75 * scale } : null
  const toPond = (x, z) => (pond ? Math.hypot(x - pond.x, z - pond.z) - pond.r : Infinity)
  /** Ground already in use by the cabin or the pond. */
  const taken = (x, z, room) => toPond(x, z) < room + 0.2
    || (Math.abs(x) < 2.3 * scale + room && z > cabin - 1.6 * scale - room && z < cabin + 3 * scale + room)
  /** Height of the ground: flat for the beds, path and cabin, gentle knolls under the trees. */
  const height = (x, z) => {
    const d = Math.hypot(x, z)
    if (d < inner + 1.6) return 0
    const house = Math.min(1, Math.max(Math.abs(x) - 2.4 * scale, Math.abs(z - cabin) - 2.2 * scale, 0) / 2)
    const rim = 1 - smooth(edge(Math.atan2(z, x)) - 1.6, edge(Math.atan2(z, x)), d)
    const shore = pond ? smooth(1, 2.8, toPond(x, z)) : 1
    return smooth(inner + 1.6, inner + 5, d) * house * shore * rim * (0.5 + wave(x, z) * 0.45) * scale
  }
  return { inner, outer, scale, edge, cabin, pond, taken, height }
}

export function groundGeometry(land, look) {
  const turns = 120
  const { inner, outer, edge, height } = land
  const rings = [0, 0.25, 0.5, 0.72, 0.9].map((k) => ({ at: () => inner * k }))
  for (let i = 0; i <= 9; i++) rings.push({ at: (turn) => inner + 0.6 + (edge(turn) - inner - 0.6) * (i / 9) })
  // The turf rolls over the edge, then bare earth narrows below it.
  rings.push({ at: (t) => edge(t) * 1.004, y: -0.35, color: look.rim }, { at: (t) => edge(t) * 0.985, y: -0.85, color: look.soil })
  rings.push({ at: (t) => edge(t) * 0.86, y: -outer * 0.12, color: look.soil }, { at: (t) => edge(t) * 0.5, y: -outer * 0.3, color: look.soil })
  const points = []
  const colors = []
  const faces = []
  const grass = new THREE.Color(look.grass)
  const deep = new THREE.Color(look.rim)
  // Where the woodland floor has its own colour, the lawn needs another for its patches.
  const patch = look.patch && new THREE.Color(look.patch)
  rings.forEach((ring, i) => {
    for (let j = 0; j < turns; j++) {
      const turn = (j / turns) * Math.PI * 2
      const d = ring.at(turn)
      const x = Math.cos(turn) * d
      const z = Math.sin(turn) * d
      points.push(x, ring.y ?? height(x, z), z)
      const wood = smooth(inner + 1, inner + 5, d)
      const c = ring.color ? new THREE.Color(ring.color)
        : patch ? grass.clone().lerp(patch, 0.4 + wave(x * 2, z * 2) * 0.4).lerp(deep, wood * (0.7 + wave(z, x) * 0.3))
        : grass.clone().lerp(deep, Math.min(1, 0.14 + wave(x * 2, z * 2) * 0.14 + wood * (0.5 + wave(z, x) * 0.35)))
      colors.push(c.r, c.g, c.b)
      if (i) {
        const a = (i - 1) * turns + j
        const b = (i - 1) * turns + ((j + 1) % turns)
        faces.push(a, b, a + turns, b, b + turns, a + turns)
      }
    }
  })
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  g.setIndex(faces)
  g.computeVertexNormals()
  return g
}

/* ---------- trees ---------- */

/** Colour a shape from `low` at its foot to `high` at its top, as light falls through leaves. */
function shade(geometry, low, high) {
  const g = paint(geometry, low)
  const { position, color } = g.attributes
  g.computeBoundingBox()
  const { min, max } = g.boundingBox
  const from = new THREE.Color(low)
  const to = new THREE.Color(high)
  for (let i = 0; i < position.count; i++) {
    const c = from.clone().lerp(to, smooth(0.05, 0.95, (position.getY(i) - min.y) / (max.y - min.y)))
    color.setXYZ(i, c.r, c.g, c.b)
  }
  return g
}

/** Uneven clump of leaves. Shared corners move together, so it stays closed. */
function clump(key, r, x, y, z, squash = 0.85) {
  const g = new THREE.IcosahedronGeometry(r, 1)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const at = [p.getX(i), p.getY(i), p.getZ(i)]
    const k = 0.86 + rand(key + at.map((v) => Math.round((v / r) * 50) + 0).join()) * 0.28
    p.setXYZ(i, at[0] * k, at[1] * k * squash, at[2] * k)
  }
  return g.translate(x, y, z)
}

/** A branch or trunk between two points. */
function limb(from, to, r1, r2, color) {
  const a = new THREE.Vector3(...from)
  const b = new THREE.Vector3(...to)
  const dir = b.clone().sub(a)
  const g = new THREE.CylinderGeometry(r2, r1, dir.length(), 6)
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()))
  return paint(g.translate(...a.add(b).multiplyScalar(0.5).toArray()), color)
}

/** Bare winter boughs with snow lying on them, in the shape the leaves would take. */
function boughs(key, clumps, look) {
  return clumps.flatMap(([r, x, y, z], i) => {
    const tip = [x, y + r * 0.35, z]
    const parts = [limb([x * 0.2, Math.max(0.8, y - r * 1.5), z * 0.2], tip, 0.05, 0.022, look.trunk)]
    for (let j = 0; j < 3; j++) {
      const a = j * 2.1 + rand(`${key}w${i}`) * 6
      const end = [x + Math.cos(a) * r * 0.85, y + r * (0.35 + rand(`${key}h${i}${j}`) * 0.5), z + Math.sin(a) * r * 0.85]
      parts.push(limb([x * 0.7, y - r * 0.35, z * 0.7], end, 0.028, 0.01, look.trunk))
      parts.push(paint(clump(`${key}s${i}${j}`, r * 0.2, end[0] * 0.95, end[1], end[2] * 0.95, 0.5), look.snow))
    }
    parts.push(paint(clump(`${key}c${i}`, r * 0.36, tip[0], tip[1], tip[2], 0.45), look.snow))
    return parts
  })
}

/** One broad crown: clumps around a heart, the colour running over the whole crown. */
function crown(key, clumps, [low, high], look) {
  if (look.season === 'winter') return mergeGeometries(boughs(key, clumps, look))
  const g = mergeGeometries(clumps.map(([r, x, y, z, squash], i) => clump(`${key}${i}`, r, x, y, z, squash)))
  return shade(g, low, high)
}

const TREES = {
  oak(key, look) {
    const lean = (rand(`${key}l`) - 0.5) * 0.3
    const parts = [
      paint(new THREE.CylinderGeometry(0.15, 0.27, 0.35, 7).translate(0, 0.12, 0), look.trunk),
      limb([0, 0, 0], [lean, 1.35, 0], 0.17, 0.12, look.trunk),
    ]
    const clumps = [[0.82, lean, 2.2, 0, 0.9], [0.55, lean + 0.1, 2.85, 0.05]]
    for (let i = 0; i < 5; i++) {
      const a = i * 1.257 + rand(key) * 3
      const reach = 0.72 + rand(`${key}r${i}`) * 0.25
      const y = 1.62 + rand(`${key}y${i}`) * 0.65
      clumps.push([0.5 + rand(`${key}s${i}`) * 0.18, lean + Math.cos(a) * reach, y, Math.sin(a) * reach])
      if (i % 2) parts.push(limb([lean * 0.7, 0.95, 0], [lean + Math.cos(a) * reach * 0.8, y - 0.1, Math.sin(a) * reach * 0.8], 0.08, 0.04, look.trunk))
    }
    // In autumn some oaks are only starting to turn.
    return [...parts, crown(key, clumps, look.turning && key.endsWith('2') ? look.turning : look.oak, look)]
  },
  birch(key, look) {
    const lean = (rand(`${key}l`) - 0.5) * 0.5
    const at = (y) => [lean * (y / 2.6) ** 1.5, y, 0]
    const parts = [limb(at(0), at(1.3), 0.09, 0.07, look.bark), limb(at(1.3), at(2.6), 0.07, 0.035, look.bark)]
    for (const y of [0.35, 0.72, 1.05, 1.4]) parts.push(paint(new THREE.CylinderGeometry(0.09, 0.093, 0.045, 6).translate(...at(y)), look.trunk))
    const clumps = [[0.4, lean * 1.1, 3.1, 0, 1.1]]
    for (let i = 0; i < 6; i++) {
      const a = i * 2.4 + rand(key) * 3
      const y = 1.6 + i * 0.22
      const reach = 0.42 - i * 0.035
      clumps.push([0.42 - i * 0.02, at(y)[0] + Math.cos(a) * reach, y, Math.sin(a) * reach, 1])
    }
    return [...parts, crown(key, clumps, look.birch, look)]
  },
  pine(key, look) {
    const parts = [limb([0, 0, 0], [0, 1.2, 0], 0.15, 0.1, look.trunk)]
    const tiers = 6
    for (let t = 0; t < tiers; t++) {
      const k = t / (tiers - 1)
      const r = 1.02 * (1 - k) + 0.24
      const g = new THREE.ConeGeometry(r, 0.95 - k * 0.2, 12, 1, true)
      const p = g.attributes.position
      // Every other point of the skirt hangs lower and further out, like boughs.
      for (let i = 0; i < p.count; i++) {
        if (p.getY(i) > 0) continue
        const bough = Math.round(((Math.atan2(p.getZ(i), p.getX(i)) + Math.PI * 2) / (Math.PI * 2)) * 12) % 12
        const out = (bough % 2 ? 0.74 : 1.04) + rand(`${key}${t}${bough}`) * 0.14
        p.setXYZ(i, p.getX(i) * out, p.getY(i) - (bough % 2 ? -0.1 : 0.06), p.getZ(i) * out)
      }
      parts.push(shade(g.rotateY(rand(`${key}t${t}`) * 6).translate(0, 1 + t * 0.47, 0), look.pine[0], look.pine[1]))
    }
    return parts
  },
  poplar(key, look) {
    const clumps = [0.42, 0.52, 0.5, 0.42, 0.3].map((r, i) => [r, (rand(`${key}x${i}`) - 0.5) * 0.14, 1 + i * 0.68, (rand(`${key}z${i}`) - 0.5) * 0.14, 1.25])
    return [limb([0, 0, 0], [0, 1.2, 0], 0.12, 0.09, look.trunk), crown(key, clumps, look.poplar, look)]
  },
  /** Broad, layered crown on a forked trunk, with single leaves standing out of it. */
  maple(key, look) {
    const parts = [
      paint(new THREE.CylinderGeometry(0.17, 0.32, 0.4, 8).translate(0, 0.14, 0), look.trunk),
      limb([0, 0, 0], [0.04, 0.85, 0], 0.19, 0.15, look.trunk),
    ]
    const clumps = [[0.72, 0, 2.55, 0, 0.7], [0.5, 0.15, 2.98, 0.05, 0.7]]
    for (let i = 0; i < 9; i++) {
      const a = i * 0.698 + rand(key)
      const reach = i % 2 ? 1.12 : 0.82
      const y = (i % 2 ? 1.72 : 2.2) + rand(`${key}y${i}`) * 0.25
      clumps.push([0.5 + rand(`${key}s${i}`) * 0.14, Math.cos(a) * reach, y, Math.sin(a) * reach, 0.62])
      if (i % 2) parts.push(limb([0.04, 0.75, 0], [Math.cos(a) * reach * 0.85, y - 0.05, Math.sin(a) * reach * 0.85], 0.1, 0.045, look.trunk))
    }
    for (let i = 0; i < 130; i++) {
      const [r, x, y, z, squash] = clumps[i % clumps.length]
      const a = i * 2.4
      const up = rand(`${key}u${i}`) * 1.5 - 0.5
      const out = Math.sqrt(1 - up * up)
      parts.push(paint(mapleLeaf(0.1).rotateX(rand(`${key}p${i}`) * 1.6 - 0.8).rotateZ(rand(`${key}q${i}`) * 1.6 - 0.8)
        .translate(x + Math.cos(a) * out * r * 1.03, y + up * r * squash * 1.05, z + Math.sin(a) * out * r * 1.03), look.redLitter[i % 3]))
    }
    return [...parts, crown(key, clumps, look.maple, look)]
  },
  blossom(key, look) {
    const parts = [limb([0, 0, 0], [0.08, 0.8, 0], 0.13, 0.1, look.trunk)]
    const clumps = [[0.5, 0.05, 1.75, 0]]
    for (let i = 0; i < 5; i++) {
      const a = i * 1.257 + rand(key) * 3
      const y = 1.3 + rand(`${key}y${i}`) * 0.4
      clumps.push([0.36 + rand(`${key}s${i}`) * 0.12, Math.cos(a) * 0.58, y, Math.sin(a) * 0.58])
      if (i < 3) parts.push(limb([0.08, 0.7, 0], [Math.cos(a) * 0.5, y, Math.sin(a) * 0.5], 0.07, 0.035, look.trunk))
    }
    if (look.season === 'summer') {
      // One in three flowers now; on the others the blossom has set fruit.
      if (key.endsWith('0')) return [...parts, crown(key, clumps, look.myrtle, look)]
      for (let i = 0; i < 16; i++) {
        const [r, x, y, z] = clumps[i % clumps.length]
        const a = i * 2.4
        parts.push(paint(new THREE.IcosahedronGeometry(0.085, 1).translate(x + Math.cos(a) * r * 0.93, y - r * 0.15 + rand(`${key}f${i}`) * r * 0.5, z + Math.sin(a) * r * 0.93), look.fruit))
      }
    }
    return [...parts, crown(key, clumps, look.blossom, look)]
  },
}
const ROOM = { maple: 1.7, oak: 1.25, birch: 0.85, pine: 1.05, poplar: 0.7, blossom: 0.95 }
const VARIANTS = 3

/** Groves of one or two kinds with glades between them: low trees in front, tall ones behind. */
function placeTrees(land, look) {
  const { inner, scale, edge, height, taken } = land
  const spots = []
  if (look.season === 'autumn') {
    // One grand maple beside the cabin
    const size = 1.45 * scale
    const d = inner + 2 + 2.2 * scale
    spots.push({ kind: 'maple', x: d * 0.5, z: d * -0.866, y: height(d * 0.5, d * -0.866) - 0.05, size, room: ROOM.maple * size, turn: 0.6, variant: 0, tint: 1.06 })
  }
  const most = Math.min(170, Math.round(land.outer * 5))
  for (let i = 0; i < most * 14 && spots.length < most; i++) {
    const turn = rand(`ta${i}`) * Math.PI * 2 + rand(`tb${i}`) * 0.006
    const depth = rand(`td${i}`)
    const d = inner + 3 + depth * (edge(turn) - inner - 3.9)
    const x = Math.cos(turn) * d
    const z = Math.sin(turn) * d
    const grove = Math.sin(turn * 5 + 1) + Math.sin(turn * 11 + 4) * 0.6
    if (grove < -0.75 && depth < 0.8) continue
    const pick = rand(`tk${i}`)
    const zone = Math.sin(turn * 4 + 2.2) + Math.sin(turn * 9) * 0.4
    let kind = zone > 0.45 ? (pick < 0.86 ? 'pine' : 'birch') : zone > -0.4 ? (pick < 0.76 ? 'oak' : pick < 0.88 ? 'poplar' : 'birch') : (pick < 0.42 ? 'birch' : pick < 0.82 ? 'oak' : 'pine')
    if (depth < 0.3) kind = pick < 0.42 ? 'blossom' : pick < 0.7 ? 'oak' : pick < 0.88 ? 'pine' : 'birch'
    const size = scale * (0.62 + depth * 0.4 + rand(`ts${i}`) * 0.28)
    const room = ROOM[kind] * size
    if (taken(x, z, room + 0.3)) continue
    if (spots.some((s) => Math.hypot(s.x - x, s.z - z) < (s.room + room) * 0.78)) continue
    spots.push({ kind, x, z, y: height(x, z) - 0.05, size, room, turn: rand(`tr${i}`) * 6, variant: i % VARIANTS, tint: 0.88 + rand(`tt${i}`) * 0.22 })
  }
  return spots
}

/** The woodland. `clearView(camera)` lowers the trees that stand between the camera and the beds. */
export function woodland(land, look, material) {
  const group = new THREE.Group()
  const stands = []
  const spots = placeTrees(land, look)
  for (const kind of Object.keys(TREES)) {
    for (let v = 0; v < VARIANTS; v++) {
      const trees = spots.filter((s) => s.kind === kind && s.variant === v)
      if (!trees.length) continue
      const parts = TREES[kind](`${kind}${v}`, look)
      const mesh = new THREE.InstancedMesh(mergeGeometries(parts), material, trees.length)
      parts.forEach((g) => g.dispose())
      trees.forEach((t, i) => mesh.setColorAt(i, new THREE.Color(t.tint, t.tint, t.tint * 0.96)))
      mesh.castShadow = true
      mesh.receiveShadow = true
      mesh.frustumCulled = false
      group.add(mesh)
      stands.push({ mesh, trees })
    }
  }

  const place = new THREE.Object3D()
  let last = ''
  function clearView(camera) {
    const { x, z } = camera.position
    const away = Math.hypot(x, z)
    const outside = smooth(land.inner * 0.55, land.inner + 1, away)
    const key = `${(x / (away || 1)).toFixed(3)} ${(z / (away || 1)).toFixed(3)} ${outside.toFixed(2)}`
    if (key === last) return
    last = key
    for (const { mesh, trees } of stands) {
      trees.forEach((t, i) => {
        const facing = (t.x * x + t.z * z) / ((Math.hypot(t.x, t.z) * away) || 1)
        const stand = 1 - outside * smooth(0.18, 0.42, facing)
        place.position.set(t.x, t.y, t.z)
        place.rotation.y = t.turn
        place.scale.setScalar(Math.max(0.0001, t.size * stand))
        place.updateMatrix()
        mesh.setMatrixAt(i, place.matrix)
      })
      mesh.instanceMatrix.needsUpdate = true
    }
  }
  return { group, clearView, spots }
}

/** Water with a stony shore, reeds and water lilies. */
function pondParts({ x, z, r }, look, scale) {
  const round = (k, y, color) => paint(new THREE.CircleGeometry(r * k, 40).rotateX(-Math.PI / 2).translate(x, y, z), color)
  const parts = [round(1.04, 0.03, look.path), round(0.97, 0.05, look.shallow), round(0.8, 0.065, look.water)]
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * Math.PI * 2
    parts.push(stone((0.1 + rand(`po${i}`) * 0.09) * scale, look.stone[i % look.stone.length], `po${i}`, x + Math.cos(a) * r * 1.02, 0.05, z + Math.sin(a) * r * 1.02))
  }
  // Reeds at the back, so they do not hide the water
  for (let i = 0; i < 16; i++) {
    const a = -Math.PI * (0.2 + rand(`re${i}`) * 0.75)
    const k = r * (0.9 + rand(`rk${i}`) * 0.18)
    const h = (0.7 + rand(`rh${i}`) * 0.5) * scale
    const at = [x + Math.cos(a) * k, z + Math.sin(a) * k]
    parts.push(paint(new THREE.ConeGeometry(0.03 * scale, h, 4).translate(0, h / 2, 0).rotateZ((rand(`rt${i}`) - 0.5) * 0.3).translate(at[0], 0, at[1]), look.fern[i % 2]))
    if (i % 2) parts.push(paint(new THREE.CylinderGeometry(0.035 * scale, 0.035 * scale, 0.18 * scale, 6).translate(at[0], h * 0.86, at[1]), look.trunk))
  }
  for (let i = 0; i < 7; i++) {
    const a = i * 0.95 + 0.4
    const [px, pz] = [x + Math.cos(a) * r * 0.72, z + Math.sin(a) * r * 0.72]
    parts.push(paint(new THREE.CircleGeometry(0.17 * scale, 12, 0.3, 5.7).rotateX(-Math.PI / 2).rotateY(i).translate(px, 0.085, pz), look.fern[i % 2]))
    if (i % 2) {
      for (let j = 0; j < 6; j++) parts.push(paint(new THREE.SphereGeometry(0.5, 5, 4).scale(0.13 * scale, 0.03, 0.06 * scale).translate(0.06 * scale, 0, 0).rotateZ(0.6).rotateY(j * 1.05).translate(px, 0.1, pz), look.petal[1]))
      parts.push(ball(0.03 * scale, look.wild[0], px, 0.13, pz))
    }
  }
  return parts
}

/** Shrubs, ferns, rocks and wild flowers at the feet of the trees and in the glades. */
export function undergrowth(land, look, spots) {
  const { inner, outer, scale, edge, height, taken } = land
  const parts = []
  const drop = (made, x, z) => { const y = height(x, z); made.forEach((g) => parts.push(g.translate(0, y - 0.03, 0))) }
  const count = Math.min(150, Math.round(outer * 5))
  for (let i = 0; i < count; i++) {
    const turn = rand(`ua${i}`) * Math.PI * 2 + rand(`ub${i}`) * 0.006
    const d = inner + 2.3 + rand(`ud${i}`) * (edge(turn) - inner - 3)
    const x = Math.cos(turn) * d
    const z = Math.sin(turn) * d
    if (taken(x, z, 0.7)) continue
    const key = `u${i}`
    const shaded = spots.some((s) => Math.hypot(s.x - x, s.z - z) < s.room * 1.5)
    const what = rand(`uk${i}`)
    if (shaded) {
      if (what < 0.45) drop(shrub(look, key, x, z, (0.22 + rand(key) * 0.24) * scale), x, z)
      else if (what < 0.85) drop(fern(look, key, x, z, 0.42 * scale), x, z)
      else drop([stone(0.24 * scale, look.stone[i % look.stone.length], key, x, 0.08, z), stone(0.13 * scale, look.stone[(i + 1) % look.stone.length], `${key}b`, x + 0.32 * scale, 0.04, z + 0.12)], x, z)
    } else {
      if (look.season === 'winter') {
        // Windblown snow, with a few dry stems standing out of it
        const g = new THREE.SphereGeometry(0.5, 9, 6).scale((1.1 + what) * scale, 0.3 * scale, (0.8 + rand(key) * 0.5) * scale).rotateY(what * 6).translate(x, 0, z)
        drop([paint(g, look.snow)], x, z)
        if (i % 2) drop(grassTuft(look, key, x, z, 1.5 * scale), x, z)
        continue
      }
      if (look.season === 'summer' && what < 0.62) {
        if (what < 0.3) {
          for (let j = 0; j < 6; j++) {
            const fx = x + Math.cos(j * 2.4) * Math.sqrt(j + 0.3) * 0.34 * scale
            const fz = z + Math.sin(j * 2.4) * Math.sqrt(j + 0.3) * 0.34 * scale
            drop(sunflower(look, `${key}${j}`, fx, fz, (0.75 + rand(`${key}h${j}`) * 0.45) * scale, scale), fx, fz)
          }
        } else {
          // Lavender in two short rows
          for (let j = 0; j < 10; j++) {
            const fx = x + ((j % 5) - 2) * 0.32 * scale
            const fz = z + (j < 5 ? -0.24 : 0.24) * scale
            for (let k = 0; k < 6; k++) {
              const h = (0.3 + rand(`${key}${j}${k}`) * 0.14) * scale
              const turn = k * 1.05 + j
              drop([
                paint(new THREE.CylinderGeometry(0.008 * scale, 0.012 * scale, h, 3).translate(0, h / 2, 0).rotateZ(0.3).rotateY(turn).translate(fx, 0, fz), look.fern[1]),
                paint(new THREE.SphereGeometry(0.5, 5, 4).scale(0.065 * scale, 0.2 * scale, 0.065 * scale).translate(0, h, 0).rotateZ(0.3).rotateY(turn).translate(fx, 0, fz), look.lavender[k % 2]),
              ], fx, fz)
            }
          }
        }
        continue
      }
      if (look.season === 'autumn' && what < 0.5) {
        if (what < 0.17) {
          // Round hay bale
          const r = 0.42 * scale
          const turn = what * 30
          const lay = (g) => g.rotateX(Math.PI / 2).rotateY(turn).translate(x, r, z)
          drop([
            paint(lay(new THREE.CylinderGeometry(r, r, 0.62 * scale, 14)), look.hay[0]),
            paint(lay(new THREE.CylinderGeometry(r * 0.72, r * 0.72, 0.64 * scale, 12)), look.hay[1]),
            paint(lay(new THREE.CylinderGeometry(r * 0.38, r * 0.38, 0.66 * scale, 10)), look.hay[0]),
          ], x, z)
          continue
        }
        // A heap of raked leaves
        const made = [paint(new THREE.SphereGeometry(0.5, 9, 6).scale(0.95 * scale, 0.5 * scale, 0.85 * scale).translate(x, 0.02, z), look.litter[4])]
        for (let j = 0; j < 46; j++) {
          const a = j * 2.4
          const k = Math.sqrt((j + 0.5) / 46)
          made.push(paint(
            new THREE.CircleGeometry(0.085 * scale, 5).scale(1, 0.65, 1).rotateX(-Math.PI / 2 + (rand(`${key}q${j}`) - 0.5) * 1.3).rotateY(j)
              .translate(x + Math.cos(a) * k * 0.56 * scale, 0.05 + Math.sqrt(Math.max(0, 1 - k * k)) * 0.25 * scale, z + Math.sin(a) * k * 0.5 * scale),
            look.litter[j % look.litter.length],
          ))
        }
        drop(made, x, z)
        continue
      }
      if (look.season === 'autumn' && i % 2) {
        for (let j = 0; j < 5; j++) {
          const mx = x + Math.cos(j * 2.4) * (0.1 + j * 0.07) * scale
          const mz = z + Math.sin(j * 2.4) * (0.1 + j * 0.07) * scale
          const h = (0.1 + rand(`${key}m${j}`) * 0.1) * scale
          drop([
            paint(new THREE.CylinderGeometry(0.025 * scale, 0.035 * scale, h, 5).translate(mx, h / 2, mz), '#e9dcc4'),
            paint(new THREE.SphereGeometry(0.085 * scale, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2).translate(mx, h * 0.85, mz), look.wild[i % 4 === 1 ? 0 : 1]),
          ], mx, mz)
        }
        continue
      }
      // A drift of one flower, thinner towards its edge.
      const petal = look.wild[Math.floor(what * look.wild.length)]
      for (let j = 0; j < 9; j++) {
        const a = j * 2.4 + what * 6
        const out = Math.sqrt(j + 0.4) * 0.3 * scale
        const fx = x + Math.cos(a) * out
        const fz = z + Math.sin(a) * out
        const h = (0.2 + rand(`${key}h${j}`) * 0.16) * scale
        drop([
          paint(new THREE.ConeGeometry(0.018 * scale, h, 3).translate(fx, h / 2, fz), look.blade[0]),
          paint(new THREE.OctahedronGeometry(0.065 * scale).scale(1, 0.7, 1).translate(fx, h, fz), petal),
        ], fx, fz)
      }
      if (i % 2) drop(grassTuft(look, key, x, z, 1.2 * scale), x, z)
    }
  }
  if (land.pond) parts.push(...pondParts(land.pond, look, scale))
  if (look.litter) {
    // Fallen leaves: most lie under the tree they came from, a few have blown over the lawn
    const leafy = spots.filter((s) => s.kind !== 'pine')
    for (let i = 0; i < Math.min(1300, Math.round(outer * 40)); i++) {
      const turn = rand(`fa${i}`) * Math.PI * 2 + rand(`fb${i}`) * 0.006
      // The grand maple stands in a carpet of its own.
      const tree = i % 8 && (i % 9 === 1 ? leafy[0] : leafy[i % leafy.length])
      const d = tree ? Math.sqrt(rand(`fd${i}`)) * tree.room * 1.7 : (0.12 + 0.8 * Math.sqrt(rand(`fd${i}`))) * edge(turn)
      const x = (tree ? tree.x : 0) + Math.cos(turn) * d
      const z = (tree ? tree.z : 0) + Math.sin(turn) * d
      if (taken(x, z, -0.4) || Math.hypot(x, z) > edge(Math.atan2(z, x)) - 0.3) continue
      const size = (0.08 + rand(`fs${i}`) * 0.05) * scale
      const red = tree && (tree.kind === 'maple' || tree.kind === 'blossom' || (tree.kind === 'oak' && tree.variant < 2))
      const colors = red ? look.redLitter : look.litter
      parts.push(paint(
        (red ? mapleLeaf(size * 1.15) : ovalLeaf(size * 1.15)).rotateX((rand(`fx${i}`) - 0.5) * 0.7).rotateY(i).translate(x, height(x, z) + 0.05, z),
        colors[i % colors.length],
      ))
    }
  }
  return parts
}
