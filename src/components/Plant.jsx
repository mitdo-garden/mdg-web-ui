import { memo } from 'react'
import { ANIMALS, THINGS, flat, mix, shapesOf } from '../creatures.js'

/** Plants that are not a flower on a stem. */
export const OTHERS = ['cactus', 'tomato', 'orange', 'mushroom']
export const SPECIES = ['poppy', 'sunflower', 'lavender', 'tulip', 'daisy', 'allium', 'bluebell', 'marigold', 'rose', 'lily', 'hydrangea', 'foxglove', ...OTHERS]

/** Everything a tempo can be. */
export const KINDS = [...SPECIES, ...ANIMALS, ...THINGS]

/* petal (or fruit, or cap), the same in shade, centre, leaf shape */
export const LOOK = {
  poppy: ['#e2513a', '#b8351f', '#33201c', 'feather'],
  sunflower: ['#f6bd2c', '#dd9414', '#5b3519', 'broad'],
  lavender: ['#9478d8', '#6d50b4', '#6d50b4', 'blade'],
  tulip: ['#ec6a93', '#c4426f', '#f9b3c8', 'blade'],
  daisy: ['#fffdf4', '#dcd9c8', '#eeb01f', 'round'],
  allium: ['#c578cf', '#94479f', '#ecc2f0', 'blade'],
  bluebell: ['#6f9bee', '#3f6cc7', '#d5e3ff', 'blade'],
  marigold: ['#f58a26', '#cf5f10', '#9c420b', 'feather'],
  rose: ['#dc234f', '#a01038', '#ffc4d0', 'round'],
  lily: ['#ff9d7a', '#ef6a48', '#7a2a12', 'blade'],
  hydrangea: ['#7d97f5', '#a07fe8', '#e4e9ff', 'broad'],
  foxglove: ['#ec7cc6', '#bf489f', '#fff0fa', 'broad'],
  cactus: ['#ff63a5', '#dd3d84', '#ffe27a', 'round'],
  tomato: ['#ea352b', '#bd211c', '#f5cb45', 'feather'],
  orange: ['#ff9d22', '#ea8010', '#fffaf0', 'round'],
  mushroom: ['#de322b', '#a92320', '#fffaf0', 'round'],
}
export const STRAW = '#a9945f'
const HEIGHT = [16, 34, 60, 88, 110]
const GROUND = 146

export { mix }

/** Leaves: dull and greyish while a tempo is hardly known, deep green when it is known well. `dry` 0–1 turns them to straw. */
export function greensFor(level, dry = 0) {
  const dull = [1, 0.65, 0.35, 0.12, 0][level - 1]
  return [['#6cb544', '#9fac90'], ['#37833a', '#7f8f75']].map(([rich, pale]) => mix(mix(rich, pale, dull), STRAW, dry))
}

function Ring({ n, rx, ry, d, fill, turn = 0 }) {
  return Array.from({ length: n }, (_, i) => (
    <ellipse key={i} cy={-d} rx={rx} ry={ry} fill={fill} transform={`rotate(${(360 / n) * i + turn})`} />
  ))
}

