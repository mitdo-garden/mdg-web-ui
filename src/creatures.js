/**
 * Animals and garden things that a tempo can be, next to the plants. Each is a list of simple shapes, used twice: the
 * 3D garden builds them (`plants3d.js`) and the popups draw them flat (`Plant.jsx`).
 * They stand on y 0 and look towards +z.
 */
export const ANIMALS = ['chicken', 'duck', 'rabbit', 'cat', 'sheep', 'fox']
export const THINGS = ['birdhouse', 'beehive', 'fountain', 'gnome']

/** These start as an egg. */
export const HATCHES = ['chicken', 'duck']

const FADED = '#a9945f'
const DULL = '#b1aa9c'
const DARK = '#2b2320'

export function mix(a, b, k) {
  if (!k) return a
  const at = (hex, i) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16)
  return `#${[0, 1, 2].map((i) => Math.round(at(a, i) * (1 - k) + at(b, i) * k).toString(16).padStart(2, '0')).join('')}`
}

/* A shape: kind, colour, centre, size, turn around x, y and z. */
const ball = (color, at, size, turn = [0, 0, 0]) => ({ shape: 'ball', color, at, size: typeof size === 'number' ? [size, size, size] : size, turn })
/** Radius at the bottom and the top, height. Its centre is halfway up. */
const tube = (color, at, bottom, top, height, turn = [0, 0, 0]) => ({ shape: 'tube', color, at, bottom, top, height, turn })
const box = (color, at, size, turn = [0, 0, 0]) => ({ shape: 'box', color, at, size, turn })
const both = (make) => [-1, 1].flatMap(make)

/** Wide open, or half shut when it is due. */
const eyes = (x, y, z, r, tired) => both((s) => (tired
  ? [ball(DARK, [s * x, y - r * 0.3, z], [r * 1.2, r * 0.45, r * 0.8])]
  : [ball(DARK, [s * x, y, z], r), ball('#ffffff', [s * x + r * 0.3, y + r * 0.4, z + r * 0.75], r * 0.34)]))

/* ---------- animals: they always stand, `tired` ones have sleepy eyes ---------- */

