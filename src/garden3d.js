/**
 * The 3D garden, in plain three.js. Loaded only when the 3D view opens.
 * Positions are worked out here from the beds each time and are never stored.
 */
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { LOOK, STRAW, mix } from './components/Plant.jsx'
import { hash } from './beds.js'

const GAP = 1.55
const SOIL_Y = 0.42
const SIDE = 2 // between beds in a row
const AISLE = 2.3 // between rows
const HEIGHT = [0.3, 0.62, 1, 1.35, 1.6]
const UP = new THREE.Vector3(0, 1, 0)

const DAY_LOOK = {
  sky: '#a9d8ec', grass: '#7fb765', rim: '#6aa352', soil: '#5a3a24', stone: ['#b8b1a2', '#a29c8f', '#cbc2b1', '#8f9484', '#b3a48c'], shrub: ['#2f6b3c', '#3f7f43', '#4f9349', '#2a5f45', '#679f4a'], fern: ['#3b8247', '#58a04f'], petal: ['#fff6e0', '#f7d9e6', '#ffe9a3'], blade: ['#5d9a48', '#8cc268'], path: '#e2cfa0', tree: ['#3f7a49', '#4f8f55'], trunk: '#6d4a2c',
  frame: '#ffffff', glass: '#bfe6ee', glow: 0, sun: '#fff0cf', sunPower: 2.6, sky2: '#dff3ff', ground2: '#7d9a5c', fill: 1.5, plate: '#f9fdf3', ink: '#1d3522', thirst: '#1f6ba8', empty: '#d3e0c6',
}
const NIGHT_LOOK = {
  sky: '#14233f', grass: '#27493a', rim: '#1d3a2e', soil: '#3f2a1c', stone: ['#6f7a80', '#5d686d', '#808a8c', '#536260', '#747468'], shrub: ['#1f5040', '#2a604a', '#357055', '#1d4a48', '#447a58'], fern: ['#2b6650', '#3f8062'], petal: ['#d9e4ff', '#cdbff0', '#ffe9a3'], blade: ['#2f5f49', '#3f7657'], path: '#6d664f', tree: ['#1b3d31', '#23493a'], trunk: '#3a2a1d',
  frame: '#a9bdb0', glass: '#ffcf70', glow: 0.9, sun: '#b9ceff', sunPower: 2.3, sky2: '#4a6596', ground2: '#2c4438', fill: 2.4, plate: '#17302a', ink: '#edf5e2', thirst: '#7cc0f2', empty: '#406b5e',
}
const METER = ['#c9897c', '#c9897c', '#c6a15a', '#8fa07a', '#8fa07a']

/* ---------- geometry ---------- */

function paint(geometry, color) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry
  g.deleteAttribute('uv')
  const c = new THREE.Color(color)
  const n = g.attributes.position.count
  const data = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) data.set([c.r, c.g, c.b], i * 3)
  g.setAttribute('color', new THREE.BufferAttribute(data, 3))
  return g
}

const ball = (r, color, x = 0, y = 0, z = 0, sy = 1) => paint(new THREE.IcosahedronGeometry(r, 1).scale(1, sy, 1).translate(x, y, z), color)

/** Flat pointed leaf or petal growing out from the origin. */
function blade(len, width, color, tilt, turn, thick = 0.035) {
  return paint(
    new THREE.SphereGeometry(0.5, 7, 5).scale(len, thick, width).translate(len / 2, 0, 0).rotateZ(tilt).rotateY(turn),
    color,
  )
}

function petals(n, len, width, color, tilt, start = 0, inner = 0) {
  return Array.from({ length: n }, (_, i) => {
    const g = new THREE.SphereGeometry(0.5, 7, 5).scale(len, 0.05, width).translate(len / 2, 0, 0).rotateZ(tilt).translate(inner, 0, 0)
    return paint(g.rotateY(start + (i / n) * Math.PI * 2), color)
  })
}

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
    case 'allium':
      return [
        ball(0.2, shade, 0, 0.18),
        ...Array.from({ length: 34 }, (_, i) => {
          const y = 1 - ((i + 0.5) / 34) * 2
          const r = Math.sqrt(1 - y * y)
          const a = i * 2.4
          return paint(new THREE.IcosahedronGeometry(0.052).translate(Math.cos(a) * r * 0.25, 0.18 + y * 0.25, Math.sin(a) * r * 0.25), i % 4 ? petal : core)
        }),
      ]
    case 'lavender':
      return Array.from({ length: 24 }, (_, i) => {
        const a = i * 2.1
        const k = i / 24
        return paint(new THREE.OctahedronGeometry(0.075 * (1 - k * 0.45)).translate(Math.cos(a) * 0.075 * (1 - k * 0.6), k * 0.6 - 0.12, Math.sin(a) * 0.075 * (1 - k * 0.6)), i % 2 ? petal : shade)
      })
    default: // bluebell
      return Array.from({ length: 9 }, (_, i) => {
        const a = i * 2.3
        const k = i / 9
        const r = 0.16 * (1 - k * 0.55)
        return paint(new THREE.ConeGeometry(0.085 * (1 - k * 0.4), 0.17 * (1 - k * 0.3), 6).translate(Math.cos(a) * r, k * 0.62 - 0.14, Math.sin(a) * r), i % 2 ? petal : shade)
      })
  }
}