/** Flower head at 0,0 with the stem arriving from below. */
function Bloom({ kind, c }) {
  const [petal, shade, core] = c
  switch (kind) {
    case 'poppy':
      return (
        <>
          <Ring n={2} rx={13} ry={11} d={8} fill={shade} turn={90} />
          <Ring n={2} rx={14} ry={11} d={8} fill={petal} />
          <circle r="5.5" fill={core} />
          <Ring n={9} rx={0.9} ry={0.9} d={8} fill={core} />
        </>
      )
    case 'sunflower':
      return (
        <>
          <Ring n={13} rx={4.2} ry={9} d={14} fill={shade} turn={14} />
          <Ring n={13} rx={3.8} ry={8.5} d={13} fill={petal} />
          <circle r="9.5" fill={core} />
          <circle r="5" fill="#3d210e" />
        </>
      )
    case 'daisy':
      return (
        <>
          <Ring n={11} rx={3.4} ry={8} d={11} fill={shade} turn={16} />
          <Ring n={11} rx={3.2} ry={7.6} d={10.5} fill={petal} />
          <circle r="5.5" fill={core} />
        </>
      )
    case 'marigold':
      return (
        <>
          <Ring n={10} rx={5.5} ry={6} d={12} fill={shade} />
          <Ring n={9} rx={5} ry={5.5} d={8} fill={petal} turn={12} />
          <Ring n={6} rx={3.6} ry={4} d={4} fill={shade} />
          <circle r="3" fill={core} />
        </>
      )
    case 'tulip':
      return (
        <>
          <path d="M-12 -24C-16 -8 -10 3 0 3S16 -8 12 -24L6 -15L0 -27L-6 -15Z" fill={shade} />
          <path d="M0 -27C-10 -16 -9 0 0 3C9 0 10 -16 0 -27Z" fill={petal} />
          <path d="M-2.5 -18C-5 -11 -5 -5 -2.5 -2" stroke={core} strokeWidth="1.4" fill="none" strokeLinecap="round" />
        </>
      )
    case 'allium':
      return (
        <g transform="translate(0 -10)">
          <circle r="13" fill={shade} />
          <Ring n={12} rx={2.8} ry={2.8} d={13.5} fill={petal} />
          <Ring n={8} rx={2.8} ry={2.8} d={8} fill={petal} turn={20} />
          <Ring n={5} rx={1.7} ry={1.7} d={4} fill={core} />
          <Ring n={7} rx={1} ry={1} d={11} fill={core} turn={10} />
        </g>
      )
    case 'lavender':
      return Array.from({ length: 7 }, (_, i) => {
        const w = 5.2 - i * 0.5
        return (
          <g key={i} transform={`translate(0 ${4 - i * 6})`}>
            <ellipse cx={-w * 0.8} rx={w} ry="3.6" fill={shade} transform="rotate(24)" />
            <ellipse cx={w * 0.8} rx={w} ry="3.6" fill={petal} transform="rotate(-24)" />
          </g>
        )
      })
    case 'rose':
      return (
        <>
          <Ring n={6} rx={8} ry={8} d={9} fill={shade} />
          <Ring n={5} rx={7} ry={7} d={6} fill={petal} turn={20} />
          <circle r="6.5" fill={shade} />
          <path d="M-4 1C-4 -5 4 -5 4 0S-2 5 -1.500 0" stroke={core} strokeWidth="1.500" fill="none" strokeLinecap="round" />
        </>
      )
    case 'lily':
      return (
        <>
          <Ring n={3} rx={5} ry={12} d={11} fill={shade} turn={60} />
          <Ring n={3} rx={5.5} ry={12.5} d={11} fill={petal} />
          <circle r="3" fill="#fff3c9" />
          <Ring n={5} rx={1.3} ry={2} d={8} fill={core} turn={14} />
        </>
      )
    case 'hydrangea':
      return (
        <g transform="translate(0 -7)">
          <circle r="16" fill={shade} />
          <Ring n={11} rx={4.4} ry={4.4} d={14} fill={petal} />
          <Ring n={8} rx={4.2} ry={4.2} d={8} fill={shade} turn={20} />
          <Ring n={5} rx={4} ry={4} d={4} fill={petal} />
          <Ring n={9} rx={1.2} ry={1.2} d={12.5} fill={core} turn={12} />
          <Ring n={5} rx={1.2} ry={1.2} d={5} fill={core} turn={30} />
        </g>
      )
    case 'foxglove':
      return Array.from({ length: 9 }, (_, i) => {
        const side = i % 2 ? 1 : -1
        const s = 1.15 - i * 0.09
        return (
          <g key={i} transform={`translate(${side * 3 * s} ${12 - i * 5.5}) rotate(${side * -62}) scale(${s})`}>
            <path d="M-2.500 0C-4 5 -4 8 -6 13H6C4 8 4 5 2.500 0Z" fill={side > 0 ? petal : shade} />
            <ellipse cy="13" rx="6" ry="2.200" fill={core} />
          </g>
        )
      })
    default: // bluebell
      return Array.from({ length: 6 }, (_, i) => {
        const side = i % 2 ? 1 : -1
        const s = 1 - i * 0.09
        return (
          <g key={i} transform={`translate(${side * (9 - i * 0.9)} ${8 - i * 7}) scale(${s}) rotate(${-side * 16})`}>
            <path d="M-3 -5C-5 0 -5 4 -7 8L-3 6.500L0 9L3 6.500L7 8C5 4 5 0 3 -5Z" fill={side > 0 ? c[0] : c[1]} />
            <path d="M0 -4V3" stroke={core} strokeWidth="1" strokeLinecap="round" />
          </g>
        )
      })
  }
}