const ANIMAL = {
  chicken(tired) {
    return [
      ball('#fff6e6', [0, 0.43, -0.04], [0.29, 0.27, 0.36]),
      ball('#fff6e6', [0, 0.64, 0.14], [0.17, 0.24, 0.17], [0.25, 0, 0]),
      ball('#fff6e6', [0, 0.85, 0.2], 0.165),
      ...[-0.5, 0, 0.5].map((t) => ball(t ? '#e9d3b0' : '#fff6e6', [t * 0.16, 0.66, -0.38], [0.07, 0.2, 0.1], [-0.55, 0, -t * 0.5])),
      ...both((s) => [ball('#ecd7b6', [s * 0.27, 0.43, -0.06], [0.07, 0.16, 0.25], [0.25, 0, 0])]),
      ...[[1.02, 0.28, 0.06], [1.05, 0.2, 0.075], [1.0, 0.11, 0.06]].map(([h, z, r]) => ball('#e2332e', [0, h, z], [r * 0.6, r * 1.2, r])),
      ball('#e2332e', [0, 0.7, 0.34], [0.045, 0.075, 0.035]),
      tube('#f4a226', [0, 0.83, 0.41], 0.055, 0.004, 0.14, [Math.PI / 2, 0, 0]),
      ...eyes(0.1, 0.89, 0.315, 0.03, tired),
      ...both((s) => [tube('#f4a226', [s * 0.11, 0.1, 0], 0.022, 0.022, 0.2), ball('#f4a226', [s * 0.11, 0.02, 0.05], [0.06, 0.02, 0.1])]),
    ]
  },
  duck(tired) {
    return [
      ball('#a87345', [0, 0.36, -0.05], [0.28, 0.23, 0.42]),
      ball('#7d4f2e', [0, 0.38, 0.2], [0.22, 0.2, 0.18]),
      ball('#f6efe2', [0, 0.47, -0.44], [0.09, 0.06, 0.16], [0.6, 0, 0]),
      ...both((s) => [ball('#cbb9a2', [s * 0.25, 0.4, -0.1], [0.07, 0.15, 0.3]), ball('#3d6fd6', [s * 0.29, 0.38, -0.2], [0.04, 0.05, 0.11])]),
      ball('#1f8f58', [0, 0.66, 0.23], [0.12, 0.17, 0.12]),
      ball('#ffffff', [0, 0.545, 0.23], [0.135, 0.035, 0.135]),
      ball('#1f8f58', [0, 0.83, 0.25], [0.17, 0.165, 0.18]),
      ball('#f7b52b', [0, 0.79, 0.47], [0.1, 0.035, 0.14]),
      ...eyes(0.115, 0.88, 0.36, 0.03, tired),
      ...both((s) => [tube('#f08a2a', [s * 0.11, 0.08, 0.02], 0.022, 0.022, 0.16), ball('#f08a2a', [s * 0.11, 0.015, 0.09], [0.08, 0.018, 0.11])]),
    ]
  },
  rabbit(tired) {
    return [
      ball('#b98457', [0, 0.32, -0.12], [0.27, 0.28, 0.33]),
      ball('#f4e6d2', [0, 0.3, 0.1], [0.17, 0.2, 0.15]),
      ball('#ffffff', [0, 0.27, -0.45], 0.105),
      ball('#c18d5f', [0, 0.7, 0.12], [0.21, 0.195, 0.21]),
      ...both((s) => [
        ball('#c18d5f', [s * 0.1, 1.06, 0.05], [0.065, 0.26, 0.045], [-0.12, 0, -s * 0.16]),
        ball('#f2a9a6', [s * 0.105, 1.05, 0.085], [0.034, 0.19, 0.025], [-0.12, 0, -s * 0.16]),
        ball('#f4e6d2', [s * 0.065, 0.63, 0.3], [0.075, 0.06, 0.05]),
        ball('#c18d5f', [s * 0.19, 0.08, 0.04], [0.085, 0.07, 0.2]),
        ball('#f4e6d2', [s * 0.09, 0.06, 0.26], [0.055, 0.055, 0.1]),
      ]),
      ball('#e8716f', [0, 0.68, 0.345], [0.032, 0.024, 0.02]),
      ...eyes(0.12, 0.74, 0.29, 0.036, tired),
    ]
  },
  cat(tired) {
    const n = -0.1
    const f = 0.3 // how far the head is in front
    return [
      ball('#f19a3e', [0, 0.44, -0.08], [0.185, 0.185, 0.4]), ball('#fff3e2', [0, 0.45, 0.24], [0.13, 0.17, 0.13]),
      ...[-0.28, -0.12, 0.04].map((z) => ball('#cf7422', [0, 0.475, z], [0.185, 0.165, 0.025])),
      ...both((s) => [-0.32, 0.18].flatMap((z) => [tube('#f19a3e', [s * 0.1, 0.18, z], 0.05, 0.065, 0.32), ball('#fff3e2', [s * 0.1, 0.035, z + 0.03], [0.06, 0.04, 0.08])])),
      ball('#f19a3e', [0, 0.84 + n, 0.05 + f], [0.24, 0.205, 0.2]),
      ...both((s) => [
        tube('#f19a3e', [s * 0.145, 1.05 + n, 0.03 + f], 0.085, 0.004, 0.18, [0, 0, -s * 0.2]),
        tube('#f2a9a6', [s * 0.143, 1.035 + n, 0.075 + f], 0.045, 0.004, 0.11, [0, 0, -s * 0.2]),
        ball('#fff3e2', [s * 0.05, 0.775 + n, 0.225 + f], [0.068, 0.052, 0.045]),
        ball('#cf7422', [s * 0.19, 0.86 + n, 0.14 + f], [0.05, 0.014, 0.06]),
      ]),
      ball('#cf7422', [0, 1.0 + n, 0.13 + f], [0.022, 0.06, 0.04]),
      ball('#e8716f', [0, 0.815 + n, 0.262 + f], [0.03, 0.022, 0.02]),
      ...eyes(0.1, 0.87 + n, 0.22 + f, 0.038, tired),
      ...Array.from({ length: 6 }, (_, i) => ball(i > 4 ? '#fff3e2' : i % 2 ? '#cf7422' : '#f19a3e', [0, 0.5 + i * 0.085, -0.46 - Math.sin(i * 0.75) * 0.11], [0.05, 0.07, 0.055])),
    ]
  },
  sheep(tired) {
    const wool = [[0, 0.52, -0.08, 0.31], [0.19, 0.56, 0.08, 0.2], [-0.19, 0.56, 0.08, 0.2], [0.2, 0.5, -0.25, 0.21], [-0.2, 0.5, -0.25, 0.21], [0, 0.7, -0.22, 0.2], [0, 0.72, 0.04, 0.2], [0.15, 0.38, -0.05, 0.2], [-0.15, 0.38, -0.05, 0.2], [0, 0.46, -0.42, 0.17]]
    return [
      ...wool.map(([x, h, z, r], i) => ball(i % 3 ? '#fffdf6' : '#ece5d6', [x, h, z], r)),
      ball('#4d413c', [0, 0.72, 0.34], [0.135, 0.17, 0.15], [0.35, 0, 0]),
      ...[[0, 0.92, 0.25, 0.115], [0.09, 0.88, 0.24, 0.085], [-0.09, 0.88, 0.24, 0.085]].map(([x, h, z, r]) => ball('#fffdf6', [x, h, z], r)),
      ...both((s) => [
        ball('#4d413c', [s * 0.2, 0.76, 0.27], [0.1, 0.04, 0.055], [0, 0, -s * 0.45]),
        ball('#ffffff', [s * 0.075, 0.77, 0.455], [0.042, tired ? 0.024 : 0.046, 0.03]),
        ball(DARK, [s * 0.075, 0.765, 0.483], tired ? [0.024, 0.018, 0.024] : 0.024),
        ...[-0.24, 0.12].map((z) => tube('#4d413c', [s * 0.15, 0.13, z], 0.045, 0.05, 0.26)),
      ]),
      ball('#eaa19b', [0, 0.62, 0.475], [0.045, 0.022, 0.02]),
    ]
  },
  fox(tired) {
    const n = -0.08
    const f = 0.3
    return [
      ball('#e4602a', [0, 0.45, -0.08], [0.18, 0.18, 0.4]), ball('#fff6ea', [0, 0.45, 0.24], [0.13, 0.18, 0.13]),
      ...both((s) => [-0.32, 0.18].flatMap((z) => [tube('#e4602a', [s * 0.1, 0.27, z], 0.05, 0.065, 0.2), tube('#3a2a26', [s * 0.1, 0.1, z], 0.04, 0.05, 0.18), ball('#3a2a26', [s * 0.1, 0.035, z + 0.03], [0.05, 0.035, 0.075])])),
      ball('#e4602a', [0, 0.83 + n, 0.05 + f], [0.23, 0.18, 0.19]),
      ...both((s) => [
        ball('#fff6ea', [s * 0.12, 0.77 + n, 0.14 + f], [0.105, 0.085, 0.12]),
        tube('#e4602a', [s * 0.14, 1.06 + n, 0.02 + f], 0.095, 0.004, 0.27, [0, 0, -s * 0.16]),
        tube('#3a2a26', [s * 0.157, 1.15 + n, 0.02 + f], 0.036, 0.003, 0.1, [0, 0, -s * 0.16]),
      ]),
      tube('#fff6ea', [0, 0.765 + n, 0.28 + f], 0.095, 0.022, 0.24, [Math.PI / 2, 0, 0]),
      ball(DARK, [0, 0.775 + n, 0.405 + f], 0.036),
      ...eyes(0.1, 0.86 + n, 0.215 + f, 0.034, tired),
      ball('#e4602a', [0, 0.5, -0.62], [0.12, 0.12, 0.26], [0.25, 0, 0]), ball('#fff6ea', [0, 0.57, -0.86], [0.085, 0.085, 0.13], [0.25, 0, 0]),
    ]
  },
}