function bud(c, green) {
  return [ball(0.1, c[0], 0, 0.1, 0, 1.6), ball(0.105, green, 0, 0.02, 0, 0.9)]
}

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
    const len = (0.2 + h * 0.17) * (1 - k * 0.4) * (shape === 'blade' ? 1.35 : 1)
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

/** One merged mesh per plant keeps a big garden cheap to draw. */
function plantGeometry(kind, level, thirst, variant) {
  const dry = [0, 0.28, 0.62][thirst]
  const c = LOOK[kind].slice(0, 3).map((hex) => mix(hex, STRAW, dry * 0.8))
  const green = ['#7aad50', '#558a3e'].map((hex) => mix(hex, STRAW, dry))
  const h = HEIGHT[level - 1] * (0.92 + variant * 0.05)
  const turn = variant * 1.7
  const base = { kind, c, green, droop: thirst > 0 }
  const open = level === 5
  const parts = stalk({ ...base, h, lean: 0.06, turn, leaves: [2, 4, 6, 6, 6][level - 1], head: level >= 4 ? { open, size: open ? 1.15 : 1.1 } : null })
  const sides = [0, 0, 3, 2, 3][level - 1]
  for (let i = 0; i < sides; i++) {
    parts.push(...stalk({
      ...base, h: h * (0.58 + i * 0.07), lean: 0.3, turn: turn + 0.8 + (i / sides) * Math.PI * 2, leaves: 3,
      head: level >= 4 ? { open, size: 0.72 } : null,
    }))
  }
  const merged = mergeGeometries(parts)
  parts.forEach((g) => g.dispose())
  return merged
}

/* ---------- beds ---------- */

const rand = (key) => (hash(key) % 1000) / 1000

/** Rounded, slightly wobbly outline. `out` moves it away from the soil. */
function edgePoint(p, turn, out = 0) {
  const c = Math.cos(turn)
  const s = Math.sin(turn)
  const squash = 1 / (Math.abs(c) ** 5 + Math.abs(s) ** 5) ** 0.2
  const seed = rand(p.bed.key) * 6
  const wobble = 1 + Math.sin(turn * 3 + seed) * 0.018 + Math.sin(turn * 5 + seed * 2) * 0.014
  return [p.x + c * squash * (p.w / 2 + out) * wobble, p.z + s * squash * (p.d / 2 + out) * wobble]
}

/** Even steps along the outline, so stones do not bunch up at the corners. */
function around(p, out, step) {
  const fine = Array.from({ length: 241 }, (_, i) => edgePoint(p, (i / 240) * Math.PI * 2, out))
  const run = [0]
  for (let i = 1; i < fine.length; i++) run.push(run[i - 1] + Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]))
  const count = Math.round(run[240] / step)
  let k = 0
  return Array.from({ length: count }, (_, i) => {
    while (run[k + 1] < (i / count) * run[240]) k++
    return fine[k]
  })
}

function heapedSoil(p, color) {
  const rings = [0, 0.3, 0.55, 0.75, 0.9, 1, 1.04]
  const turns = 44
  const points = []
  const faces = []
  rings.forEach((k, i) => {
    for (let j = 0; j < turns; j++) {
      const [x, z] = edgePoint(p, (j / turns) * Math.PI * 2)
      const bump = (rand(`${p.bed.key}${i ? `${i}-${j}` : 'top'}`) - 0.5) * 0.06
      points.push(p.x + (x - p.x) * k, k > 1 ? 0 : SOIL_Y - 0.02 + bump - k ** 6 * 0.1, p.z + (z - p.z) * k)
      if (i) {
        const [a, b] = [(i - 1) * turns + j, (i - 1) * turns + ((j + 1) % turns)]
        faces.push(a, b, a + turns, b, b + turns, a + turns)
      }
    }
  })
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
  g.setIndex(faces)
  g.computeVertexNormals()
  return paint(g, color)
}

function stone(size, color, key, x, y, z) {
  return paint(
    new THREE.DodecahedronGeometry(size)
      .scale(1 + rand(`${key}a`) * 0.45, 0.72 + rand(`${key}b`) * 0.3, 0.95 + rand(`${key}c`) * 0.25)
      .rotateY(rand(`${key}d`) * 6)
      .translate(x, y, z),
    color,
  )
}

