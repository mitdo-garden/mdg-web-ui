/**
 * The animals that a tempo can be, next to the plants. Each is sculpted once: soft round forms melt into one body, which becomes a smooth mesh. Every
 * confidence level is that same body in another size and strength of colour. The popups show a picture of the same mesh.
 * Animals stand on y 0 and look towards +z.
 */
import * as THREE from 'three'

export const ANIMALS = ['rabbit', 'chicken', 'cat', 'sheep', 'duck', 'fox']

// Size and paleness for each confidence level.
const SIZE = [0.39, 0.56, 0.8, 1.06, 1.38]
const PALE = [0.75, 0.55, 0.28, 0.06, 0]
const DULL = '#b1aa9c'
const FADED = '#a9945f'

const DARK = '#2a2024'
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
const long = (x, y, z) => Math.sqrt(x * x + y * y + z * z) // much faster than Math.hypot
const both = (make) => [-1, 1].flatMap(make)
const step = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t) }

/* ---------- forms: each gives the distance from a point to its skin ---------- */

/** Egg shape. `melt` is how softly it joins the others, `turn` leans it around x and z, `curls` makes wool. */
function egg(color, [x, y, z], [a, b, c], { melt = 0.06, turn = [0, 0], curls = 0 } = {}) {
  const [cx, sx, cz, sz] = [Math.cos(turn[0]), Math.sin(turn[0]), Math.cos(turn[1]), Math.sin(turn[1])]
  return {
    color: rgb(color), melt,
    far(px, py, pz) {
      const right = px - x
      const up = py - y
      const u = right * cz + up * sz
      const side = up * cz - right * sz
      const v = side * cx + (pz - z) * sx
      const w = (pz - z) * cx - side * sx
      const k0 = long(u / a, v / b, w / c)
      const k1 = long(u / (a * a), v / (b * b), w / (c * c))
      const d = k1 < 1e-6 ? -Math.min(a, b, c) : (k0 * (k0 - 1)) / k1
      return curls ? d - curls * (Math.sin(px * 27 + 1) * Math.sin(py * 27) * Math.sin(pz * 27 + 2) + 0.4) : d
    },
  }
}

/** Limb from one point to another, thicker or thinner towards its end. `swing` 1 or -1: a leg that steps, in turns. */
function limb(color, from, to, r1, r2, { melt = 0.05, swing = 0 } = {}) {
  const dir = to.map((v, i) => v - from[i])
  const len = dir[0] ** 2 + dir[1] ** 2 + dir[2] ** 2
  return {
    color: rgb(color), melt, swing, hip: from[1],
    far(px, py, pz) {
      const u = px - from[0]
      const v = py - from[1]
      const w = pz - from[2]
      const t = Math.min(1, Math.max(0, (u * dir[0] + v * dir[1] + w * dir[2]) / len))
      return long(u - dir[0] * t, v - dir[1] * t, w - dir[2] * t) - r1 - (r2 - r1) * t
    },
  }
}

/** Colour on the skin inside an egg shape, without changing the form. */
const mark = (color, at, size, turn) => ({ color: rgb(color), far: egg(color, at, size, { turn }).far })

/* ---------- the animals ---------- */

const legs = (color, x, front, back, y, r, end) => both((s) => [
  limb(color, [s * x, y, front], [s * x, end, front + 0.01], r, end, { swing: s }),
  limb(color, [s * x, y, back], [s * x, end, back], r * 1.1, end, { swing: -s }),
])

/**
 * `forms` melt together, `marks` colour them. `eyes` are [x, y, size]; `nose` is [y, width, colour].
 * `collar` is [y, z, radius, tilt] of the ribbon the best known ones wear.
 */
