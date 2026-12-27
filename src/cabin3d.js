/** The log cabin at the back of the garden: porch, shingle roof with moss, stone chimney. */
import * as THREE from 'three'
import { ball, fern, paint, rand, stone, sunflower } from './shapes3d.js'

const WALL = 1.6 // wall height
const RIDGE = 3 // roof height
const HALF = 1.62 // half the width
const [BACK, FRONT, PORCH] = [-1.35, 1.05, 2]
export const CHIMNEY = [1.05, 3.6, -0.55]
export const LANTERN = [0.5, 1.28, FRONT + 0.32]

const box = (w, h, d, color, x, y, z) => paint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), color)
const log = (len, r, color, x, y, z, along) => {
  const g = new THREE.CylinderGeometry(r, r, len, 7)
  if (along === 'x') g.rotateZ(Math.PI / 2)
  else if (along === 'z') g.rotateX(Math.PI / 2)
  return paint(g.translate(x, y, z), color)
}

/** Faces +z, standing on y = 0. `glow` holds the window panes, which light up at night. */
export function cabinParts(look) {
  const parts = []
  const glow = []
  const timber = (i) => look.log[Math.floor(rand(`log${i}`) * look.log.length)]
  const depth = FRONT - BACK
  const mid = (FRONT + BACK) / 2

  // Fieldstone footing
  for (let i = 0; i < 40; i++) {
    const side = i % 4
    const k = rand(`fs${i}`) * 2 - 1
    const [x, z] = side < 2 ? [k * HALF, side ? BACK : FRONT] : [side === 2 ? -HALF : HALF, mid + (k * depth) / 2]
    parts.push(stone(0.15 + rand(`fr${i}`) * 0.05, look.stone[i % look.stone.length], `f${i}`, x, 0.08, z))
  }

  // Round logs, crossing at the corners, over a dark core that closes the gaps
  parts.push(box(HALF * 2 - 0.1, WALL, depth - 0.1, look.logDark, 0, WALL / 2 + 0.05, mid))
  const r = 0.115
  for (let i = 0; i < 7; i++) {
    const y = 0.25 + i * 0.205
    for (const z of [BACK, FRONT]) parts.push(log(HALF * 2 + 0.36, r, timber(`${i}${z}`), 0, y, z, 'x'))
    for (const x of [-HALF, HALF]) parts.push(log(depth + 0.36, r, timber(`${i}${x}`), x, y + 0.1, mid, 'z'))
  }
  // Gables of shorter and shorter logs
  for (let y = WALL + 0.1, i = 0; y < RIDGE - 0.2; y += 0.2, i++) {
    const len = HALF * 2 * (1 - (y - WALL + 0.06) / (RIDGE - WALL))
    for (const z of [BACK, FRONT]) parts.push(log(len, r, timber(`g${i}${z}`), 0, y, z, 'x'))
  }

  // Roof: overlapping rows of hand-split shingles, mossy in places
  const run = HALF + 0.42
  const drop = (RIDGE - WALL) * (run / HALF)
  const slope = Math.atan2(drop, run)
  const length = Math.hypot(run, drop)
  const from = BACK - 0.35
  const to = PORCH + 0.18
  for (const side of [-1, 1]) {
    const lay = (g, along, z, lift) => g
      .translate(along, lift, 0).rotateZ(-slope).translate(0, RIDGE + 0.1, z).scale(side, 1, 1)
    parts.push(paint(lay(new THREE.BoxGeometry(length, 0.07, to - from), length / 2, (from + to) / 2, 0), look.logDark))
    const rows = 8
    const across = 15
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < across; j++) {
        const key = `sh${side}${i}-${j}`
        const wide = (to - from) / across
        const mossy = rand(`${key}m`) > 0.9 - (i / rows) * 0.16
        const g = new THREE.BoxGeometry(length / rows + 0.1, 0.055, wide * 0.94).rotateZ(0.09)
        parts.push(paint(
          lay(g, (i + 0.5) * (length / rows) + (rand(key) - 0.5) * 0.05, from + (j + 0.5) * wide, 0.075),
          mossy ? look.moss[j % 2] : look.shingle[Math.floor(rand(`${key}c`) * look.shingle.length)],
        ))
      }
    }
    // Barge boards along the gable edges
    for (const z of [from, to]) parts.push(paint(lay(new THREE.BoxGeometry(length + 0.06, 0.17, 0.07), length / 2, z, 0), look.trim))
  }
  parts.push(log(to - from + 0.1, 0.1, look.logDark, 0, RIDGE + 0.17, (from + to) / 2, 'z'))

  // Porch: deck, posts with braces, rails, two steps
  for (let i = 0; i < 6; i++) parts.push(box(HALF * 2 + 0.3, 0.07, 0.16, look.plank[i % 2], 0, 0.2, FRONT + 0.16 + i * 0.165))
  parts.push(box(HALF * 2 + 0.2, 0.17, 0.85, look.logDark, 0, 0.085, FRONT + 0.52))
  for (const side of [-1, 1]) {
    const x = side * (HALF + 0.02)
    parts.push(log(WALL - 0.1, 0.075, look.trim, x, 0.95, PORCH - 0.06, 'y'))
    parts.push(log(0.95, 0.045, look.trim, side * 1.12, 0.78, PORCH - 0.06, 'x'), log(0.95, 0.045, look.trim, side * 1.12, 0.42, PORCH - 0.06, 'x'))
    for (let i = 0; i < 4; i++) parts.push(log(0.36, 0.03, look.trim, side * (0.74 + i * 0.21), 0.6, PORCH - 0.06, 'y'))
    parts.push(log(0.5, 0.06, look.trim, side * 0.65, 0.58, PORCH - 0.06, 'y'))
  }
  parts.push(log(HALF * 2 + 0.3, 0.08, look.trim, 0, WALL + 0.05, PORCH - 0.06, 'x'))
  parts.push(box(1.05, 0.1, 0.24, look.plank[1], 0, 0.12, PORCH + 0.12), box(1.15, 0.06, 0.24, look.plank[0], 0, 0.04, PORCH + 0.32))

  // Door of upright planks
  const wall = FRONT + r
  for (let i = 0; i < 4; i++) parts.push(box(0.135, 1.05, 0.06, i % 2 ? look.door[0] : look.door[1], -0.21 + i * 0.14, 0.77, wall + 0.02))
  for (const x of [-0.33, 0.33]) parts.push(box(0.09, 1.16, 0.1, look.trim, x, 0.8, wall + 0.02))
  parts.push(box(0.75, 0.1, 0.1, look.trim, 0, 1.36, wall + 0.02), box(0.5, 0.06, 0.03, look.logDark, 0, 1.08, wall + 0.06), box(0.5, 0.06, 0.03, look.logDark, 0, 0.5, wall + 0.06))
  parts.push(ball(0.035, look.wild[1], 0.18, 0.78, wall + 0.08))

  // Windows with shutters and flower boxes; the same window on each side wall
  const pane = (w, h, x, y, z, turn = 0) => {
    const put = (g) => g.rotateY(turn).translate(x, y, z)
    glow.push(paint(put(new THREE.BoxGeometry(w, h, 0.05)), '#ffffff'))
    const bar = (bw, bh, bx, by) => parts.push(paint(put(new THREE.BoxGeometry(bw, bh, 0.09).translate(bx, by, 0.01)), look.trim))
    bar(w + 0.14, 0.07, 0, h / 2 + 0.02); bar(w + 0.14, 0.07, 0, -h / 2 - 0.02)
    bar(0.07, h, w / 2 + 0.03, 0); bar(0.07, h, -w / 2 - 0.03, 0)
    bar(0.035, h, 0, 0); bar(w, 0.035, 0, 0)
    for (const s of [-1, 1]) parts.push(paint(put(new THREE.BoxGeometry(0.17, h + 0.1, 0.05).translate(s * (w / 2 + 0.16), 0, 0.02)), look.door[0]))
    parts.push(paint(put(new THREE.BoxGeometry(w + 0.24, 0.12, 0.17).translate(0, -h / 2 - 0.12, 0.1)), look.plank[0]))
    for (let i = 0; i < 6; i++) {
      const bx = (i / 5 - 0.5) * (w + 0.1)
      parts.push(put(ball(0.07, look.fern[i % 2], bx, -h / 2 - 0.03, 0.11)), put(ball(0.045, look.wild[(i * 3) % look.wild.length], bx + 0.02, -h / 2 + 0.03 + rand(`wb${i}`) * 0.04, 0.14)))
    }
  }
  for (const x of [-0.98, 0.98]) pane(0.42, 0.46, x, 0.98, wall + 0.02)
  for (const side of [-1, 1]) pane(0.55, 0.46, side * (HALF + r + 0.02), 0.98, mid, side * (Math.PI / 2))
  // Round window under the ridge
  glow.push(paint(new THREE.CylinderGeometry(0.17, 0.17, 0.06, 14).rotateX(Math.PI / 2).translate(0, 2.12, wall + 0.02), '#ffffff'))
  parts.push(paint(new THREE.TorusGeometry(0.19, 0.04, 5, 16).translate(0, 2.12, wall + 0.04), look.trim), box(0.03, 0.34, 0.09, look.trim, 0, 2.12, wall + 0.02), box(0.34, 0.03, 0.09, look.trim, 0, 2.12, wall + 0.02))

  // Chimney of rounded stones
  const [cx, top, cz] = CHIMNEY
  for (let y = 1.5, i = 0; y < top - 0.12; y += 0.17, i++) {
    for (let j = 0; j < 4; j++) {
      const a = j * 1.571 + (i % 2) * 0.78
      parts.push(stone(0.155, look.stone[(i + j) % look.stone.length], `c${i}${j}`, cx + Math.cos(a) * 0.14, y, cz + Math.sin(a) * 0.14))
    }
  }
  parts.push(box(0.56, 0.08, 0.56, look.stone[1], cx, top - 0.05, cz), box(0.26, 0.12, 0.26, look.logDark, cx, top + 0.02, cz))

  // Lantern by the door
  const [lx, ly, lz] = LANTERN
  parts.push(box(0.03, 0.03, 0.3, look.logDark, lx, ly + 0.16, lz - 0.1), box(0.15, 0.03, 0.15, look.logDark, lx, ly + 0.09, lz), box(0.13, 0.03, 0.13, look.logDark, lx, ly - 0.09, lz))
  glow.push(paint(new THREE.BoxGeometry(0.1, 0.15, 0.1).translate(lx, ly, lz), '#ffffff'))

  // Stacked firewood, a barrel, ferns against the wall
  for (let row = 0; row < 4; row++) {
    for (let i = 0; i < 6 - row; i++) {
      const z = -0.85 + i * 0.2 + row * 0.1
      parts.push(log(0.5, 0.1, look.logDark, -HALF - 0.48, 0.12 + row * 0.17, z, 'x'), log(0.02, 0.085, look.plank[1], -HALF - 0.74, 0.12 + row * 0.17, z, 'x'))
    }
  }
  parts.push(paint(new THREE.CylinderGeometry(0.2, 0.18, 0.5, 10).translate(HALF + 0.42, 0.25, 0.85), look.plank[0]))
  for (const y of [0.12, 0.38]) parts.push(paint(new THREE.CylinderGeometry(0.21, 0.21, 0.04, 10).translate(HALF + 0.42, y, 0.85), look.logDark))
  for (const [x, z] of [[-HALF - 0.35, 0.9], [HALF + 0.35, -0.2], [HALF + 0.3, -1.1], [-1.35, PORCH + 0.25], [1.35, PORCH + 0.25]]) parts.push(...fern(look, `cf${x}${z}`, x, z, 0.36))
  return { parts, glow }
}