/** An egg in a small nest. */
const egg = (color) => [
  ball(color, [0, 0.16, 0], [0.12, 0.16, 0.12], [0.15, 0, 0.2]),
  ...Array.from({ length: 9 }, (_, i) => ball(i % 2 ? '#a98e63' : '#8d7550', [Math.cos(i * 0.7) * 0.15, 0.045, Math.sin(i * 0.7) * 0.15], [0.085, 0.035, 0.03], [0, -i * 0.7 + 1.57, 0.2])),
]

/* ---------- things: they gain parts and paint; `tired` ones are out of use ---------- */

const bee = (x, y, z) => [
  ball('#f7bd25', [x, y, z], [0.05, 0.036, 0.036]), ball(DARK, [x + 0.012, y, z], [0.013, 0.038, 0.038]),
  ...both((s) => [ball('#ffffff', [x, y + 0.045, z + s * 0.025], [0.026, 0.034, 0.012], [s * 0.5, 0, 0])]),
]

const THING = {
  birdhouse(level, tired) {
    const post = [0.22, 0.34, 0.5, 0.72, 0.94][level - 1]
    const s = [0, 0.62, 0.8, 0.95, 1.2][level - 1]
    const wood = '#b08a5e'
    const parts = [tube('#8d6a47', [0, post / 2, 0], 0.045, 0.04, post), ball('#8d6a47', [0, post, 0], [0.042, 0.015, 0.042])]
    if (level === 1) return parts
    const wall = level < 4 ? wood : '#3f9ec9'
    const h = post + 0.19 * s
    parts.push(box(wall, [0, h, 0], [0.38 * s, 0.38 * s, 0.34 * s]), ball(DARK, [0, h + 0.03 * s, 0.17 * s], [0.075 * s, 0.075 * s, 0.02]))
    if (level < 3) return parts
    const roof = level < 4 ? '#8d6a47' : '#e0453a'
    parts.push(tube(wall, [0, h + 0.26 * s, 0], 0.27 * s, 0.01, 0.15 * s, [0, Math.PI / 4, 0]))
    parts.push(...both((side) => [box(roof, [side * 0.135 * s, h + 0.29 * s, 0], [0.36 * s, 0.05 * s, 0.46 * s], [0, 0, -side * 0.72])]))
    parts.push(tube('#8d6a47', [0, h - 0.09 * s, 0.22 * s], 0.014, 0.014, 0.12 * s, [Math.PI / 2, 0, 0]))
    if (level < 5) return parts
    parts.push(...both((side) => [box('#fff6e6', [side * 0.19 * s, h, 0.175 * s], [0.03, 0.38 * s, 0.02])]), box('#fff6e6', [0, h - 0.18 * s, 0.175 * s], [0.4 * s, 0.03, 0.02]))
    if (!tired) parts.push(ball('#ffcf33', [0.13, h + 0.52 * s, 0.1], [0.075, 0.07, 0.1]), ball('#ffcf33', [0.13, h + 0.6 * s, 0.17], 0.058), tube('#f08a2a', [0.13, h + 0.6 * s, 0.24], 0.02, 0.002, 0.05, [Math.PI / 2, 0, 0]), ...both((side) => [ball(DARK, [0.13 + side * 0.035, h + 0.62 * s, 0.213], 0.012)]))
    return parts
  },
  beehive(level, tired) {
    const rings = [1, 2, 4, 5, 6][level - 1]
    const s = [0.55, 0.75, 0.85, 1, 1.25][level - 1]
    const parts = [box('#9a7450', [0, 0.05 * s, 0], [0.62 * s, 0.08 * s, 0.56 * s]), ...both((x) => [box('#7d5c3d', [x * 0.22 * s, 0.015, 0], [0.07 * s, 0.05, 0.5 * s])])]
    const wide = [0.27, 0.29, 0.275, 0.24, 0.18, 0.1]
    for (let i = 0; i < rings; i++) parts.push(ball(i % 2 ? '#e3a62f' : '#f3c14b', [0, (0.16 + i * 0.125) * s, 0], [wide[i] * s, 0.088 * s, wide[i] * s]))
    if (level > 1) parts.push(ball(DARK, [0, 0.18 * s, 0.265 * s], [0.08 * s, 0.075 * s, 0.04 * s]))
    if (level === 5) for (const [a, y] of [[0.5, 0.52], [1.1, 0.4], [2.4, 0.5]]) parts.push(ball('#ff9a1c', [Math.cos(a) * 0.265 * s, y * s, Math.sin(a) * 0.265 * s], [0.045, 0.11, 0.04]))
    if (!tired) for (const at of [[0.36, 0.5, 0.2], [-0.4, 0.72, 0.1], [0.42, 0.95, 0], [-0.3, 0.38, 0.36], [0.12, 1.12, 0.18], [-0.5, 1.02, -0.1]].slice(0, [0, 0, 1, 3, 6][level - 1])) parts.push(...bee(...at))
    return parts
  },
  fountain(level, tired) {
    const stone = '#c3bfb6'
    const shade = '#9d9a92'
    const water = tired ? '#8b867c' : '#45b9de'
    const bowl = (y, r, h) => [tube(stone, [0, y, 0], r * 0.72, r, h), ball(water, [0, y + h * 0.42, 0], [r * 0.87, 0.025, r * 0.87])]
    if (level === 1) return [ball(shade, [0, 0.05, 0], [0.13, 0.075, 0.11]), ball(stone, [0.12, 0.03, 0.07], 0.055)]
    if (level === 2) return bowl(0.09, 0.26, 0.16)
    if (level === 3) return [tube(shade, [0, 0.04, 0], 0.22, 0.18, 0.08), tube(stone, [0, 0.22, 0], 0.08, 0.065, 0.32), ...bowl(0.44, 0.31, 0.15)]
    const big = level === 5
    const r = big ? 0.56 : 0.44
    const jet = big ? 1.28 : 0.8
    const parts = [...bowl(0.12, r, 0.22), tube(stone, [0, 0.38, 0], 0.09, 0.07, 0.5), ...bowl(0.62, big ? 0.34 : 0.26, 0.13)]
    if (big) parts.push(tube(stone, [0, 0.8, 0], 0.055, 0.045, 0.3), ...bowl(0.98, 0.19, 0.1))
    if (tired) return parts
    parts.push(ball('#c9f1fb', [0, jet, 0], [0.035, big ? 0.26 : 0.17, 0.035]), ball('#ffffff', [0, jet + (big ? 0.24 : 0.16), 0], 0.05))
    const falls = big ? 10 : 7
    for (let i = 0; i < falls; i++) {
      const a = (i / falls) * Math.PI * 2 + 0.3
      const out = big ? 0.36 : 0.28
      parts.push(ball('#a5e6f7', [Math.cos(a) * out, 0.44, Math.sin(a) * out], [0.024, 0.16, 0.024], [Math.sin(a) * 0.2, 0, -Math.cos(a) * 0.2]))
      if (big) parts.push(ball('#c9f1fb', [Math.cos(a) * 0.22, 0.82, Math.sin(a) * 0.22], [0.02, 0.14, 0.02]))
    }
    return parts
  },
  gnome(level, tired) {
    if (level === 1) return [tube('#d8322c', [0, 0.11, 0], 0.1, 0.004, 0.24, [0, 0, 0.12]), ball('#6b4a31', [0, 0.01, 0], [0.17, 0.045, 0.15])]
    return [
      ...both((s) => [ball('#4a3226', [s * 0.12, 0.055, 0.05], [0.09, 0.06, 0.14]), ball('#2f6fbf', [s * 0.27, 0.36, 0.03], [0.075, 0.17, 0.085], [0, 0, s * 0.35]), ball('#f3c4a0', [s * 0.32, 0.22, 0.07], 0.055)]),
      tube('#2f6fbf', [0, 0.29, 0], 0.27, 0.19, 0.42),
      tube('#4a3226', [0, 0.25, 0], 0.283, 0.272, 0.06),
      box('#f7c948', [0, 0.25, 0.275], [0.09, 0.075, 0.03]),
      ball('#f3c4a0', [0, 0.6, 0.02], [0.175, 0.16, 0.165]),
      ...[[0, 0.42, 0.17, 0.13, 0.19], [0.1, 0.49, 0.14, 0.085, 0.12], [-0.1, 0.49, 0.14, 0.085, 0.12]].map(([x, y, z, w, h]) => ball('#fffdf6', [x, y, z], [w, h, 0.075])),
      ball('#ef9b80', [0, 0.59, 0.2], 0.05),
      ...eyes(0.075, 0.655, 0.165, 0.024, tired),
      tube('#a9211d', [0, 0.71, 0.01], 0.205, 0.195, 0.05),
      tube('#d8322c', [0, 0.99, -0.01], 0.19, 0.004, 0.54, [-0.06, 0, tired ? -0.25 : 0.06]),
    ]
  },
}