const ANIMAL = {
  chicken: {
    forms: [
      egg('#fffaf0', [0, 0.4, -0.02], [0.235, 0.225, 0.27]),
      limb('#fffaf0', [0, 0.48, -0.2], [0, 0.7, -0.4], 0.14, 0.05, { melt: 0.1 }),
      limb('#fffaf0', [0, 0.5, 0.09], [0, 0.8, 0.15], 0.17, 0.145, { melt: 0.1 }),
      ...both((s) => [egg('#f1dfc0', [s * 0.215, 0.43, -0.05], [0.05, 0.125, 0.19], { melt: 0.02, turn: [0.35, 0] })]),
      ...[[0.955, 0.2, 0.045], [0.985, 0.13, 0.055], [0.95, 0.055, 0.045]].map(([y, z, r]) => egg('#e5383b', [0, y, z], [0.032, r * 1.25, r], { melt: 0.02 })),
      egg('#e5383b', [0, 0.69, 0.3], [0.035, 0.06, 0.03], { melt: 0.01 }),
      limb('#f7a531', [0, 0.79, 0.27], [0, 0.765, 0.375], 0.05, 0.016, { melt: 0.01 }),
      ...both((s) => [limb('#f7a531', [s * 0.1, 0.22, 0], [s * 0.1, 0.035, 0.01], 0.034, 0.03, { melt: 0.02, swing: s }), limb('#f7a531', [s * 0.1, 0.03, 0], [s * 0.1, 0.03, 0.09], 0.032, 0.036, { melt: 0.02, swing: s })]),
    ],
    marks: [mark('#ffc3b5', [0.12, 0.745, 0.25], [0.04, 0.03, 0.08]), mark('#ffc3b5', [-0.12, 0.745, 0.25], [0.04, 0.03, 0.08])],
    eyes: [0.082, 0.835, 0.029], collar: [0.6, 0.11, 0.18, 0.2],
  },
  duck: {
    forms: [
      egg('#b98253', [0, 0.32, -0.06], [0.225, 0.185, 0.32]),
      limb('#f7efe0', [0, 0.36, -0.3], [0, 0.48, -0.47], 0.1, 0.03, { melt: 0.08 }),
      egg('#8a5636', [0, 0.35, 0.13], [0.19, 0.18, 0.17], { melt: 0.08 }),
      ...both((s) => [egg('#e0cdb2', [s * 0.2, 0.37, -0.1], [0.05, 0.11, 0.23], { melt: 0.02, turn: [0.12, 0] })]),
      limb('#23a066', [0, 0.45, 0.17], [0, 0.74, 0.21], 0.115, 0.13, { melt: 0.06 }),
      egg('#23a066', [0, 0.77, 0.22], [0.165, 0.155, 0.165], { melt: 0.04 }),
      egg('#ffb932', [0, 0.725, 0.41], [0.085, 0.032, 0.11], { melt: 0.015 }),
      ...both((s) => [limb('#f58f2c', [s * 0.1, 0.18, 0.01], [s * 0.1, 0.035, 0.02], 0.034, 0.03, { melt: 0.02, swing: s }), egg('#f58f2c', [s * 0.1, 0.025, 0.08], [0.065, 0.027, 0.085], { melt: 0.02 })]),
    ],
    marks: [mark('#ffffff', [0, 0.53, 0.18], [0.3, 0.03, 0.3]), ...both((s) => [mark('#3f78e0', [s * 0.27, 0.36, -0.23], [0.06, 0.045, 0.07])])],
    eyes: [0.095, 0.805, 0.031], collar: [0.5, 0.17, 0.14, 0.12],
  },
  rabbit: {
    forms: [
      egg('#dbb083', [0, 0.27, -0.11], [0.19, 0.2, 0.25]),
      egg('#dbb083', [0, 0.34, 0.06], [0.145, 0.17, 0.13], { melt: 0.1 }),
      ...both((s) => [
        egg('#dbb083', [s * 0.14, 0.18, -0.16], [0.09, 0.14, 0.16], { melt: 0.04 }),
        egg('#f8ecdc', [s * 0.135, 0.045, -0.03], [0.055, 0.045, 0.15], { melt: 0.02 }),
        limb('#dbb083', [s * 0.075, 0.24, 0.12], [s * 0.075, 0.045, 0.17], 0.055, 0.045, { melt: 0.03 }),
        egg('#dbb083', [s * 0.095, 0.98, 0.09], [0.062, 0.24, 0.036], { melt: 0.03, turn: [-0.12, -s * 0.17] }),
        egg('#f8ecdc', [s * 0.055, 0.575, 0.3], [0.07, 0.055, 0.055], { melt: 0.03 }),
      ]),
      egg('#dbb083', [0, 0.64, 0.14], [0.195, 0.18, 0.19], { melt: 0.05 }),
      egg('#ffffff', [0, 0.25, -0.37], [0.085, 0.085, 0.08], { melt: 0.02, curls: 0.012 }),
    ],
    marks: [
      mark('#f8ecdc', [0, 0.3, 0.2], [0.1, 0.17, 0.12]), ...both((s) => [mark('#f4aaa9', [s * 0.1, 1.0, 0.125], [0.034, 0.18, 0.03], [-0.12, -s * 0.17]), mark('#f8ecdc', [s * 0.075, 0.03, 0.2], [0.07, 0.04, 0.1]), mark('#f3b7a2', [s * 0.15, 0.59, 0.27], [0.045, 0.035, 0.09])]),
    ],
    eyes: [0.1, 0.675, 0.036], nose: [0.625, 0.026, '#e8777c'], collar: [0.47, 0.09, 0.15, 0.2],
  },
  cat: {
    forms: [
      egg('#f6a64b', [0, 0.35, -0.1], [0.165, 0.16, 0.29]),
      egg('#f6a64b', [0, 0.39, 0.12], [0.145, 0.17, 0.14], { melt: 0.08 }),
      egg('#f6a64b', [0, 0.69, 0.22], [0.235, 0.195, 0.19], { melt: 0.05 }),
      ...both((s) => [
        limb('#f6a64b', [s * 0.145, 0.8, 0.2], [s * 0.19, 0.95, 0.18], 0.075, 0.02, { melt: 0.03 }),
        egg('#fff5e6', [s * 0.05, 0.63, 0.385], [0.065, 0.05, 0.05], { melt: 0.03 }),
      ]),
      ...legs('#f6a64b', 0.095, 0.15, -0.28, 0.28, 0.062, 0.05),
      limb('#f6a64b', [0, 0.4, -0.35], [0, 0.55, -0.53], 0.05, 0.047), limb('#f6a64b', [0, 0.55, -0.53], [0, 0.78, -0.53], 0.047, 0.045), limb('#fff5e6', [0, 0.78, -0.53], [0, 0.89, -0.45], 0.045, 0.042),
    ],
    marks: [
      ...[-0.29, -0.16, -0.03].map((z) => mark('#de7f28', [0, 0.52, z], [0.2, 0.13, 0.03])),
      ...[-0.07, 0, 0.07].map((x) => mark('#de7f28', [x, 0.87, 0.3], [0.018, 0.09, 0.12])),
      mark('#de7f28', [0, 0.63, -0.53], [0.1, 0.03, 0.1]), mark('#de7f28', [0, 0.73, -0.53], [0.1, 0.03, 0.1]),
      mark('#fff5e6', [0, 0.37, 0.27], [0.1, 0.16, 0.09]), ...both((s) => [mark('#f7aaa2', [s * 0.168, 0.875, 0.25], [0.04, 0.06, 0.05], [0, -s * 0.3]), mark('#fbbf9f', [s * 0.17, 0.635, 0.34], [0.05, 0.035, 0.09])]),
      mark('#fff5e6', [0, 0, -0.05], [0.4, 0.085, 0.6]),
    ],
    eyes: [0.1, 0.71, 0.039], nose: [0.665, 0.024, '#e8777c'], collar: [0.51, 0.16, 0.15, 0.25],
  },
  sheep: {
    forms: [
      egg('#fffdf5', [0, 0.47, -0.08], [0.27, 0.235, 0.34], { curls: 0.03 }),
      egg('#fffdf5', [0, 0.57, 0.12], [0.18, 0.17, 0.15], { melt: 0.08, curls: 0.02 }),
      egg('#fffdf5', [0, 0.47, -0.42], [0.06, 0.08, 0.06], { melt: 0.03, curls: 0.01 }),
      egg('#e8c7a9', [0, 0.68, 0.3], [0.13, 0.155, 0.145], { melt: 0.02, turn: [-0.2, 0] }),
      egg('#f3dcc6', [0, 0.605, 0.41], [0.085, 0.07, 0.065], { melt: 0.04 }),
      egg('#fffdf5', [0, 0.83, 0.22], [0.15, 0.09, 0.13], { melt: 0.03, curls: 0.025 }),
      ...both((s) => [egg('#e8c7a9', [s * 0.2, 0.7, 0.23], [0.1, 0.038, 0.055], { melt: 0.02, turn: [0, -s * 0.4] })]),
      ...legs('#8b6b58', 0.13, 0.12, -0.27, 0.3, 0.055, 0.046),
    ],
    marks: [...both((s) => [mark('#f2a793', [s * 0.105, 0.635, 0.4], [0.035, 0.028, 0.07])]), mark('#5b443a', [0, 0, -0.05], [0.4, 0.07, 0.6])],
    eyes: [0.07, 0.715, 0.032], nose: [0.625, 0.024, '#c97f77'], collar: [0.55, 0.2, 0.185, 0.5],
  },
  fox: {
    forms: [
      egg('#ee6c30', [0, 0.35, -0.1], [0.15, 0.15, 0.28]),
      egg('#ee6c30', [0, 0.4, 0.11], [0.135, 0.17, 0.135], { melt: 0.08 }),
      egg('#ee6c30', [0, 0.69, 0.18], [0.215, 0.17, 0.17], { melt: 0.05 }),
      limb('#fff6ea', [0, 0.645, 0.28], [0, 0.615, 0.46], 0.1, 0.036, { melt: 0.05 }),
      ...both((s) => [
        limb('#ee6c30', [s * 0.135, 0.79, 0.15], [s * 0.185, 1.0, 0.12], 0.08, 0.016, { melt: 0.03 }),
        egg('#fff6ea', [s * 0.135, 0.63, 0.2], [0.09, 0.075, 0.1], { melt: 0.04 }),
      ]),
      ...legs('#ee6c30', 0.088, 0.14, -0.27, 0.28, 0.058, 0.044),
      limb('#ee6c30', [0, 0.38, -0.33], [0, 0.44, -0.58], 0.055, 0.12, { melt: 0.05 }), limb('#fff6ea', [0, 0.46, -0.62], [0, 0.6, -0.84], 0.115, 0.02, { melt: 0.05 }),
    ],
    marks: [
      mark('#fff6ea', [0, 0.38, 0.26], [0.095, 0.17, 0.1]),
      ...both((s) => [mark('#4a2d28', [s * 0.19, 1.01, 0.12], [0.07, 0.075, 0.08]), mark('#ffd9c0', [s * 0.158, 0.875, 0.215], [0.036, 0.07, 0.045], [0, -s * 0.24])]),
      mark('#4a2d28', [0, 0, -0.05], [0.4, 0.15, 0.6]),
    ],
    eyes: [0.092, 0.715, 0.034], nose: [0.625, 0.034, DARK], collar: [0.51, 0.14, 0.145, 0.25],
  },
}