/** What the season leaves by the door. Same place and scale as the cabin. */
export function seasonParts(look) {
  const parts = []
  if (look.season === 'summer') {
    // Sunflowers against the wall, and a parasol over a picnic blanket
    for (const [x, z, h] of [[-1.95, 0.75, 1.35], [-2.2, 0.35, 1.1], [2.0, 1.6, 1.15]]) parts.push(...sunflower(look, `cs${x}`, x, z, h, 1.1))
    const [px, pz] = [-2.3, 2.15]
    for (let i = 0; i < 24; i++) parts.push(box(0.2, 0.03, 0.2, look.cloth[(i + Math.floor(i / 6)) % 2], px - 0.5 + (i % 6) * 0.2, 0.03, pz - 0.1 + Math.floor(i / 6) * 0.2))
    parts.push(log(1.5, 0.028, look.trim, px, 0.75, pz - 0.2, 'y'))
    for (let i = 0; i < 10; i++) {
      parts.push(paint(new THREE.ConeGeometry(0.78, 0.34, 2, 1, true, (i / 10) * Math.PI * 2, Math.PI / 5).translate(px, 1.45, pz - 0.2), look.cloth[i % 2]))
    }
    parts.push(box(0.26, 0.16, 0.18, look.plank[0], px + 0.3, 0.12, pz + 0.3), ball(0.05, look.fruit, px - 0.15, 0.09, pz + 0.25), ball(0.05, look.wild[1], px - 0.04, 0.09, pz + 0.33))
  }
  if (look.season === 'autumn') {
    // Pumpkins by the steps
    for (const [x, z, r] of [[-0.85, 2.35, 0.24], [-1.22, 2.5, 0.17], [-1.0, 2.68, 0.13], [0.9, 2.4, 0.2], [1.24, 2.52, 0.14]]) {
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2
        parts.push(paint(new THREE.SphereGeometry(r * 0.62, 7, 6).scale(1, 1.15, 1).translate(x + Math.cos(a) * r * 0.5, r * 0.66, z + Math.sin(a) * r * 0.5), look.pumpkin[i % 2]))
      }
      parts.push(log(r * 0.6, 0.025, look.blade[0], x, r * 1.55, z, 'y'))
    }
  }
  if (look.season === 'winter') {
    // Snow on the ridge, the chimney and the woodpile; a wreath; a snowman
    parts.push(log(PORCH - BACK + 0.6, 0.15, look.snow, 0, RIDGE + 0.2, (BACK + PORCH) / 2, 'z'))
    parts.push(paint(new THREE.SphereGeometry(0.5, 8, 5).scale(0.6, 0.16, 0.6).translate(CHIMNEY[0], CHIMNEY[1] - 0.02, CHIMNEY[2]), look.snow))
    parts.push(paint(new THREE.SphereGeometry(0.5, 8, 5).scale(0.62, 0.24, 1.1).translate(-HALF - 0.48, 0.74, -0.35), look.snow))
    parts.push(paint(new THREE.TorusGeometry(0.13, 0.045, 6, 14).translate(0, 1.04, FRONT + 0.21), look.pine[0]))
    for (let i = 0; i < 6; i++) parts.push(ball(0.022, look.wild[0], Math.cos(i * 1.05) * 0.13, 1.04 + Math.sin(i * 1.05) * 0.13, FRONT + 0.26))
    const [x, z] = [-1.95, 2.55]
    parts.push(ball(0.36, look.snow, x, 0.3, z, 0.92), ball(0.26, look.snow, x, 0.78, z), ball(0.19, look.snow, x, 1.13, z))
    parts.push(paint(new THREE.ConeGeometry(0.035, 0.2, 6).rotateX(Math.PI / 2).translate(x, 1.12, z + 0.26), '#e8833a'))
    for (const s of [-1, 1]) {
      parts.push(ball(0.022, '#22262c', x + s * 0.065, 1.19, z + 0.17))
      parts.push(paint(new THREE.CylinderGeometry(0.012, 0.02, 0.5, 5).rotateZ(-s * 1.05).translate(x + s * 0.43, 0.94, z), look.trunk))
    }
    for (let i = 0; i < 3; i++) parts.push(ball(0.025, '#22262c', x, 0.68 + i * 0.1, z + 0.25 - Math.abs(i - 1) * 0.012))
    parts.push(paint(new THREE.TorusGeometry(0.17, 0.045, 5, 12).rotateX(Math.PI / 2).translate(x, 0.99, z), look.wild[0]))
    parts.push(paint(new THREE.CylinderGeometry(0.23, 0.23, 0.025, 12).translate(x, 1.28, z), '#2b3036'), paint(new THREE.CylinderGeometry(0.14, 0.15, 0.22, 12).translate(x, 1.4, z), '#2b3036'))
  }
  return parts
}