/** Flowers round the neck of the best known animals; they come along when it runs. Height, forward, radius */
const NECK = {
  chicken: [0.62, 0.13, 0.2], duck: [0.54, 0.23, 0.16], rabbit: [0.52, 0.03, 0.24], cat: [0.58, 0.26, 0.18], sheep: [0.62, 0.2, 0.27], fox: [0.6, 0.26, 0.18],
}
const garland = (kind, colors) => {
  const [y, z, r] = NECK[kind]
  return Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2
    const at = [Math.cos(a) * r, y - Math.sin(a) * r * 0.42, z + Math.sin(a) * r]
    return i % 3 === 2 ? ball('#4f9a3a', at, [0.05, 0.035, 0.05]) : ball(colors[i % colors.length], at, 0.052)
  })
}

/** Little flowers and leaves around the best known things. */
const wreath = (colors) => Array.from({ length: 10 }, (_, i) => {
  const a = (i / 10) * Math.PI * 2 + 0.2
  const [x, z] = [Math.cos(a) * 0.55, Math.sin(a) * 0.5]
  return [
    ball(i % 2 ? '#37833a' : '#5da83f', [x, 0.045, z], [0.17, 0.05, 0.075], [0, -a + 0.6, 0.2]),
    ball(colors[i % colors.length], [x, 0.13, z], [0.075, 0.045, 0.075]), ball('#ffd23f', [x, 0.17, z], [0.03, 0.022, 0.03]),
  ]
}).flat()