/* ---------- from forms to a mesh ---------- */

/** Distance to the whole body. */
function body(forms) {
  return (x, y, z) => {
    let d = 1e3
    for (const f of forms) {
      const e = f.far(x, y, z)
      const h = Math.max(0, f.melt - Math.abs(d - e)) / f.melt
      d = Math.min(d, e) - (h * h * f.melt) / 4
    }
    return d
  }
}

/** Skin of the body on a grid of `cell`: one point per cell that the skin passes, joined to its neighbours. */
function skin(far, cell) {
  const from = [-0.44, -0.06, -0.94]
  const [nx, ny, nz] = [0.88, 1.38, 1.56].map((v) => Math.ceil(v / cell) + 1)
  const at = (i, j, k) => i + nx * (j + ny * k)
  const field = new Float32Array(nx * ny * nz)
  // Blocks of 4 cells that are clearly inside or outside need no closer look.
  const B = 4
  for (let bk = 0; bk < nz; bk += B) for (let bj = 0; bj < ny; bj += B) for (let bi = 0; bi < nx; bi += B) {
    const middle = far(from[0] + (bi + 1.5) * cell, from[1] + (bj + 1.5) * cell, from[2] + (bk + 1.5) * cell)
    const clear = Math.abs(middle) > cell * 5
    for (let k = bk; k < Math.min(nz, bk + B); k++) for (let j = bj; j < Math.min(ny, bj + B); j++) for (let i = bi; i < Math.min(nx, bi + B); i++) {
      field[at(i, j, k)] = clear ? middle : far(from[0] + i * cell, from[1] + j * cell, from[2] + k * cell)
    }
  }
  const point = new Int32Array(field.length).fill(-1)
  const points = []
  const index = []
  const slope = (x, y, z) => {
    const e = 0.004
    const g = [far(x + e, y, z) - far(x - e, y, z), far(x, y + e, z) - far(x, y - e, z), far(x, y, z + e) - far(x, y, z - e)]
    const l = Math.hypot(...g) || 1
    return g.map((v) => v / l)
  }
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let n = 0
    const sum = [0, 0, 0]
    for (let axis = 0; axis < 3; axis++) for (let c = 0; c < 4; c++) {
      const a = [0, 0, 0]
      a[(axis + 1) % 3] = c & 1
      a[(axis + 2) % 3] = c >> 1
      const b = [...a]
      b[axis] = 1
      const va = field[at(i + a[0], j + a[1], k + a[2])]
      const vb = field[at(i + b[0], j + b[1], k + b[2])]
      if (va < 0 === vb < 0) continue
      a[axis] = va / (va - vb)
      n += 1
      a.forEach((v, q) => { sum[q] += v })
    }
    if (!n) continue
    let p = [i, j, k].map((v, q) => from[q] + (v + sum[q] / n) * cell)
    const s = slope(...p)
    const d = Math.max(-cell / 2, Math.min(cell / 2, far(...p)))
    p = p.map((v, q) => v - s[q] * d)
    point[at(i, j, k)] = points.length
    points.push({ p, normal: slope(...p) })
  }
  const jump = [1, nx, nx * ny]
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const o = at(i, j, k)
    for (let axis = 0; axis < 3; axis++) {
      const inside = field[o] < 0
      if (inside === field[o + jump[axis]] < 0) continue
      const [u, v] = [jump[(axis + 1) % 3], jump[(axis + 2) % 3]]
      const [a, b, c, d] = [point[o - u - v], point[o - v], point[o], point[o - u]]
      index.push(...(inside ? [a, b, c, a, c, d] : [a, c, b, a, d, c]))
    }
  }
  return { points, index }
}