function grassTuft(look, key, x, z, size = 1) {
  return Array.from({ length: 5 }, (_, i) => {
    const h = (0.2 + rand(`${key}${i}`) * 0.2) * size
    return paint(
      new THREE.ConeGeometry(0.035 * size, h, 3).translate(0, h / 2, 0).rotateZ(0.12 + rand(`${key}t${i}`) * 0.4).rotateY(i * 1.3).translate(x, 0, z),
      look.blade[i % 2],
    )
  })
}

/** Rounded bush made of a few overlapping clumps, with a pinch of blossom on some. */
function shrub(look, key, x, z, size) {
  const color = look.shrub[hash(key) % look.shrub.length]
  const other = look.shrub[(hash(key) + 1) % look.shrub.length]
  const parts = [ball(size, color, x, size * 0.62, z, 0.86)]
  for (let i = 0; i < 2; i++) {
    const a = rand(`${key}${i}`) * Math.PI * 2
    parts.push(ball(size * 0.66, i ? color : other, x + Math.cos(a) * size * 0.6, size * (0.5 + i * 0.36), z + Math.sin(a) * size * 0.6, 0.9))
  }
  if (rand(`${key}f`) > 0.62) {
    const petal = look.petal[hash(`${key}p`) % look.petal.length]
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4
      const up = 0.35 + (i / 7) * 0.6
      const out = Math.sqrt(1 - up * up)
      parts.push(paint(new THREE.OctahedronGeometry(0.035).translate(x + Math.cos(a) * out * size, size * 0.62 + up * size * 0.88, z + Math.sin(a) * out * size), petal))
    }
  }
  return parts
}

/** Low rosette of arching fronds. */
function fern(look, key, x, z, size, y = 0) {
  return Array.from({ length: 7 }, (_, i) => (
    blade(size, size * 0.26, look.fern[i % 2], 0.35 + rand(`${key}${i}`) * 0.55, i * 0.9 + rand(key) * 3).translate(x, y, z)
  ))
}

/** A thick natural bed: heaped soil inside a dense border of shrubs, ferns and long grass. */
function bedParts(p, look) {
  const { key } = p.bed
  const parts = [heapedSoil(p, look.soil)]
  around(p, 0.22, 0.5).forEach(([x, z], i) => {
    const k = `${key}b${i}`
    // Lower at the front, so the first row and its labels stay in view.
    const front = z > p.z + p.d * 0.3
    parts.push(...shrub(look, k, x, z, (front ? 0.29 : 0.36) + rand(`${k}r`) * (front ? 0.07 : 0.16)))
  })
  around(p, 0.58, 0.62).forEach(([x, z], i) => {
    const k = `${key}o${i}`
    if (rand(k) > 0.55) parts.push(...fern(look, k, x, z, 0.42 + rand(`${k}r`) * 0.16))
    else parts.push(...grassTuft(look, k, x, z, 1.1 + rand(`${k}z`) * 0.6))
  })
  around(p, -0.2, 0.6).forEach(([x, z], i) => {
    const k = `${key}i${i}`
    if (rand(k) > 0.4) parts.push(ball(0.13 + rand(`${k}r`) * 0.1, look.fern[i % 2], x, SOIL_Y - 0.05, z, 0.45))
    else parts.push(stone(0.05 + rand(k) * 0.03, look.stone[hash(k) % look.stone.length], k, x, SOIL_Y - 0.02, z))
  })
  return parts
}

/* ---------- labels ---------- */

function label(look, { name, when = '', meter = 0, thirsty = false, big = false }) {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  const font = `600 ${big ? 60 : 40}px "Iowan Old Style", Palatino, Georgia, serif`
  ctx.font = font
  let text = name
  const max = big ? 760 : 400
  if (ctx.measureText(text).width > max) {
    const letters = Array.from(text)
    while (letters.length && ctx.measureText(`${letters.join('')}…`).width > max) letters.pop()
    text = `${letters.join('').trim()}…`
  }
  canvas.width = Math.ceil(Math.max(big ? 0 : 210, ctx.measureText(text).width) + 44)
  canvas.height = big ? 96 : 122
  ctx.fillStyle = look.plate
  ctx.beginPath()
  ctx.roundRect(0, 0, canvas.width, canvas.height, 16)
  ctx.fill()
  ctx.font = font
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = thirsty ? look.thirst : look.ink
  ctx.fillText(text, canvas.width / 2, big ? 50 : 34)
  if (meter) {
    ctx.font = font.replace('600 40px', '500 27px')
    ctx.fillText(when, canvas.width / 2, 71)
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i < meter ? METER[meter - 1] : look.empty
      ctx.fillRect(canvas.width / 2 - 70 + i * 29, 98, 24, 9)
    }
  }
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, toneMapped: false, fog: false }))
  const s = big ? 0.0046 : 0.0031
  sprite.scale.set(canvas.width * s, canvas.height * s, 1)
  sprite.userData.size = [canvas.width * s, canvas.height * s]
  return sprite
}

/* ---------- layout ---------- */

