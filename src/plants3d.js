/** The plants of the 3D garden: one merged geometry per kind, confidence, thirst and variant. */
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { LOOK, STRAW, greensFor, mix } from './components/Plant.jsx'
import { ANIMALS, shapesOf } from './creatures.js'
import { ball, blade, paint } from './shapes3d.js'

/** Far apart on purpose: what you know well should stand out from what you do not. */
const HEIGHT = [0.24, 0.5, 0.92, 1.38, 1.95]
const UP = new THREE.Vector3(0, 1, 0)
const DRY = [0, 0.28, 0.62]
const TAU = Math.PI * 2

function petals(n, len, width, color, tilt, start = 0, inner = 0) {
  return Array.from({ length: n }, (_, i) => {
    const g = new THREE.SphereGeometry(0.5, 7, 5).scale(len, 0.05, width).translate(len / 2, 0, 0).rotateZ(tilt).translate(inner, 0, 0)
    return paint(g.rotateY(start + (i / n) * TAU), color)
  })
}

/** Points spread evenly over a ball: [x, y, z] of length 1. */
const spread = (n) => Array.from({ length: n }, (_, i) => {
  const y = 1 - ((i + 0.5) / n) * 2
  const r = Math.sqrt(1 - y * y)
  return [Math.cos(i * 2.4) * r, y, Math.sin(i * 2.4) * r]
})

/** Flower at the origin, opening upwards. */
function bloom(kind, [petal, shade, core]) {
  switch (kind) {
    case 'poppy':
      return [...petals(5, 0.3, 0.3, petal, 0.55), ...petals(5, 0.24, 0.24, shade, 0.85, 0.6), ball(0.08, core, 0, 0.06)]
    case 'sunflower':
      return [...petals(15, 0.26, 0.1, petal, 0.18, 0, 0.13), ...petals(15, 0.25, 0.1, shade, 0.02, 0.2, 0.13), paint(new THREE.CylinderGeometry(0.17, 0.14, 0.09, 14), core)]
    case 'daisy':
      return [...petals(12, 0.25, 0.09, petal, 0.15, 0, 0.06), ball(0.1, core, 0, 0.03, 0, 0.6)]
    case 'marigold':
      return [...petals(11, 0.24, 0.15, shade, 0.2), ...petals(9, 0.2, 0.14, petal, 0.65, 0.3), ...petals(6, 0.15, 0.1, petal, 1.1, 0.1), ball(0.06, core, 0, 0.09)]
    case 'tulip':
      return [...petals(3, 0.4, 0.27, shade, 1.32, 0, 0.05), ...petals(3, 0.42, 0.27, petal, 1.24, Math.PI / 3, 0.06), ball(0.1, petal, 0, 0.04)]
    case 'rose':
      return [...petals(5, 0.27, 0.26, shade, 0.4), ...petals(5, 0.24, 0.24, petal, 0.85, 0.6), ...petals(4, 0.21, 0.19, shade, 1.2, 0.2), ball(0.085, petal, 0, 0.13, 0, 1.2)]
    case 'lily':
      return [
        ...petals(3, 0.42, 0.15, shade, 0.5), ...petals(3, 0.42, 0.17, petal, 0.55, Math.PI / 3),
        ...Array.from({ length: 5 }, (_, i) => ball(0.026, core, Math.cos((i / 5) * TAU) * 0.09, 0.24, Math.sin((i / 5) * TAU) * 0.09)),
      ]
    case 'hydrangea':
      return [ball(0.23, shade, 0, 0.14, 0, 0.85), ...spread(38).map(([x, y, z], i) => paint(new THREE.OctahedronGeometry(0.068).translate(x * 0.24, 0.14 + y * 0.21, z * 0.24), [petal, shade, petal, core][i % 4]))]
    case 'allium':
      return [ball(0.2, shade, 0, 0.18), ...spread(34).map(([x, y, z], i) => paint(new THREE.IcosahedronGeometry(0.052).translate(x * 0.25, 0.18 + y * 0.25, z * 0.25), i % 4 ? petal : core))]
    case 'lavender':
      return Array.from({ length: 24 }, (_, i) => {
        const a = i * 2.1
        const k = i / 24
        return paint(new THREE.OctahedronGeometry(0.075 * (1 - k * 0.45)).translate(Math.cos(a) * 0.075 * (1 - k * 0.6), k * 0.6 - 0.12, Math.sin(a) * 0.075 * (1 - k * 0.6)), i % 2 ? petal : shade)
      })
    case 'foxglove':
      return Array.from({ length: 15 }, (_, i) => {
        const a = i * 2.3
        const k = i / 15
        const s = 1 - k * 0.62
        // Open bells that look outwards and a little down, the smallest on top.
        return [
          paint(new THREE.ConeGeometry(0.085 * s, 0.2 * s, 7).rotateZ(1.95).translate(0.12 * s, 0, 0).rotateY(a).translate(0, k * 0.78 - 0.24, 0), i % 3 ? petal : shade),
          ball(0.036 * s, core, 0.2 * s * Math.cos(a), k * 0.78 - 0.275, -0.2 * s * Math.sin(a)),
        ]
      }).flat()
    default: // bluebell
      return Array.from({ length: 9 }, (_, i) => {
        const a = i * 2.3
        const k = i / 9
        const r = 0.16 * (1 - k * 0.55)
        return paint(new THREE.ConeGeometry(0.085 * (1 - k * 0.4), 0.17 * (1 - k * 0.3), 6).translate(Math.cos(a) * r, k * 0.62 - 0.14, Math.sin(a) * r), i % 2 ? petal : shade)
      })
  }
}