/** Body, eyes, nose and ribbon as plain lists, still in full colour. `fine` for the big ones. */
function sculpt(kind, fine) {
  const { forms, marks, eyes, nose, collar } = ANIMAL[kind]
  const far = body(forms)
  const { points, index } = skin(far, fine ? 0.034 : 0.05)
  const parts = { body: { position: [], normal: [], color: [], swing: [], index } }
  for (const { p, normal } of points) {
    const near = forms.map((f) => f.far(...p))
    const least = Math.min(...near)
    let total = 0
    let color = [0, 0, 0]
    let swing = 0
    forms.forEach((f, i) => {
      const w = Math.exp((least - near[i]) / 0.008)
      total += w
      color = color.map((v, q) => v + f.color[q] * w)
      if (f.swing) swing += w * f.swing * step(f.hip + 0.03, 0.02, p[1])
    })
    color = color.map((v) => v / total)
    for (const m of marks) {
      const k = step(0.012, -0.012, m.far(...p))
      color = color.map((v, q) => v + (m.color[q] - v) * k)
    }
    parts.body.position.push(...p)
    parts.body.normal.push(...normal)
    parts.body.color.push(...color)
    parts.body.swing.push(swing / total)
  }

  const piece = (list) => list.reduce((out, [geometry, hex]) => {
    const start = out.position.length / 3
    const { position, normal } = geometry.attributes
    out.position.push(...position.array)
    out.normal.push(...normal.array)
    out.index.push(...Array.from(geometry.index.array, (i) => i + start))
    for (let i = 0; i < position.count; i++) { out.color.push(...rgb(hex)); out.swing.push(0) }
    geometry.dispose()
    return out
  }, { position: [], normal: [], color: [], swing: [], index: [] })
  const drop = (size, at, turn = 0) => new THREE.SphereGeometry(1, 12, 9).scale(...size).rotateY(turn).translate(...at)
  /** Where the face is, seen from the front. */
  const face = (x, y) => { let z = 0.7; while (z > 0 && far(x, y, z) > 0) z -= 0.004; return z }

  const [ex, ey, r] = eyes
  const ez = face(ex, ey)
  const away = Math.min(0.9, Math.atan2(face(ex - 0.03, ey) - face(ex + 0.03, ey), 0.06))
  parts.awake = piece(both((s) => [
    [drop([r, r * 1.2, r * 0.55], [s * ex, ey, ez], s * away), DARK],
    [drop([r * 0.36, r * 0.36, r * 0.2], [s * ex + r * 0.28 + Math.sin(s * away) * r * 0.42, ey + r * 0.42, ez + Math.cos(away) * r * 0.42], s * away), '#ffffff'],
  ]))
  parts.sleepy = piece(both((s) => [[drop([r * 1.15, r * 0.4, r * 0.5], [s * ex, ey - r * 0.3, face(ex, ey - r * 0.3)], s * away), DARK]]))
  if (nose) parts.nose = piece([[drop([nose[1], nose[1] * 0.75, nose[1] * 0.7], [0, nose[0], face(0, nose[0])]), nose[2]]])

  // A ribbon with one flower, for the best known ones.
  const [cy, cz, cr, tilt] = collar
  const ribbon = new THREE.TorusGeometry(cr, 0.024, 8, 28).scale(1, 1, 1.5).rotateX(Math.PI / 2 + tilt).translate(0, cy, cz)
  const [fy, fz] = [cy - Math.sin(tilt) * (cr + 0.03), cz + Math.cos(tilt) * (cr + 0.03)]
  parts.ribbon = piece([
    [ribbon, '#e8486f'],
    ...Array.from({ length: 6 }, (_, i) => [drop([0.036, 0.036, 0.016], [Math.cos(i * 1.047) * 0.042, fy + Math.sin(i * 1.047) * 0.042, fz + 0.01]), '#ffffff']),
    [drop([0.028, 0.028, 0.022], [0, fy, fz + 0.018]), '#ffc933'],
  ])
  return parts
}