const SIZE = [0.36, 0.52, 0.74, 0.98, 1.28]
const PALE = [0.75, 0.55, 0.28, 0.06, 0]

/** The shapes of one animal or thing. `level` 1–5 is confidence; `thirst` 0 fresh, 1 due, 2 overdue. */
export function shapesOf(kind, level, thirst) {
  const tired = thirst > 0
  const hatches = HATCHES.includes(kind)
  let shapes
  if (hatches && level === 1) shapes = egg(kind === 'duck' ? '#bcd8d0' : '#f6e3cb')
  else if (ANIMAL[kind] || kind === 'gnome') {
    const s = kind === 'gnome' && level === 1 ? 1 : SIZE[level - 1]
    const whole = ANIMAL[kind] ? [...ANIMAL[kind](tired), ...(level === 5 ? garland(kind, ['#ff5f93', '#ffffff', '#ffb52e', '#b57bf0']) : [])] : THING.gnome(level, tired)
    shapes = whole.map((p) => ({
      ...p, at: p.at.map((v) => v * s), size: p.size?.map((v) => v * s), bottom: p.bottom * s, top: p.top * s, height: p.height * s,
    }))
  } else shapes = THING[kind](level, tired)
  if (level === 5 && !ANIMAL[kind]) shapes = [...shapes, ...wreath(['#ffffff', '#c58af0', '#ff8f6b'])]
  const dry = [0, ANIMAL[kind] ? 0.32 : 0.14, 0.58][thirst]
  return shapes.map((p) => ({ ...p, color: mix(mix(p.color, DULL, hatches && level === 1 ? 0.15 : PALE[level - 1]), FADED, dry) }))
}

