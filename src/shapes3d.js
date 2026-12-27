/** Small coloured shapes shared by the garden beds and the land around them. */
import * as THREE from 'three'
import { hash } from './beds.js'

export function paint(geometry, color) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry
  g.deleteAttribute('uv')
  const c = new THREE.Color(color)
  const n = g.attributes.position.count
  const data = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) data.set([c.r, c.g, c.b], i * 3)
  g.setAttribute('color', new THREE.BufferAttribute(data, 3))
  return g
}

export const ball = (r, color, x = 0, y = 0, z = 0, sy = 1) => paint(new THREE.IcosahedronGeometry(r, 1).scale(1, sy, 1).translate(x, y, z), color)

/** Flat pointed leaf or petal growing out from the origin. */
export function blade(len, width, color, tilt, turn, thick = 0.035) {
  return paint(
    new THREE.SphereGeometry(0.5, 7, 5).scale(len, thick, width).translate(len / 2, 0, 0).rotateZ(tilt).rotateY(turn),
    color,
  )
}

export const rand = (key) => (hash(key) % 1000) / 1000

export function stone(size, color, key, x, y, z) {
  return paint(
    new THREE.DodecahedronGeometry(size)
      .scale(1 + rand(`${key}a`) * 0.45, 0.72 + rand(`${key}b`) * 0.3, 0.95 + rand(`${key}c`) * 0.25)
      .rotateY(rand(`${key}d`) * 6)
      .translate(x, y, z),
    color,
  )
}

export function grassTuft(look, key, x, z, size = 1) {
  return Array.from({ length: 5 }, (_, i) => {
    const h = (0.2 + rand(`${key}${i}`) * 0.2) * size
    return paint(
      new THREE.ConeGeometry(0.035 * size, h, 3).translate(0, h / 2, 0).rotateZ(0.12 + rand(`${key}t${i}`) * 0.4).rotateY(i * 1.3).translate(x, 0, z),
      look.blade[i % 2],
    )
  })
}

/** Rounded bush made of a few overlapping clumps, with a pinch of blossom on some. */
export function shrub(look, key, x, z, size) {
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

/** Right half of a leaf's outline, from stem to tip. The other half mirrors it. */
const MAPLE = [[0.035, -1.05], [0.035, -0.5], [0.42, -0.6], [0.4, -0.4], [0.98, -0.16], [0.82, 0], [0.92, 0.3], [0.56, 0.2], [0.3, 0.14], [0.38, 0.66], [0.2, 0.58], [0, 1]]
const OVAL = [[0.03, -1.15], [0.03, -0.72], [0.3, -0.5], [0.44, -0.12], [0.36, 0.34], [0.16, 0.74], [0, 1]]

/** Flat leaf on the ground plane; `fold` lifts its two halves along the middle. */
function leaf(outline, size, fold = 0) {
  const turned = outline.slice(0, -1).reverse().map(([x, y]) => [-x, y])
  const shape = new THREE.Shape([...outline, ...turned].map(([x, y]) => new THREE.Vector2(x * size, y * size)))
  const g = new THREE.ShapeGeometry(shape)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) p.setZ(i, Math.abs(p.getX(i)) * fold)
  return g.rotateX(-Math.PI / 2)
}
export const mapleLeaf = (size) => leaf(MAPLE, size)
export const ovalLeaf = (size) => leaf(OVAL, size, 0.45)

/** Tall sunflower facing the beds. */
export function sunflower(look, key, x, z, h, size = 1) {
  const parts = [paint(new THREE.CylinderGeometry(0.02 * size, 0.03 * size, h, 5).translate(x, h / 2, z), look.fern[0])]
  const face = (g) => g.rotateX(-0.3).rotateY((rand(key) - 0.5) * 0.9).translate(x, h, z + 0.03)
  for (let i = 0; i < 12; i++) {
    parts.push(paint(face(new THREE.SphereGeometry(0.5, 5, 4).scale(0.18 * size, 0.07 * size, 0.03).translate(0.16 * size, 0, 0).rotateZ((i / 12) * Math.PI * 2)), look.wild[0]))
  }
  parts.push(paint(face(new THREE.SphereGeometry(0.1 * size, 8, 5).scale(1, 1, 0.5).translate(0, 0, 0.02)), '#5a3a20'))
  for (const s of [-1, 1]) parts.push(blade(0.26 * size, 0.13 * size, look.fern[1], 0.35, s > 0 ? 0.4 : 2.7).translate(x, h * (0.45 + s * 0.09), z))
  return parts
}

/** Low rosette of arching fronds. */
export function fern(look, key, x, z, size, y = 0) {
  return Array.from({ length: 7 }, (_, i) => (
    blade(size, size * 0.26, look.fern[i % 2], 0.35 + rand(`${key}${i}`) * 0.55, i * 0.9 + rand(key) * 3).translate(x, y, z)
  ))
}