const bud = (c, green) => [ball(0.1, c[0], 0, 0.1, 0, 1.6), ball(0.105, green, 0, 0.02, 0, 0.9)]

function stalk({ h, lean, turn, kind, c, green, leaves, head, droop }) {
  const out = []
  const dir = new THREE.Vector3(Math.cos(turn), 0, Math.sin(turn))
  const at = (side, y) => dir.clone().multiplyScalar(side).setY(y)
  const curve = droop
    ? new THREE.CubicBezierCurve3(at(0, 0), at(0, h * 0.8), at(lean + h * 0.12, h * 1.12), at(lean + h * 0.32, h * 0.62))
    : new THREE.QuadraticBezierCurve3(at(0, 0), at(0, h * 0.6), at(lean, h))
  out.push(paint(new THREE.TubeGeometry(curve, 9, h > 0.8 ? 0.032 : 0.022, 5), green[1]))
  const shape = LOOK[kind][3]
  for (let i = 0; i < leaves; i++) {
    const k = 0.1 + (i / leaves) * 0.6
    const p = curve.getPoint(k * (droop ? 0.6 : 1))
    const len = (0.2 + h * 0.2) * (1 - k * 0.4) * (shape === 'blade' ? 1.35 : 1)
    const wide = len * { blade: 0.24, round: 0.75, feather: 0.42, broad: 0.55 }[shape]
    const tilt = droop ? -0.5 : shape === 'blade' ? 0.95 : 0.4
    out.push(blade(len, wide, green[i % 2], tilt, turn + i * 2.4).translate(p.x, p.y, p.z))
  }
  if (head) {
    const tip = curve.getPoint(1)
    const facing = droop ? curve.getTangent(1) : at(lean * 0.6, 1).add(new THREE.Vector3(0, 0, 0.55)).normalize()
    const m = new THREE.Matrix4().compose(tip, new THREE.Quaternion().setFromUnitVectors(UP, facing.normalize()), new THREE.Vector3(1, 1, 1).multiplyScalar(head.size))
    for (const g of head.open ? bloom(kind, c) : bud(c, green[0])) out.push(g.applyMatrix4(m))
  }
  return out
}

/* ---------- plants that are not a flower on a stem ---------- */

/** Bend a stiff plant over, more towards its top. */
function wilt(parts) {
  for (const g of parts) {
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const y = Math.max(0, p.getY(i))
      p.setX(i, p.getX(i) + y * y * 0.22)
      p.setY(i, p.getY(i) * 0.84)
    }
  }
  return parts
}

function cactus({ level, c, green }) {
  const parts = []
  const column = (r, h, x, y, z) => {
    parts.push(paint(new THREE.CapsuleGeometry(r, Math.max(0.01, h - r * 2), 3, 9).translate(x, y + h / 2, z), green[0]))
    // Rows of light spines
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + 0.3
      for (let k = r; k < h - r * 0.6; k += 0.15) parts.push(paint(new THREE.TetrahedronGeometry(0.018).translate(x + Math.cos(a) * r, y + k, z + Math.sin(a) * r), '#f3efd6'))
    }
  }
  const crown = (x, y, z, size) => {
    const head = level === 5
      ? [...petals(8, 0.2, 0.09, c[1], 0.45), ...petals(6, 0.16, 0.08, c[0], 0.95, 0.3), ball(0.05, c[2], 0, 0.07)]
      : [ball(0.06, c[0], 0, 0.05, 0, 1.5)]
    head.forEach((g) => parts.push(g.scale(size, size, size).translate(x, y, z)))
  }
  const h = [0.22, 0.42, 0.8, 1.1, 1.5][level - 1]
  const r = [0.1, 0.16, 0.19, 0.21, 0.25][level - 1]
  column(r, h, 0, 0, 0)
  if (level >= 3) crown(0, h - 0.02, 0, level === 5 ? 1.35 : 1)
  for (const [side, from, up] of [[1, 0.42, 0.5], [-1, 0.3, 0.46], [0.35, 0.6, 0.3]].slice(0, Math.max(0, level - 2))) {
    const reach = side * r * 2.15
    const z = Math.abs(side) < 1 ? r * 1.7 : 0
    const y = h * from
    parts.push(paint(new THREE.CapsuleGeometry(r * 0.5, Math.hypot(reach, z), 2, 7).rotateZ(Math.PI / 2).rotateY(-Math.atan2(z, reach)).translate(reach / 2, y, z / 2), green[0]))
    column(r * 0.56, h * up, reach, y - r * 0.4, z)
    if (level >= 4) crown(reach, y - r * 0.4 + h * up, z, level === 5 ? 0.95 : 0.8)
  }
  return parts
}