/* ---------- flat drawing ---------- */

/** Rotation in the same order as three.js (x, y, z), as rows. */
function turned([a, b, c]) {
  const [ca, sa, cb, sb, cc, sc] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b), Math.cos(c), Math.sin(c)]
  return [
    [cb * cc, -cb * sc, sb],
    [ca * sc + sa * sb * cc, ca * cc - sa * sb * sc, -sa * cb],
    [sa * sc - ca * sb * cc, sa * cc + ca * sb * sc, ca * cb],
  ]
}
const times = (m, n) => m.map((row) => [0, 1, 2].map((j) => row[0] * n[0][j] + row[1] * n[1][j] + row[2] * n[2][j]))
const apply = (m, v) => m.map((row) => row[0] * v[0] + row[1] * v[1] + row[2] * v[2])

function hull(points) {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const half = (list) => {
    const out = []
    for (const p of list) {
      while (out.length > 1) {
        const [a, b] = out.slice(-2)
        if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break
        out.pop()
      }
      out.push(p)
    }
    return out.slice(0, -1)
  }
  return [...half(sorted), ...half([...sorted].reverse())]
}

/**
 * Shapes seen from the front, a little from the side and above, farthest first: ellipses { x, y, rx, ry, turn } and
 * outlines { points }, in units with y down.
 */
