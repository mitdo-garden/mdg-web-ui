import { useSeason } from '../seasons.js'

/* x, size, tone: fuller at the corners, light in the middle */
const CLUMPS = [
  [8, 1.25, 'a'], [44, 1.1, 'b'], [80, 0.95, 'c'], [112, 0.82, 'a'], [142, 0.7, 'b'], [170, 0.6, 'c'], [196, 0.5, 'a'],
  [564, 0.5, 'b'], [590, 0.6, 'a'], [618, 0.7, 'c'], [648, 0.82, 'b'], [680, 0.95, 'a'], [716, 1.1, 'c'], [752, 1.25, 'b'],
]
const ACCENTS = [[26, 34, 1], [66, 44, 0.8], [100, 50, 0.7], [660, 50, 0.7], [698, 43, 0.85], [736, 34, 1]]

const ACCENT = {
  spring: (
    <>
      {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cy="-5" rx="3.600" ry="5" fill="#fff6f9" transform={`rotate(${a})`} />)}
      <circle r="2.400" fill="#e9a83a" />
    </>
  ),
  summer: (
    <>
      {[0, 36, 72, 108, 144, 180, 216, 252, 288, 324].map((a) => <ellipse key={a} cy="-8" rx="2.600" ry="5" fill="#f8c22e" transform={`rotate(${a})`} />)}
      <circle r="5" fill="#5b3519" />
    </>
  ),
  autumn: <path d="M0 10L-1 4L-9 6L-7 1L-12 -3L-6 -4L-6 -9L-2 -6L0 -13L2 -6L6 -9L6 -4L12 -3L7 1L9 6L1 4Z" fill="#ffd257" />,
  winter: (
    <>
      <circle cx="-4" r="3.600" fill="#c8323a" />
      <circle cx="4" cy="1" r="3.600" fill="#c8323a" />
      <circle cy="-5" r="3.600" fill="#dd4a50" />
    </>
  ),
}

/** Leaves of the season growing over a popup's top edge. */
export function Garland() {
  const season = useSeason()
  const row = (from, to, side) => (
    <svg className={`garland garland-${side}`} viewBox={`${from} 0 220 70`} aria-hidden focusable="false">
      {CLUMPS.filter(([x]) => x > from - 20 && x < to + 20).map(([x, s, tone]) => (
        <g key={x} transform={`translate(${x} ${66 - 18 * s}) scale(${s})`}>
          <path className={`clump-${tone}`} d="M-30 14L-28 -8L-14 -25L6 -28L25 -16L30 4L24 22H-22Z" />
          <path className="lit" d="M-28 -8L-14 -25L6 -28L-4 -6Z" />
          <path className="shade" d="M30 4L24 22H-22L-4 -6Z" />
          {season === 'winter' && <path fill="#fbfdff" d="M-29 -4L-14 -28L6 -32L27 -18L22 -9L10 -15L-2 -9L-14 -14Z" />}
        </g>
      ))}
      {ACCENTS.filter(([x]) => x > from && x < to).map(([x, y, s]) => <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>{ACCENT[season]}</g>)}
    </svg>
  )
  return <>{row(0, 220, 'left')}{row(540, 760, 'right')}</>
}

const falling = (count) => Array.from({ length: count }, (_, i) => ({
  left: `${(i * 23 + 6) % 100}%`,
  animationDuration: `${7 + (i * 5) % 6}s`,
  animationDelay: `${-((i * 3.7) % 12)}s`,
}))

/** Petals, seeds, leaves or snow falling through the parent. */
export function SeasonAir({ count = 9 }) {
  return <div className="season-air" aria-hidden>{falling(count).map((style, i) => <i key={i} style={style} />)}</div>
}

/** The popup's coloured top, with petals, leaves or snow drifting behind the title. */
export function SeasonBand({ children }) {
  return (
    <div className="season-band">
      <SeasonAir />
      {children}
    </div>
  )
}
