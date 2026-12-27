import { memo } from 'react'
import { useSeason } from '../seasons.js'
import { Cabin } from './GardenScene.jsx'
import Plant from './Plant.jsx'
import { SeasonAir } from './SeasonFrame.jsx'

/* x, y, size, tone. An upright phone shows only x 560 to 1040. */
const TREES = [
  [60, 560, 2.5, 'a'], [168, 530, 1.7, 'b'], [262, 552, 2.1, 'c'], [392, 520, 1.3, 'a'], [600, 516, 1.35, 'b'], [690, 508, 1, 'c'],
  [1010, 510, 1.15, 'a'], [1096, 520, 1.4, 'b'], [1420, 540, 1.9, 'a'], [1536, 566, 2.6, 'c'],
]
const PINES = [[118, 540, 1.7], [330, 530, 1.4], [462, 512, 1.1], [520, 516, 1.3], [752, 506, 0.9], [940, 506, 0.95], [1160, 524, 1.5], [1350, 528, 1.5], [1476, 544, 1.9]]
const SHRUBS = [[20, 604, 34], [96, 596, 24], [215, 588, 28], [345, 580, 20], [566, 572, 20], [630, 574, 16], [980, 566, 18], [1050, 576, 24], [1130, 584, 20], [1392, 590, 24], [1450, 602, 32], [1580, 610, 38]]

const KINDS = {
  spring: ['tulip', 'daisy', 'bluebell', 'lavender', 'daisy', 'bluebell'],
  summer: ['sunflower', 'daisy', 'lavender', 'poppy', 'sunflower', 'bluebell'],
  autumn: ['marigold', 'sunflower', 'allium', 'poppy', 'marigold', 'sunflower'],
}
/* Two rows, tall at the sides and low in the middle, where the card stands. */
const bed = (n, base, seed) => Array.from({ length: n }, (_, i) => {
  const x = ((i + 0.5) / n) * 1600 + ((i * 37 + seed) % 23) - 11
  const side = Math.abs(x - 800) / 800
  return { x, y: base + ((i * 13 + seed) % 17) - 8, h: 128 + side * 92 + ((i * 29 + seed) % 26), seed: i * 41 + seed, i: i + seed }
})
const FLOWERS = [...bed(21, 822, 3), ...bed(19, 888, 10)]
const EVERGREENS = [...bed(15, 806, 4), ...bed(13, 880, 9)]

function RoundTree([x, y, s, tone]) {
  return (
    <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-4 0L-2.500 -34H2.500L4 0Z" fill="var(--trunk)" />
      <path className={`crown-${tone}`} d="M0 -96L25 -84L36 -58L28 -33L4 -22L-24 -30L-36 -56L-26 -83Z" />
      <path className="lit" d="M0 -96L-26 -83L-36 -56L-8 -60Z" />
      <path className="shade" d="M36 -58L28 -33L4 -22L-24 -30L-8 -60Z" />
      <path className="snow" d="M0 -98L25 -86L33 -66L14 -74L2 -66L-14 -74L-33 -64L-26 -85Z" />
    </g>
  )
}

function Pine([x, y, s]) {
  return (
    <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-3 0V-16H3V0Z" fill="var(--trunk)" />
      {[[-12, 30, 40], [-36, 24, 36], [-58, 17, 32]].map(([base, half, tall]) => (
        <g key={base} transform={`translate(0 ${base})`}>
          <path className="needle" d={`M${-half} 0L0 ${-tall}L${half} 0L0 5Z`} />
          <path className="shade" d={`M0 ${-tall}L${half} 0L0 5Z`} />
          <path className="snow" d={`M${-half * 0.55} ${-tall * 0.45}L0 ${-tall}L${half * 0.55} ${-tall * 0.45}L${half * 0.2} ${-tall * 0.55}L0 ${-tall * 0.36}L${-half * 0.2} ${-tall * 0.55}Z`} />
        </g>
      ))}
    </g>
  )
}

function Shrub([x, y, r, berries]) {
  return (
    <g key={`${x} ${y}`} transform={`translate(${x} ${y}) scale(${r / 20})`}>
      <path className="needle" d="M-20 6L-21 -5L-11 -16L3 -19L16 -12L21 1L15 9H-14Z" />
      <path className="lit" d="M-21 -5L-11 -16L3 -19L-4 -6Z" />
      <path className="shade" d="M21 1L15 9H-14L-4 -6Z" />
      <path className="snow" d="M-19 -8L-11 -18L3 -21L17 -13L8 -11L-1 -14L-9 -9Z" />
      {berries && <g fill="#c8323a"><circle cx="-11" cy="-2" r="2" /><circle cx="-7" cy="1" r="2" /><circle cx="6" cy="-4" r="2" /><circle cx="10" cy="0" r="2" /><circle cx="1" cy="4" r="2" /></g>}
    </g>
  )
}