function tomato({ level, c, green, turn, droop }) {
  const h = HEIGHT[level - 1] * 0.86
  const parts = [...stalk({ h, lean: 0.05, turn, kind: 'tomato', c, green, leaves: [3, 5, 9, 12, 16][level - 1], droop })]
  if (level < 3) return parts
  parts.push(paint(new THREE.CylinderGeometry(0.02, 0.024, h * 1.12, 5).translate(-0.07, h * 0.56, -0.05), '#a9835a'))
  for (let i = 0; i < level - 1; i++) parts.push(...stalk({ h: h * (0.5 + i * 0.09), lean: 0.32, turn: turn + i * 1.7, kind: 'tomato', c, green, leaves: 8, droop }))
  const fruits = [0, 0, 4, 8, 15][level - 1]
  for (let i = 0; i < fruits; i++) {
    const a = turn + i * 2.4
    const k = i / fruits
    const y = h * (0.24 + k * 0.62) * (droop ? 0.8 : 1)
    const r = 0.36 - k * 0.14
    // Yellow flowers, then the first red ones among the green, then all of them ripe
    const ripe = level === 5 || (level === 4 && i % 3 === 0)
    parts.push(ball(ripe ? 0.105 : level === 4 ? 0.075 : 0.05, ripe ? c[i % 4 ? 0 : 1] : level === 4 ? mix(green[0], '#dfe58a', 0.45) : c[2], Math.cos(a) * r, y, Math.sin(a) * r, 0.9))
    parts.push(paint(new THREE.ConeGeometry(0.05, 0.03, 5).translate(Math.cos(a) * r, y + (ripe ? 0.1 : 0.062), Math.sin(a) * r), green[1]))
  }
  return parts
}

function orange({ level, c, green, turn, droop }) {
  if (level < 3) return stalk({ h: HEIGHT[level - 1], lean: 0.02, turn, kind: 'orange', c, green, leaves: level * 2 + 1, droop })
  const h = [0.42, 0.56, 0.74][level - 3]
  const size = [0.32, 0.42, 0.55][level - 3]
  const parts = [paint(new THREE.CylinderGeometry(0.02 * level, 0.03 * level, h + 0.1, 7).translate(0, h / 2, 0), '#8a6242')]
  const clumps = [[0, 0.82, 0, 1.18], [0.62, 0.5, 0.1, 0.74], [-0.58, 0.55, 0.16, 0.72], [0.05, 0.45, 0.6, 0.72], [0, 0.55, -0.55, 0.7], [0.1, 1.45, 0, 0.7]]
  clumps.forEach(([x, y, z, s], i) => parts.push(ball(size * 0.8 * s, green[i % 2], x * size, h + y * size, z * size, 0.92)))
  spread([12, 20, 28][level - 3]).forEach(([x, y, z], i) => {
    if (y < -0.55) return
    const [px, py, pz] = [x * size * 1.02, h + size * 0.82 + y * size * 1.08, z * size * 1.02]
    // Blossom first, then fruit with a little blossom left.
    if (level === 5 ? i % 5 : level === 4 && i % 4 === 0) parts.push(ball(0.09, c[i % 2], px, py, pz))
    else parts.push(paint(new THREE.OctahedronGeometry(0.055).translate(px, py, pz), c[2]))
  })
  return parts
}