const sculpted = new Map()
const linear = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)

/** One animal as a mesh. Its only morph target moves the legs: 1 is one full step, -1 the other. */
export function animalGeometry(kind, level, thirst) {
  const key = `${kind}${level > 3}`
  if (!sculpted.has(key)) sculpted.set(key, sculpt(kind, level > 3))
  const parts = sculpted.get(key)
  const use = [parts.body, thirst ? parts.sleepy : parts.awake, parts.nose, level === 5 && parts.ribbon].filter(Boolean)
  const size = SIZE[level - 1]
  const tint = [[rgb(DULL), PALE[level - 1]], [rgb(FADED), [0, 0.32, 0.58][thirst]]]
  const count = use.reduce((n, p) => n + p.swing.length, 0)
  const [position, normal, color, swing, index] = [new Float32Array(count * 3), new Float32Array(count * 3), new Float32Array(count * 3), new Float32Array(count * 3), []]
  let start = 0
  for (const p of use) {
    for (let i = 0; i < p.position.length; i++) {
      position[start * 3 + i] = p.position[i] * size
      let c = p.color[i]
      for (const [to, k] of tint) c += (to[i % 3] - c) * k
      color[start * 3 + i] = linear(c)
    }
    normal.set(p.normal, start * 3)
    p.swing.forEach((v, i) => { swing[(start + i) * 3 + 2] = v * 0.13 * size })
    for (const i of p.index) index.push(i + start)
    start += p.swing.length
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(position, 3))
  g.setAttribute('normal', new THREE.BufferAttribute(normal, 3))
  g.setAttribute('color', new THREE.BufferAttribute(color, 3))
  g.setIndex(index)
  g.computeBoundingBox()
  g.morphAttributes.position = [new THREE.BufferAttribute(swing, 3)]
  g.morphTargetsRelative = true
  return g
}