function Pumpkin([x, y, s]) {
  return (
    <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-2 -28L2 -40L8 -38L4 -27Z" fill="#66733a" />
      <ellipse cx="-15" cy="-14" rx="15" ry="15" fill="#cf6f28" />
      <ellipse cx="15" cy="-14" rx="15" ry="15" fill="#c2621f" />
      <ellipse cy="-14" rx="14" ry="17" fill="#ec8f3a" />
    </g>
  )
}

function Snowman() {
  return (
    <g transform="translate(1096 716)">
      <path d="M-34 -62L-66 -86M34 -62L68 -82" stroke="var(--trunk)" strokeWidth="5" strokeLinecap="round" />
      <circle cy="-30" r="42" fill="#d6e4ef" /><path d="M0 12A42 42 0 0 0 40 -42A52 52 0 0 1 -20 7Z" fill="#b3cadc" />
      <circle cy="-90" r="29" fill="#e3edf5" />
      <path d="M-25 -72Q0 -58 25 -72L23 -61Q0 -48 -23 -61ZM10 -64L24 -62L20 -34L8 -36Z" fill="#c8323a" />
      <path d="M0 -92L-26 -86L0 -84Z" fill="#ee8b34" />
      <g fill="#2b3540"><circle cx="-11" cy="-99" r="3.400" /><circle cx="9" cy="-99" r="3.400" /><circle cy="-42" r="3.400" /><circle cy="-26" r="3.400" />
        <path d="M-30 -112H30V-118H19V-146H-19V-118H-30Z" /></g>
    </g>
  )
}

/** The garden behind the sign-in card, drawn flat so three.js is not loaded before sign-in. */
function LoginGarden() {
  const season = useSeason()
  return (
    <div className="login-garden" aria-hidden>
      <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" focusable="false">
        <defs>
          <linearGradient id="login-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--sky-1)" />
            <stop offset=".6" stopColor="var(--sky-2)" />
          </linearGradient>
        </defs>
        <rect width="1600" height="900" fill="url(#login-sky)" />
        <g className="scene-stars" fill="#fff">
          {Array.from({ length: 34 }, (_, i) => <circle key={i} cx={(i * 211 + 40) % 1600} cy={(i * 67 + 24) % 330} r={1.2 + (i % 3) * 0.6} />)}
        </g>
        <g className="login-sun" fill="var(--sun)"><circle r="92" opacity=".22" /><circle r="56" /></g>
        <g className="login-clouds" fill="var(--cloud)">
          <path d="M210 190a30 30 0 0 1 56-15a40 40 0 0 1 74 8a25 25 0 0 1 23 42H224a20 20 0 0 1-14-35Z" />
          <path d="M640 112a24 24 0 0 1 45-12a32 32 0 0 1 59 7a20 20 0 0 1 18 33H651a16 16 0 0 1-11-28Z" />
          <path d="M1390 240a24 24 0 0 1 45-12a32 32 0 0 1 59 7a20 20 0 0 1 18 33h-111a16 16 0 0 1-11-28Z" />
        </g>
        <g className="login-land">
          <path d="M0 470L150 392L300 440L470 366L640 430L800 384L990 436L1180 360L1370 424L1600 372V1200H0Z" fill="var(--hill-1)" />
          <path d="M0 520L220 470L460 500L760 478L1040 502L1300 466L1600 506V1200H0Z" fill="var(--hill-2)" />
          {PINES.map(Pine)}
          {TREES.map(RoundTree)}
          <path d="M0 590L260 566L560 556L860 552L1180 566L1420 570L1600 596V1200H0Z" fill="var(--hill-3)" />
          <path className="login-path" d="M-16 0H18L44 40L26 96L78 170L40 360H-150L-50 170L-24 96L6 40Z" fill="var(--path)" />
          {SHRUBS.map(Shrub)}
          <g className="login-cabin">
            <g className="login-smoke" fill="#fff"><circle cx="30" cy="-98" r="6" /><circle cx="30" cy="-98" r="6" /><circle cx="30" cy="-98" r="6" /></g>
            <Cabin />
          </g>
          {season === 'winter' && <Snowman />}
        </g>
        <path className="login-soil" d="M0 792L180 770L420 790L700 806L960 800L1240 786L1450 768L1600 784V900H0Z" />
        <g className="login-bed">
          {season === 'winter'
            ? EVERGREENS.map(({ x, y, h, i }) => (i % 4 === 1 ? Pine([x, y + 10, h / 110]) : Shrub([x, y - 14, h / 3.4, i % 2 === 0])))
            : FLOWERS.map(({ x, y, h, seed, i }) => (
              <Plant key={`${x} ${y}`} kind={KINDS[season][i % 6]} stage={i % 7 === 3 ? 4 : 5} seed={seed} x={x - h * 0.4} y={y - h * 0.96} width={h * 0.79} height={h} />
            ))}
          {season === 'autumn' && [[330, 884, 1.5], [420, 892, 1.1], [1180, 890, 1.3], [1262, 882, 1.7], [700, 890, 1]].map(Pumpkin)}
        </g>
      </svg>
      <SeasonAir count={26} />
    </div>
  )
}

export default memo(LoginGarden)