function Bud({ kind, c, green }) {
  if (kind === 'lavender' || kind === 'bluebell' || kind === 'foxglove') {
    return Array.from({ length: 4 }, (_, i) => (
      <ellipse key={i} cx={i % 2 ? 2 : -2} cy={2 - i * 4.5} rx={3.8 - i * 0.5} ry="3.4" fill={i > 1 ? c[0] : green[i]} />
    ))
  }
  return (
    <>
      <path d="M0 -17C-7 -10 -6 0 0 2C6 0 7 -10 0 -17Z" fill={c[0]} />
      <path d="M0 -17C4 -10 4 -3 0 2C6 0 7 -10 0 -17Z" fill={c[1]} />
      <path d="M-7 -8C-8 1 -3 4 0 4S8 1 7 -8L3 -4L0 -9L-3 -4Z" fill={green[0]} />
    </>
  )
}

/** One leaf growing right from 0,0. */
function Leaf({ shape, size, green }) {
  const s = size / 24
  if (shape === 'blade') {
    return <path transform={`scale(${s})`} d="M0 0C6 -14 18 -24 30 -26C24 -15 14 -4 0 0Z" fill={green} />
  }
  if (shape === 'round') {
    return <path transform={`scale(${s})`} d="M0 0C4 -2 8 -10 17 -10S27 -2 23 2S6 4 0 0Z" fill={green} />
  }
  if (shape === 'feather') {
    return (
      <g transform={`scale(${s})`}>
        <path d="M0 0L26 -8" stroke={green} strokeWidth="1.8" />
        {[7, 13, 19].map((x) => (
          <g key={x} transform={`translate(${x} ${-x * 0.31})`}>
            <ellipse cx="2" cy="-4.500" rx="2.300" ry="5" fill={green} transform="rotate(24)" />
            <ellipse cx="2" cy="4" rx="2.300" ry="5" fill={green} transform="rotate(-58)" />
          </g>
        ))}
        <ellipse cx="27" cy="-8" rx="5" ry="2.200" fill={green} transform="rotate(-17 27 -8)" />
      </g>
    )
  }
  return <path transform={`scale(${s})`} d="M0 0C4 -14 18 -17 28 -10C24 2 10 8 0 0Z" fill={green} />
}

function Stalk({ x = 60, lean = 0, h, kind, c, green, leaves, head, droop }) {
  // A thirsty stem still rises, then its tip folds over.
  const side = lean < 0 ? -1 : 1
  const top = GROUND - h
  const tip = droop ? [x + lean + side * h * 0.27, top + h * 0.3] : [x + lean, top]
  const d = droop
    ? `M${x} ${GROUND}C${x} ${top + h * 0.3} ${x + lean} ${top - h * 0.12} ${tip[0]} ${tip[1]}`
    : `M${x} ${GROUND}Q${x} ${GROUND - h * 0.6} ${tip[0]} ${tip[1]}`
  return (
    <>
      <path d={d} fill="none" stroke={green[1]} strokeWidth={h > 60 ? 3.2 : 2.4} strokeLinecap="round" />
      {Array.from({ length: leaves }, (_, i) => {
        const k = 0.12 + (i / Math.max(1, leaves)) * 0.62
        const flip = i % 2 ? -1 : 1
        const px = x + (droop ? 0 : lean * k * k)
        return (
          <g key={i} transform={`translate(${px} ${GROUND - h * k * (droop ? 0.85 : 1)}) scale(${flip} 1) rotate(${droop ? 48 : -6})`}>
            <Leaf shape={LOOK[kind][3]} size={Math.min(27, 13 + h * 0.15) * (1 - k * 0.35)} green={green[i % 2]} />
          </g>
        )
      })}
      {head && (
        <g transform={`translate(${tip[0]} ${tip[1]}) rotate(${droop ? side * 142 : lean * 0.9}) scale(${head.size})`}>
          {head.open ? <Bloom kind={kind} c={c} /> : <Bud kind={kind} c={c} green={green} />}
        </g>
      )}
    </>
  )
}