export const furMaterial = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 })

/* ---------- pictures for the popups ---------- */

let studio = null
const pictures = new Map()

/** Picture of one animal, 120 by 152 units like a plant drawing with `unit` per metre and its feet at `ground`. '' without WebGL. */
export function animalPicture(kind, level, thirst, side, unit, ground) {
  const key = `${kind}${level}${thirst}${side}`
  if (pictures.has(key)) return pictures.get(key)
  try {
    if (!studio) {
      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
      renderer.setSize(480, 608, false)
      const scene = new THREE.Scene()
      const sun = new THREE.DirectionalLight('#fff3dc', 2.3)
      sun.position.set(-3, 6, 6)
      const mesh = new THREE.Mesh(new THREE.BufferGeometry(), furMaterial())
      scene.add(new THREE.HemisphereLight('#f4fbff', '#b9a98c', 1.9), sun, mesh)
      const camera = new THREE.OrthographicCamera(-60 / unit, 60 / unit, ground / unit, (ground - 152) / unit, 0.1, 20)
      camera.position.set(0, Math.sin(0.2) * 8, Math.cos(0.2) * 8)
      camera.lookAt(0, 0, 0)
      studio = { renderer, scene, mesh, camera }
    }
    const { renderer, scene, mesh, camera } = studio
    mesh.geometry = animalGeometry(kind, level, thirst)
    mesh.updateMorphTargets()
    mesh.rotation.y = side
    renderer.render(scene, camera)
    pictures.set(key, renderer.domElement.toDataURL('image/png'))
    mesh.geometry.dispose()
  } catch {
    pictures.set(key, '')
  }
  return pictures.get(key)
}