/** Beds side by side in rows, about as wide as the view. */
export function layoutBeds(beds) {
  const plots = beds.map((bed) => {
    const cols = Math.max(1, Math.ceil(Math.sqrt(bed.tempos.length * 1.7)))
    const rows = Math.ceil(bed.tempos.length / cols)
    return { bed, cols, rows, w: Math.max(2, cols) * GAP + 0.4, d: rows * GAP + 0.5 }
  })
  const area = plots.reduce((sum, p) => sum + (p.w + SIDE) * (p.d + AISLE), 0)
  const limit = Math.max(Math.sqrt(area * 1.9), ...plots.map((p) => p.w))
  const lines = []
  for (const p of plots) {
    const line = lines[lines.length - 1]
    if (line && line.w + SIDE + p.w <= limit) {
      line.items.push(p)
      line.w += SIDE + p.w
      line.d = Math.max(line.d, p.d)
    } else lines.push({ items: [p], w: p.w, d: p.d })
  }
  const depth = lines.reduce((sum, l) => sum + l.d + AISLE, -AISLE)
  const width = Math.max(4, ...lines.map((l) => l.w))
  let z = -depth / 2
  for (const line of lines) {
    let x = -line.w / 2
    for (const p of line.items) {
      p.x = x + p.w / 2
      p.z = z + line.d / 2
      x += p.w + SIDE
    }
    z += line.d + AISLE
  }
  return { plots, radius: Math.hypot(width, Math.max(3, depth)) / 2 }
}

/* ---------- scene ---------- */