/* ---------- plants that are not a flower on a stem; the ground is at y 0 ---------- */

function Cactus({ level, c, green }) {
  const h = [15, 27, 54, 74, 94][level - 1]
  const w = [12, 18, 22, 25, 30][level - 1]
  const column = (x, y, tall, wide) => (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-wide / 2} y={-tall} width={wide} height={tall} rx={wide / 2} fill={green[1]} />
      <rect x={-wide * 0.3} y={-tall + wide * 0.3} width={wide * 0.24} height={Math.max(1, tall - wide * 0.5)} rx={wide * 0.12} fill={green[0]} />
      {Array.from({ length: Math.floor(tall / 11) }, (_, i) => <path key={i} d={`M${wide * 0.14} ${-6 - i * 11}l3 -2m-3 2l3 2`} stroke="#f3efd6" strokeWidth="1" />)}
    </g>
  )
  const crown = (x, y, s) => (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {level === 5 ? (
        <>
          <g transform="scale(1 .8)"><Ring n={9} rx={3.6} ry={8} d={8} fill={c[1]} /><Ring n={7} rx={3} ry={6} d={5} fill={c[0]} turn={18} /></g>
          <circle r="3.500" fill={c[2]} />
        </>
      ) : <ellipse cy="-3" rx="4" ry="6" fill={c[0]} />}
    </g>
  )
  const arms = [[1, 0.42, 0.48], [-1, 0.3, 0.42]].slice(0, Math.max(0, level - 2))
  return (
    <>
      {arms.map(([side, from, up]) => {
        const x = side * w * 1.12
        const y = -h * from
        return (
          <g key={side}>
            <path d={`M0 ${y}H${x}`} stroke={green[1]} strokeWidth={w * 0.5} strokeLinecap="round" />
            {column(x, y + w * 0.25, h * up, w * 0.56)}
            {level >= 4 && crown(x, y + w * 0.25 - h * up, level === 5 ? 1 : 0.8)}
          </g>
        )
      })}
      {column(0, 2, h, w)}
      {level >= 3 && crown(0, 2 - h, level === 5 ? 1.45 : 1)}
    </>
  )
}

function Orange({ level, c, green }) {
  const h = [0, 0, 32, 44, 54][level - 1]
  const r = [0, 0, 15, 22, 31][level - 1]
  const spots = [[-0.95, -0.2], [-0.45, -0.75], [0.1, -0.15], [0.55, -0.85], [1, -0.25], [-0.55, 0.3], [0.5, 0.35], [0.05, -1.25], [-0.98, -0.75], [0.98, -0.72], [0, 0.55]]
  return (
    <>
      <path d={`M${-level} 2L${-level * 0.7} ${-h}H${level * 0.7}L${level} 2Z`} fill="#8a6242" />
      <g transform={`translate(0 ${-h - r * 0.45})`}>
        {[[-0.7, 0.1, 0.72, 1], [0.7, 0.1, 0.72, 1], [0, -0.55, 0.9, 0], [0, 0.2, 0.8, 1], [-0.35, -0.2, 0.66, 0], [0.4, -0.1, 0.6, 0]].map(([x, y, s, g], i) => <circle key={i} cx={x * r} cy={y * r} r={s * r} fill={green[g]} />)}
        {spots.slice(0, level === 3 ? 5 : 11).map(([x, y], i) => (
          (level === 5 ? i % 4 : level === 4 && i % 4 === 1)
            ? <g key={i}><circle cx={x * r} cy={y * r} r="5.600" fill={c[1]} /><circle cx={x * r - 0.8} cy={y * r - 0.8} r="4.400" fill={c[0]} /></g>
            : <circle key={i} cx={x * r} cy={y * r} r="2.600" fill={c[2]} />
        ))}
      </g>
    </>
  )
}