function mushroom({ level, c, dry }) {
  // [x, z, height, cap radius]
  const caps = [
    [[0, 0, 0.17, 0.1]],
    [[-0.06, 0, 0.32, 0.17], [0.17, 0.09, 0.19, 0.11]],
    [[-0.06, -0.04, 0.54, 0.25], [0.25, 0.08, 0.34, 0.18], [-0.24, 0.18, 0.22, 0.13]],
    [[-0.05, -0.08, 0.74, 0.3], [0.28, 0.06, 0.46, 0.21], [-0.28, 0.14, 0.32, 0.16], [0.06, 0.28, 0.2, 0.12]],
    [[-0.06, -0.12, 1.16, 0.47], [0.38, 0.02, 0.74, 0.31], [-0.4, 0.1, 0.56, 0.27], [0.12, 0.34, 0.36, 0.2], [-0.16, 0.38, 0.22, 0.14], [0.42, 0.36, 0.2, 0.12]],
  ][level - 1]
  const color = mix(mix('#b9a78d', c[0], [0, 0.15, 0.5, 0.85, 1][level - 1]), STRAW, dry * 0.5)
  const stem = mix('#f6ead6', STRAW, dry)
  return caps.flatMap(([x, z, h, r]) => {
    const parts = [
      paint(new THREE.CylinderGeometry(r * 0.24, r * 0.34, h, 8).translate(x, h / 2, z), stem),
      paint(new THREE.SphereGeometry(r, 13, 6, 0, TAU, 0, Math.PI / 2).scale(1, level < 3 ? 1.1 : 0.8, 1).translate(x, h - r * 0.12, z), color),
      paint(new THREE.CylinderGeometry(r * 0.97, r * 0.3, r * 0.16, 13).translate(x, h - r * 0.18, z), stem),
    ]
    if (level >= 4) spread(r > 0.25 ? 30 : 18).forEach(([sx, sy, sz], i) => { if (sy > 0.14 && i % 2) parts.push(ball(r * 0.1, '#fffaf0', x + sx * r, h - r * 0.12 + sy * r * 0.8, z + sz * r, 0.6)) })
    return parts
  })
}

function joined(parts) {
  const merged = mergeGeometries(parts)
  parts.forEach((g) => g.dispose())
  merged.computeBoundingBox()
  return merged
}

const OTHER = { cactus, tomato, orange, mushroom }

/** An animal or a garden thing: see creatures.js. */
function creature(kind, level, thirst, variant) {
  return shapesOf(kind, level, thirst).map((s) => {
    const g = s.shape === 'box' ? new THREE.BoxGeometry(...s.size)
      : s.shape === 'tube' ? new THREE.CylinderGeometry(s.top, s.bottom, s.height, 12)
        : new THREE.IcosahedronGeometry(1, Math.max(...s.size) > 0.12 ? 2 : 1).scale(...s.size)
    g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...s.turn)).setPosition(...s.at))
    // Animals turn by themselves.
    return paint(g, s.color).rotateY(ANIMALS.includes(kind) ? 0 : (variant - 1.5) * 0.4)
  })
}

/** One merged mesh per plant keeps a big garden cheap to draw. Its `boundingBox` says how tall it is. */
export function plantGeometry(kind, level, thirst, variant) {
  if (!LOOK[kind]) return joined(creature(kind, level, thirst, variant))
  const dry = DRY[thirst]
  const droop = thirst > 0
  const c = LOOK[kind].slice(0, 3).map((hex) => mix(hex, STRAW, dry * 0.8))
  const green = greensFor(level, dry)
  const turn = variant * 1.7
  const parts = []
  if (OTHER[kind]) {
    parts.push(...OTHER[kind]({ level, c, green, turn, droop, dry }))
    if (droop && kind !== 'tomato') wilt(parts)
    if (kind !== 'tomato') parts.forEach((g) => g.rotateY(kind === 'cactus' ? (variant - 1.5) * 0.3 : turn).scale(1, 0.94 + variant * 0.04, 1))
  } else {
    const h = HEIGHT[level - 1] * (0.9 + variant * 0.06)
    const open = level === 5
    const base = { kind, c, green, droop }
    parts.push(...stalk({ ...base, h, lean: 0.06, turn, leaves: [3, 5, 7, 7, 7][level - 1], head: level >= 3 ? { open: level >= 4, size: [0.85, 0.85, 1.5][level - 3] } : null }))
    const sides = [0, 2, 3, 3, 5][level - 1]
    for (let i = 0; i < sides; i++) {
      parts.push(...stalk({
        ...base, h: h * (0.46 + ((i * 2) % 5) * 0.085), lean: open ? 0.42 : 0.26, turn: turn + 0.8 + (i / sides) * TAU, leaves: 3,
        head: level >= 4 ? { open, size: open ? 0.9 : 0.65 } : null,
      }))
    }
  }
  // The best known ones also stand in a thick cushion of leaves.
  if (level === 5) for (let i = 0; i < 9; i++) parts.push(blade(0.42, 0.17, green[i % 2], droop ? 0.1 : 0.45, turn + i * 0.7))
  return joined(parts)
}