export function flat(shapes, side = 0.5) {
  const view = times(turned([0.2, 0, 0]), turned([0, side, 0]))
  return shapes.map((s) => {
    const m = times(view, turned(s.turn))
    const [x, y, depth] = apply(view, s.at)
    if (s.shape === 'ball') {
      // The outline of a turned ellipsoid is an ellipse; its axes come from this 2×2 matrix.
      const cell = (i, j) => [0, 1, 2].reduce((sum, k) => sum + m[i][k] * m[j][k] * s.size[k] ** 2, 0)
      const [p, q, r] = [cell(0, 0), cell(0, 1), cell(1, 1)]
      const root = Math.sqrt(((p - r) / 2) ** 2 + q * q)
      const angle = Math.abs(q) < 1e-9 && p >= r ? 0 : Math.atan2(2 * q, p - r) / 2
      return { color: s.color, depth, x, y: -y, rx: Math.sqrt((p + r) / 2 + root), ry: Math.sqrt(Math.max(0, (p + r) / 2 - root)), turn: (-angle * 180) / Math.PI }
    }
    const corners = s.shape === 'box'
      ? [-1, 1].flatMap((a) => [-1, 1].flatMap((b) => [-1, 1].map((c) => [(a * s.size[0]) / 2, (b * s.size[1]) / 2, (c * s.size[2]) / 2])))
      : Array.from({ length: 24 }, (_, i) => {
        const a = (i % 12) * (Math.PI / 6)
        const r = i < 12 ? s.bottom : s.top
        return [Math.cos(a) * r, (i < 12 ? -0.5 : 0.5) * s.height, Math.sin(a) * r]
      })
    return { color: s.color, depth, points: hull(corners.map((v) => { const [a, b] = apply(m, v); return [x + a, -(y + b)] })) }
  }).sort((a, b) => a.depth - b.depth)
}