export function createGarden(host, { onPick }) {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const renderer = new THREE.WebGLRenderer({ antialias: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  renderer.shadowMap.enabled = true
  renderer.toneMapping = THREE.NoToneMapping
  const el = renderer.domElement
  el.setAttribute('aria-hidden', 'true')
  host.appendChild(el)

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 400)
  const controls = new OrbitControls(camera, el)
  controls.enableDamping = !calm
  controls.dampingFactor = 0.08
  controls.maxPolarAngle = 1.42
  controls.minDistance = 1.6
  // Zoom towards the pointer, or between two fingers.
  controls.zoomToCursor = true
  controls.zoomSpeed = 1.4
  controls.screenSpacePanning = false

  const solid = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.9, side: THREE.DoubleSide })
  const plants = new Map()
  const cache = new Map()
  const seen = new Map()
  let content = null
  let plan = { plots: [], radius: 6 }
  let ring = null
  let marked = null
  let hovered = null
  let pointer = null
  let signs = []
  let fly = null
  let paused = false
  let frame = 0
  let still = 0
  let placed = false
  let fireflies = null

  const geometryFor = (kind, level, thirst, variant) => {
    const key = `${kind}-${level}-${thirst}-${variant}`
    if (!cache.has(key)) cache.set(key, plantGeometry(kind, level, thirst, variant))
    return cache.get(key)
  }

  const clear = () => {
    if (!content) return
    scene.remove(content)
    const shared = new Set(cache.values())
    content.traverse((o) => {
      if (o.isSprite) { o.material.map.dispose(); o.material.dispose(); return }
      if (o.geometry && !shared.has(o.geometry)) o.geometry.dispose()
      if (o.material && o.material !== solid) o.material.dispose()
      if (o.isLight) o.dispose?.()
    })
    plants.clear()
    signs = []
    content = null
    fireflies = null
  }

  const add = (parts, { cast = true } = {}) => {
    const mesh = new THREE.Mesh(mergeGeometries(parts), solid)
    parts.forEach((g) => g.dispose())
    mesh.castShadow = cast
    mesh.receiveShadow = true
    content.add(mesh)
    return mesh
  }

  const box = (w, h, d, color, x, y, z) => paint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), color)

  function buildGround(look, dark) {
    const r = plan.radius + 7
    scene.background = new THREE.Color(look.sky)
    scene.fog = new THREE.Fog(look.sky, r * 2.4, r * 6)
    add([
      paint(new THREE.CylinderGeometry(r, r * 0.96, 0.7, 56).translate(0, -0.35, 0), look.grass),
      paint(new THREE.CylinderGeometry(r * 0.96, r * 0.5, r * 0.32, 24).translate(0, -0.7 - r * 0.16, 0), look.soil),
    ], { cast: false })

    const trees = []
    const count = Math.round(r * 1.1)
    for (let i = 0; i < count; i++) {
      // Trees stand behind and beside the beds, so the front stays open.
      const a = Math.PI * (0.86 + (i / (count - 1)) * 1.28)
      const h = hash(`tree${i}`)
      const s = 0.8 + (h % 10) / 14
      const d = r - 1.4 - (h % 5) * 0.28
      const [x, z] = [Math.cos(a) * d, Math.sin(a) * d]
      trees.push(paint(new THREE.CylinderGeometry(0.1 * s, 0.14 * s, 0.9 * s, 6).translate(x, 0.45 * s, z), look.trunk))
      const crown = i % 3
        ? new THREE.IcosahedronGeometry(0.85 * s, 1).scale(1, 1.15, 1).translate(x, 1.65 * s, z)
        : new THREE.ConeGeometry(0.8 * s, 2.5 * s, 7).translate(x, 1.95 * s, z)
      trees.push(paint(crown, look.tree[i % 2]))
    }
    add(trees)

    // Glasshouse at the back
    const gz = -(plan.radius + 3)
    const posts = []
    for (const x of [-1.6, -0.8, 0, 0.8, 1.6]) {
      for (const z of [-1, 1]) posts.push(box(0.06, 1.5, 0.06, look.frame, x, 0.75, gz + z))
      for (const side of [-1, 1]) {
        posts.push(paint(new THREE.BoxGeometry(0.06, 0.06, 1.28).rotateX(side * 0.675).translate(x, 1.9, gz + side * 0.5), look.frame))
      }
    }
    for (const z of [-1, 1]) posts.push(box(3.26, 0.06, 0.06, look.frame, 0, 1.5, gz + z), box(3.26, 0.14, 0.08, look.frame, 0, 0.07, gz + z))
    posts.push(box(3.26, 0.07, 0.07, look.frame, 0, 2.3, gz))
    add(posts)
    const glass = new THREE.MeshStandardMaterial({ color: look.glass, transparent: true, opacity: dark ? 0.55 : 0.4, emissive: look.glass, emissiveIntensity: look.glow, side: THREE.DoubleSide, depthWrite: false })
    const profile = new THREE.Shape([[-1, 0], [1, 0], [1, 1.5], [0, 2.3], [-1, 1.5]].map(([x, y]) => new THREE.Vector2(x, y)))
    const house = new THREE.Mesh(new THREE.ExtrudeGeometry(profile, { depth: 3.2, bevelEnabled: false }).translate(0, 0, -1.6).rotateY(Math.PI / 2), glass)
    house.position.z = gz
    content.add(house)

    // Loose grass on the lawn, outside the beds
    const lawn = []
    for (let i = 0; i < Math.min(150, Math.round(r * 9)); i++) {
      const a = rand(`la${i}`) * Math.PI * 2
      const d = Math.sqrt(rand(`ld${i}`)) * (r - 1)
      const [x, z] = [Math.cos(a) * d, Math.sin(a) * d]
      if (plan.plots.some((p) => Math.abs(x - p.x) < p.w / 2 + 0.7 && Math.abs(z - p.z) < p.d / 2 + 0.7)) continue
      lawn.push(...grassTuft(look, `l${i}`, x, z, 0.9))
    }
    if (lawn.length) add(lawn, { cast: false })

    // Stepping stones around the beds
    const stones = []
    for (let i = 0; i < Math.round(r * 3.2); i++) {
      const a = (i / Math.round(r * 3.2)) * Math.PI * 2
      const d = plan.radius + 0.9 + (hash(`s${i}`) % 7) * 0.05
      stones.push(paint(new THREE.CylinderGeometry(0.28, 0.32, 0.08, 7).rotateY(i).translate(Math.cos(a) * d, 0.03, Math.sin(a) * d), look.path))
    }
    add(stones, { cast: false })

    content.add(new THREE.HemisphereLight(look.sky2, look.ground2, look.fill))
    const sun = new THREE.DirectionalLight(look.sun, look.sunPower)
    sun.position.set(r * 0.7, r * 1.1, r * 0.6)
    sun.castShadow = true
    sun.shadow.mapSize.set(2048, 2048)
    sun.shadow.normalBias = 0.04
    Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 0.5, far: r * 4 })
    content.add(sun)

    if (dark) {
      const lamp = new THREE.PointLight('#ffc868', 26, 13)
      lamp.position.set(0, 1.4, gz + 1.6)
      content.add(lamp)
      const spots = Array.from({ length: 46 }, (_, i) => {
        const a = (hash(`fa${i}`) % 628) / 100
        const d = ((hash(`fd${i}`) % 100) / 100) * (plan.radius + 3)
        return new THREE.Vector3(Math.cos(a) * d, 0.9 + (hash(`fy${i}`) % 20) / 10, Math.sin(a) * d)
      })
      fireflies = new THREE.Points(new THREE.BufferGeometry().setFromPoints(spots), new THREE.PointsMaterial({ color: '#ffe58a', size: 0.075, transparent: true }))
      content.add(fireflies)
    }
  }

  /** `beds`: [{ key, name, tempos: [{ id, name, stage, thirst, when, kind }] }] */
  function update(beds, dark) {
    clear()
    content = new THREE.Group()
    scene.add(content)
    const before = plan.radius
    plan = layoutBeds(beds)
    const look = dark ? NIGHT_LOOK : DAY_LOOK
    buildGround(look, dark)

    const now = performance.now()
    let order = 0
    for (const p of plan.plots) {
      const { x, z, d } = p
      add(bedParts(p, look))
      const sign = label(look, { name: p.bed.name, big: true })
      // On the front board, where it hides neither its own plants nor the bed behind.
      sign.position.set(x, 0.3, z + d / 2 + 1.05)
      sign.userData.bed = p.bed.key
      sign.userData.count = p.bed.tempos.length
      signs.push(sign)
      content.add(sign)

      // Tall plants at the back, so they do not hide the sprouts.
      const planted = [...p.bed.tempos].sort((a, b) => b.stage - a.stage)
      planted.forEach((t, i) => {
        const row = Math.floor(i / p.cols)
        const inRow = Math.min(p.cols, p.bed.tempos.length - row * p.cols)
        const px = x + ((i % p.cols) - (inRow - 1) / 2) * GAP
        const pz = z - d / 2 + 0.25 + GAP * (row + 0.42)
        const seed = hash(t.id)
        const mesh = new THREE.Mesh(geometryFor(t.kind, t.stage, t.thirst, seed % 4), solid)
        mesh.position.set(px, SOIL_Y - 0.02, pz)
        mesh.castShadow = true
        mesh.receiveShadow = true
        const tag = label(look, { name: t.name, when: t.when, meter: t.stage, thirsty: t.thirst > 0 })
        tag.position.set(px, SOIL_Y + 0.2, pz + 0.55)
        content.add(mesh, tag)
        const changed = seen.get(t.id) !== t.stage
        seen.set(t.id, t.stage)
        plants.set(t.id, { mesh, tag, home: tag.position.clone(), top: HEIGHT[t.stage - 1] * (t.thirst ? 0.85 : 1.1) + (t.stage > 3 && !t.thirst ? 0.2 : 0), phase: seed % 63, born: changed && !calm ? now + Math.min(900, order * 35) : 0 })
        order += 1
      })
    }

    ring = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.035, 6, 40).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: look.thirst }))
    ring.visible = false
    content.add(ring)
    controls.maxDistance = plan.radius * 3.6 + 8
    controls.maxTargetRadius = plan.radius + 4
    if (!placed) { overview(true); placed = true }
    // More beds loaded, or a filter changed the size: show the whole garden again.
    else if (Math.abs(plan.radius - before) > before * 0.12) overview()
    mark(marked)
  }

  function mark(id) {
    marked = id
    const p = plants.get(id)
    if (!ring) return
    ring.visible = Boolean(p)
    if (p) ring.position.set(p.mesh.position.x, SOIL_Y + 0.02, p.mesh.position.z)
    draw()
  }

  /** Where a point is on the canvas, and how many pixels one unit covers there. */
  function onScreen(position) {
    const v = position.clone().applyMatrix4(camera.matrixWorldInverse)
    const depth = -v.z
    const ppu = host.clientHeight / (2 * Math.tan((camera.fov * Math.PI) / 360) * Math.max(depth, 0.01))
    return { x: host.clientWidth / 2 + v.x * ppu, y: host.clientHeight / 2 - v.y * ppu, depth, ppu }
  }

  /** A label's resting place is close enough to read. */
  const readable = (tag, at) => tag.userData.size[1] * at.ppu > 21

  /**
   * Labels too small to read are hidden. The plant being pointed at gets a larger
   * one: grown where it stands, or above the plant if its label was hidden.
   */
  function arrangeLabels() {
    camera.updateMatrixWorld()
    const up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1)
    for (const [id, p] of plants) {
      const { tag, home, mesh, top } = p
      const [w, h] = tag.userData.size
      const on = id === marked
      const rest = onScreen(home)
      const shown = rest.depth > 0 && readable(tag, rest)
      let grow = 1
      tag.position.copy(home)
      if (on && shown) {
        // The top edge stays put, so the label grows away from its plant and stays under the pointer.
        grow = Math.max(1, 66 / (h * rest.ppu))
        tag.position.addScaledVector(up, (-h * (grow - 1)) / 2)
      } else if (on) {
        tag.position.set(mesh.position.x, SOIL_Y + top, mesh.position.z)
        const { ppu } = onScreen(tag.position)
        grow = Math.max(1, 66 / (h * ppu))
        tag.position.y += h * grow * 0.5 + 12 / ppu
      }
      tag.scale.set(w * grow, h * grow, 1)
      tag.visible = on || shown
      tag.material.depthTest = !on
      tag.renderOrder = on ? 10 : 0
    }
    const taken = []
    // Larger beds first: where names would cover each other, the smaller bed's name waits until you are closer.
    for (const sign of [...signs].sort((a, b) => b.userData.count - a.userData.count)) {
      const [w, h] = sign.userData.size
      const at = onScreen(sign.position)
      const grow = Math.max(1, 22 / (h * at.ppu))
      sign.scale.set(w * grow, h * grow, 1)
      // From afar the names stay on top; up close they stand among the plants.
      sign.material.depthTest = grow === 1
      sign.renderOrder = grow === 1 ? 0 : 5
      const box = { x: at.x, y: at.y, w: w * grow * at.ppu, h: h * grow * at.ppu }
      sign.visible = at.depth > 0 && (grow === 1 || !taken.some((o) => Math.abs(o.x - box.x) < (o.w + box.w) / 2 + 2 && Math.abs(o.y - box.y) < (o.h + box.h) / 2 + 2))
      if (sign.visible) taken.push(box)
    }
  }

  function paintFrame() {
    arrangeLabels()
    if (scene.fog) {
      // Haze starts behind the garden, however far back the camera has to stand.
      scene.fog.near = Math.max((plan.radius + 7) * 2.4, camera.position.distanceTo(controls.target) * 1.3)
      scene.fog.far = scene.fog.near * 2.5
    }
    renderer.render(scene, camera)
  }

  /** Move nearer (factor below 1) or away, towards `target` if given. */
  function zoom(factor, target = controls.target.clone()) {
    const from = camera.position.clone().sub(controls.target)
    from.setLength(Math.min(controls.maxDistance, Math.max(controls.minDistance, from.length() * factor)))
    moveTo(target, target.clone().add(from))
  }

  function moveTo(target, position, instant) {
    if (instant || calm) {
      fly = null
      controls.target.copy(target)
      camera.position.copy(position)
      controls.update()
    } else {
      fly = { from: controls.target.clone(), to: target, start: camera.position.clone(), end: position, t0: performance.now() }
    }
    draw()
  }

  const distanceFor = (size) => size / Math.tan((camera.fov * Math.PI) / 360) / Math.min(1, camera.aspect * 0.8)

  /** Pull back until every bed is in view. */
  function overview(instant = false) {
    const target = new THREE.Vector3(0, 0.3, 0.6)
    const eye = new THREE.PerspectiveCamera(camera.fov, camera.aspect, 0.1, 1000)
    const corners = plan.plots.flatMap((p) => [-1, 1].flatMap((a) => [-1, 1].map((b) => new THREE.Vector3(p.x + (a * p.w) / 2, 0.4, p.z + (b * p.d) / 2 + (b > 0 ? 1.1 : 0)))))
    let dist = 9
    for (; dist < 200; dist *= 1.05) {
      eye.position.set(dist * 0.14, dist * 0.6, dist * 0.8)
      eye.lookAt(target)
      eye.updateMatrixWorld()
      if (corners.every((c) => { const v = c.clone().project(eye); return Math.abs(v.x) < 0.95 && v.y < 0.62 && v.y > -0.82 })) break
    }
    controls.maxDistance = Math.max(controls.maxDistance, dist * 1.3)
    moveTo(target, eye.position.clone(), instant)
  }

  function focusBed(key) {
    const p = plan.plots.find((x) => x.bed.key === key)
    if (!p) return
    const dist = distanceFor(Math.max(p.w * 0.36, p.d * 0.62)) + 2
    moveTo(new THREE.Vector3(p.x, 0.8, p.z), new THREE.Vector3(p.x + dist * 0.12, 0.8 + dist * 0.42, p.z + dist * 0.88))
  }

  /** Keyboard focus: ring the plant and bring it into view. */
  function visit(id) {
    mark(id)
    const p = plants.get(id)
    if (!p) return
    const { x, z } = p.mesh.position
    moveTo(new THREE.Vector3(x, 1, z), new THREE.Vector3(x + 0.7, 2.6, z + 5))
  }

  /* ---------- drawing ---------- */

  function tick(now) {
    frame = 0
    if (paused) return
    let busy = !calm
    if (fly) {
      const k = Math.min(1, (now - fly.t0) / 850)
      const e = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2
      controls.target.lerpVectors(fly.from, fly.to, e)
      camera.position.lerpVectors(fly.start, fly.end, e)
      if (k === 1) fly = null
      busy = true
    }
    controls.update()
    camera.updateMatrixWorld()
    followPointer()
    if (!calm) {
      const s = now / 1000
      for (const p of plants.values()) {
        const k = p.born ? Math.min(1, Math.max(0.01, (now - p.born) / 700)) : 1
        p.mesh.scale.setScalar(k === 1 ? (p === plants.get(marked) ? 1.12 : 1) : 1 + 1.9 * (k - 1) ** 3 + 0.9 * (k - 1) ** 2)
        p.mesh.rotation.z = Math.sin(s * 1.1 + p.phase) * 0.028
      }
      if (fireflies) {
        fireflies.rotation.y = s * 0.03
        fireflies.position.y = Math.sin(s * 0.7) * 0.18
        fireflies.material.opacity = 0.6 + Math.sin(s * 2.1) * 0.35
      }
    }
    paintFrame()
    if (busy) draw()
  }

  function draw() {
    if (paused) {
      // Behind a popup: one still frame, so the garden is never blank or out of date.
      if (!still) still = requestAnimationFrame(() => { still = 0; controls.update(); paintFrame() })
    } else if (!frame) frame = requestAnimationFrame(tick)
  }

  const resize = new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: h } = host
    if (!w || !h) return
    renderer.setSize(w, h)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    draw()
  })
  {
    const { clientWidth: w, clientHeight: h } = host
    renderer.setSize(w || 1, h || 1)
    camera.aspect = (w || 1) / (h || 1)
    camera.updateProjectionMatrix()
  }
  resize.observe(host)
  controls.addEventListener('change', () => { if (!paused) draw() })
  controls.addEventListener('start', () => { fly = null })

  /* ---------- pointer ---------- */

  /*
   * Picking works on what is seen, in screen pixels. Boxes in the scene overlap
   * once a garden is full, and then the wrong plant answers.
   */
  let down = null

  function inside(sprite, x, y, position = sprite.position, [w, h] = [sprite.scale.x, sprite.scale.y]) {
    const at = onScreen(position)
    if (at.depth <= 0) return 0
    return Math.abs(x - at.x) < (w * at.ppu) / 2 && Math.abs(y - at.y) < (h * at.ppu) / 2 ? at.depth : 0
  }

  function under({ x, y, touch }) {
    let best = null
    let score = Infinity
    for (const [id, p] of plants) {
      const foot = onScreen(p.mesh.position)
      if (foot.depth <= 0) continue
      // Tested where the label rests, not where pointing at it has put it. Otherwise
      // it would move away from the pointer, drop back, and flicker.
      if (readable(p.tag, onScreen(p.home))) {
        const depth = inside(p.tag, x, y, p.home, p.tag.userData.size)
        if (depth && depth / 1e4 - 1 < score) { score = depth / 1e4 - 1; best = { id } }
      }
      const head = onScreen(p.mesh.position.clone().setY(SOIL_Y + p.top))
      const dx = head.x - foot.x
      const dy = head.y - foot.y
      const k = Math.min(1, Math.max(0, ((x - foot.x) * dx + (y - foot.y) * dy) / (dx * dx + dy * dy || 1)))
      const away = Math.hypot(x - foot.x - dx * k, y - foot.y - dy * k)
      if (away < Math.max(touch ? 24 : 13, foot.ppu * 0.36) && away < score) { score = away; best = { id } }
    }
    if (best) return best
    // Nothing else here: the enlarged label still belongs to its plant.
    const open = plants.get(marked)
    if (open && inside(open.tag, x, y)) return { id: marked }
    const sign = signs.find((o) => o.visible && inside(o, x, y))
    return sign ? { bed: sign.userData.bed } : null
  }

  /** Follow the pointer once per frame, so it stays right while the camera moves. */
  function followPointer() {
    if (!pointer || down || fly) return
    const found = under(pointer)
    el.style.cursor = found ? 'pointer' : 'grab'
    const id = found?.id || null
    if (id !== hovered) { hovered = id; mark(id) }
  }

  const spot = (e) => {
    const r = el.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top, touch: e.pointerType === 'touch' }
  }
  const onDown = (e) => { down = [e.clientX, e.clientY]; el.style.cursor = 'grabbing' }
  const onUp = (e) => {
    const start = down
    down = null
    if (!start || e.button || Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 6) return
    const found = under(spot(e))
    if (found?.bed) focusBed(found.bed)
    else if (found?.id) onPick(found.id)
  }
  const onMove = (e) => {
    if (e.pointerType === 'touch') return
    pointer = spot(e)
    draw()
  }
  const onLeave = () => { pointer = null; down = null; if (hovered) { hovered = null; mark(null) } }
  /** Double-click empty ground to move in on that spot. */
  const onDouble = (e) => {
    const at = spot(e)
    if (under(at)) return
    const ray = new THREE.Raycaster()
    ray.setFromCamera(new THREE.Vector2((at.x / host.clientWidth) * 2 - 1, 1 - (at.y / host.clientHeight) * 2), camera)
    const ground = ray.ray.intersectPlane(new THREE.Plane(UP, -SOIL_Y), new THREE.Vector3())
    if (ground && ground.length() < plan.radius + 6) zoom(0.45, ground)
  }
  el.addEventListener('pointerdown', onDown)
  el.addEventListener('pointerup', onUp)
  el.addEventListener('pointercancel', onLeave)
  el.addEventListener('pointermove', onMove)
  el.addEventListener('pointerleave', onLeave)
  el.addEventListener('dblclick', onDouble)

  return {
    update,
    visit,
    mark,
    focusBed,
    overview,
    zoom,
    setPaused(value) {
      paused = value
      if (value) onLeave()
      else draw()
    },
    dispose() {
      paused = true
      cancelAnimationFrame(frame)
      cancelAnimationFrame(still)
      resize.disconnect()
      controls.dispose()
      clear()
      cache.forEach((g) => g.dispose())
      solid.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      el.remove()
    },
  }
}
