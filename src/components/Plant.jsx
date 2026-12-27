import { memo } from 'react'

export const SPECIES = ['poppy', 'sunflower', 'lavender', 'tulip', 'daisy', 'allium', 'bluebell', 'marigold']

/* petal, petal in shade, centre, leaf shape */
export const LOOK = {
  poppy: ['#e2513a', '#b8351f', '#33201c', 'feather'],
  sunflower: ['#f6bd2c', '#dd9414', '#5b3519', 'broad'],
  lavender: ['#9478d8', '#6d50b4', '#6d50b4', 'blade'],
  tulip: ['#ec6a93', '#c4426f', '#f9b3c8', 'blade'],
  daisy: ['#fffdf4', '#dcd9c8', '#eeb01f', 'round'],
  allium: ['#c578cf', '#94479f', '#ecc2f0', 'blade'],
  bluebell: ['#6f9bee', '#3f6cc7', '#d5e3ff', 'blade'],
  marigold: ['#f58a26', '#cf5f10', '#9c420b', 'feather'],
}
export const STRAW = '#a9945f'
const HEIGHT = [18, 40, 66, 88, 104]
const GROUND = 146

export function mix(a, b, k) {
  if (!k) return a
  const at = (hex, i) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16)
  return `#${[0, 1, 2].map((i) => Math.round(at(a, i) * (1 - k) + at(b, i) * k).toString(16).padStart(2, '0')).join('')}`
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
  if (kind === 'lavender' || kind === 'bluebell') {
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

/**
 * One tempo as a plant. `stage` 1–5 is its confidence: sprout, seedling, leafy, bud, bloom.
 * `thirst` 0 fresh, 1 due, 2 overdue. `seed` gives each plant its own lean and height.
 */
function Plant({ kind = 'daisy', stage = 1, thirst = 0, seed = 0, className = '', ...place }) {
  const level = Math.min(5, Math.max(1, Math.round(stage) || 1))
  const dry = [0, 0.28, 0.62][thirst] || 0
  const c = LOOK[kind].slice(0, 3).map((hex) => mix(hex, STRAW, dry * 0.8))
  const green = ['#6f9c4a', '#4b7a38'].map((hex) => mix(hex, STRAW, dry))
  const lean = ((seed % 13) - 6) * 1.2 || 2
  const h = HEIGHT[level - 1] * (0.92 + ((seed >>> 5) % 9) / 60)
  const droop = thirst > 0
  const base = { kind, c, green, droop }

  return (
    <svg className={`plant ${className}`} viewBox="0 0 120 152" {...place} aria-hidden focusable="false">
      <ellipse cx="60" cy="147" rx={14 + level * 5} ry="4" fill="#2a170b" opacity=".32" />
      <g className="plant-sway">
        {level === 5 && (
          <>
            <Stalk {...base} x={55} lean={-26} h={h * 0.66} leaves={2} head={{ open: true, size: 0.68 }} />
            <Stalk {...base} x={65} lean={26} h={h * 0.55} leaves={2} head={{ open: true, size: 0.6 }} />
          </>
        )}
        {level === 4 && <Stalk {...base} x={64} lean={22} h={h * 0.62} leaves={2} head={{ open: false, size: 0.75 }} />}
        {level === 3 && (
          <>
            <Stalk {...base} x={57} lean={-15} h={h * 0.62} leaves={3} />
            <Stalk {...base} x={63} lean={15} h={h * 0.7} leaves={3} />
          </>
        )}
        <Stalk
          {...base}
          lean={lean}
          h={h}
          leaves={[2, 3, 5, 5, 5][level - 1]}
          head={level >= 4 ? { open: level === 5, size: level === 5 ? 1.12 : 1.1 } : null}
        />
      </g>
    </svg>
  )
}

export default memo(Plant)