function Mushroom({ level, c, dry }) {
  const cap = mix(mix('#b9a78d', c[0], [0, 0.15, 0.5, 0.85, 1][level - 1]), STRAW, dry * 0.5)
  const stem = mix('#f6ead6', STRAW, dry)
  // [x, height, cap radius]
  const all = [
    [[0, 10, 6]],
    [[8, 11, 6], [-4, 20, 10]],
    [[-15, 16, 9], [15, 24, 12], [-2, 38, 17]],
    [[-23, 26, 13], [23, 38, 17], [-2, 62, 25], [8, 16, 9]],
    [[-32, 42, 20], [32, 56, 23], [-3, 90, 36], [14, 28, 14], [-14, 20, 11]],
  ][level - 1]
  return all.map(([x, h, r], i) => (
    <g key={i} transform={`translate(${x} ${2 - h})`}>
      <path d={`M${-r * 0.22} 0L${-r * 0.32} ${h}H${r * 0.32}L${r * 0.22} 0Z`} fill={stem} />
      <ellipse rx={r * 0.96} ry={r * 0.2} fill={mix(stem, '#b9a78d', 0.5)} />
      <path d={`M${-r} 0C${-r} ${-r * 1.15} ${r} ${-r * 1.15} ${r} 0Q0 ${r * 0.16} ${-r} 0Z`} fill={cap} />
      {level >= 4 && [[-0.55, -0.3, 0.12], [-0.1, -0.62, 0.15], [0.42, -0.46, 0.12], [0.1, -0.18, 0.1], [0.72, -0.16, 0.08]].map(([sx, sy, s]) => <circle key={sx} cx={sx * r} cy={sy * r} r={s * r} fill={c[2]} />)}
    </g>
  ))
}

const OTHER = { cactus: Cactus, orange: Orange, mushroom: Mushroom }

/** Yellow flowers, then the first red tomatoes among the green, then all of them ripe. */
function Fruits({ level, c, green, h }) {
  return [[-22, 0.3], [20, 0.36], [-14, 0.52], [18, 0.62], [-4, 0.24], [6, 0.74], [-20, 0.72], [4, 0.46], [29, 0.5], [-30, 0.5]].slice(0, [4, 6, 10][level - 3]).map(([x, k], i) => {
    const ripe = level === 5 || (level === 4 && i % 3 === 1)
    return (
    <g key={i} transform={`translate(${60 + x} ${GROUND - h * k})`}>
      <circle r={ripe ? 7 : level === 4 ? 5 : 3} fill={ripe ? c[i % 4 ? 0 : 1] : level === 4 ? mix(green[0], '#dfe58a', 0.45) : c[2]} />
      <path d={ripe ? 'M-4 -6L0 -4.500L4 -6L1 -8.500H-1Z' : 'M-3 -4L0 -3L3 -4L0 -6Z'} fill={green[1]} />
    </g>
    )
  })
}

const FLAT = 74 // one unit of the 3D garden in these drawings

/** An animal or a garden thing, from the same shapes as in the 3D garden. */
function Creature({ kind, level, thirst, seed }) {
  const n = (v) => v.toFixed(1)
  return (
    <g transform={`translate(60 ${GROUND})`}>
      {flat(shapesOf(kind, level, thirst), seed % 2 ? 0.5 : -0.5).map((s, i) => {
        const shade = mix(s.color, '#3a2a3c', 0.2)
        if (s.points) return <polygon key={i} points={s.points.map(([x, y]) => `${n(x * FLAT)},${n(y * FLAT)}`).join(' ')} fill={s.color} stroke={shade} strokeWidth=".6" strokeLinejoin="round" />
        const [rx, ry] = [s.rx * FLAT, s.ry * FLAT]
        return (
          <g key={i} transform={`translate(${n(s.x * FLAT)} ${n(s.y * FLAT)})`}>
            <ellipse rx={n(rx)} ry={n(ry)} fill={rx > 4 ? shade : s.color} transform={`rotate(${n(s.turn)})`} />
            {rx > 4 && <ellipse cy={n(-ry * 0.09)} rx={n(rx * 0.94)} ry={n(ry * 0.88)} fill={s.color} transform={`rotate(${n(s.turn)})`} />}
          </g>
        )
      })}
    </g>
  )
}

/**
 * One tempo as a plant, an animal or a garden thing. `stage` 1–5 is its confidence: sprout, seedling, first bud, first flower, full bloom.
 * `thirst` 0 fresh, 1 due, 2 overdue. `seed` gives each plant its own lean and height.
 */
function Plant({ kind = 'daisy', stage = 1, thirst = 0, seed = 0, className = '', ...place }) {
  const level = Math.min(5, Math.max(1, Math.round(stage) || 1))
  const dry = [0, 0.28, 0.62][thirst] || 0
  if (!LOOK[kind]) {
    return (
      <svg className={`plant ${className}`} viewBox="0 0 120 152" {...place} aria-hidden focusable="false">
        <ellipse cx="60" cy="147" rx={10 + level * 7} ry="4" fill="#2a170b" opacity=".32" />
        <g className="plant-sway"><Creature kind={kind} level={level} thirst={thirst} seed={seed} /></g>
      </svg>
    )
  }
  const c = LOOK[kind].slice(0, 3).map((hex) => mix(hex, STRAW, dry * 0.8))
  const green = greensFor(level, dry)
  const lean = ((seed % 13) - 6) * 1.2 || 2
  const h = HEIGHT[level - 1] * (0.92 + ((seed >>> 5) % 9) / 60)
  const droop = thirst > 0
  const base = { kind, c, green, droop }

  const Other = level >= 3 || kind !== 'orange' ? OTHER[kind] : null
  const vine = kind === 'tomato'
  // Side stems: [x, lean, share of the height, head size]
  const sides = [[], [], [[57, -15, 0.62, 0.55], [63, 15, 0.7, 0.55]], [[64, 22, 0.62, 0.7], [56, -20, 0.5, 0.6]], [[54, -38, 0.42, 0.66], [66, 38, 0.46, 0.66], [55, -27, 0.7, 0.8], [65, 28, 0.64, 0.78]]][level - 1]
  const heads = level >= 3 && !vine

  return (
    <svg className={`plant ${className}`} viewBox="0 0 120 152" {...place} aria-hidden focusable="false">
      <ellipse cx="60" cy="147" rx={10 + level * 7} ry="4" fill="#2a170b" opacity=".32" />
      <g className="plant-sway">
        {level === 5 && [-1, 1].flatMap((side) => [8, 34, 60].map((turn) => (
          <g key={`${side}${turn}`} transform={`translate(60 ${GROUND}) scale(${side} 1) rotate(${-turn + 14})`}><Leaf shape="broad" size={26} green={green[turn === 34 ? 0 : 1]} /></g>
        )))}
        {Other ? (
          <g transform={`translate(60 ${GROUND})${droop ? ` skewX(${lean < 0 ? 15 : -15}) scale(1 .84)` : ''} scale(${lean < 0 ? -1 : 1} 1)`}>
            <Other level={level} c={c} green={green} dry={dry} />
          </g>
        ) : (
          <>
            {vine && level >= 3 && <path d={`M56 ${GROUND}V${GROUND - h * 1.08}`} stroke="#a9835a" strokeWidth="2.6" strokeLinecap="round" />}
            {sides.map(([x, side, k, size]) => (
              <Stalk key={side} {...base} x={x} lean={side} h={h * k} leaves={3} head={heads ? { open: level === 5, size } : null} />
            ))}
            <Stalk {...base} lean={lean} h={vine ? h * 0.92 : h} leaves={[2, 3, 5, 5, 6][level - 1]} head={heads ? { open: level >= 4, size: [0.8, 0.85, 1.32][level - 3] } : null} />
            {vine && level >= 3 && <Fruits level={level} c={c} green={green} h={h * (droop ? 0.8 : 1)} />}
          </>
        )}
      </g>
    </svg>
  )
}

export default memo(Plant)
