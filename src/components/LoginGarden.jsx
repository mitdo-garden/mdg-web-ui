import { memo } from 'react'
import { useSeason } from '../seasons.js'
import { Cabin } from './GardenScene.jsx'
import { SeasonAir } from './SeasonFrame.jsx'

/** The same "random" number for the same n, so the garden never changes between visits. */
const chance = (n) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v) }
const TONES = ['a', 'b', 'c']

/** A line of trees standing on `ground(x)`. About a third are pines. */
const treeline = (n, seed, from, to, size, ground) => Array.from({ length: n }, (_, i) => {
  const r = (k) => chance(seed + i * 7 + k)
  const x = from + ((i + 0.5 + (r(1) - 0.5) * 0.9) / n) * (to - from)
  return { x, y: ground(x) + r(2) * 8, s: size * (0.72 + r(3) * 0.56), pine: r(4) < 0.36, tone: TONES[Math.floor(r(5) * 3)] }
}).sort((a, b) => a.y - b.y)

const FAR = treeline(74, 1, -20, 1620, 0.42, (x) => 506 + Math.sin(x / 210) * 9)
const MID = treeline(40, 600, -20, 1620, 0.82, (x) => 552 + Math.sin(x / 260 + 1) * 8).filter(({ x }) => x < 1090 || x > 1300)
const NEAR = [...treeline(7, 1200, -30, 400, 1.75, (x) => 640 - x * 0.09), ...treeline(5, 1310, 1370, 1640, 1.75, (x) => 610 + (x - 1370) * 0.1)]

/** Meadow grass: each row is one path, so the whole foreground is a few shapes. */
const grass = (n, seed, lift, tall, base = 912) => Array.from({ length: n }, (_, i) => {
  const x = (i / n) * 1620 - 10 + chance(seed + i) * 14
  const h = lift + tall * (0.45 + chance(seed + i * 3) * 0.75) * (0.8 + (Math.abs(x - 800) / 800) * 0.5)
  const lean = (chance(seed + i * 5) - 0.42) * tall * 0.6
  return `M${(x - 3.4).toFixed(1)} ${base}Q${(x + lean * 0.2).toFixed(1)} ${(base - h * 0.6).toFixed(1)} ${(x + lean).toFixed(1)} ${(base - h).toFixed(1)}Q${(x + lean * 0.35 + 2).toFixed(1)} ${(base - h * 0.5).toFixed(1)} ${(x + 3.4).toFixed(1)} ${base}Z`
}).join('')
const GRASS = [grass(320, 21, 62, 74), grass(300, 422, 28, 88), grass(250, 903, 0, 92)]
const BLOOMS = Array.from({ length: 84 }, (_, i) => {
  const x = ((i + chance(i + 60)) / 84) * 1600
  return { x, y: 868 - chance(i + 91) * 84 - (Math.abs(x - 800) / 800) * 26, r: 2.6 + chance(i + 17) * 2.6, tone: TONES[i % 3] }
})

function Tree({ x, y, s, pine, tone }) {
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s.toFixed(2)})`}>
      <path d="M-3 2L-1.800 -44H1.800L3 2Z" fill="var(--trunk)" />
      {pine ? (
        <>
          <path className="needle" d="M0 -128L9 -103L6 -104L16 -78L11 -80L22 -52L15 -54L27 -20Q0 -10 -27 -20L-15 -54L-22 -52L-11 -80L-16 -78L-6 -104L-9 -103Z" />
          <path className="shade" d="M0 -128L9 -103L6 -104L16 -78L11 -80L22 -52L15 -54L27 -20Q14 -15 2 -15L5 -60Z" />
          <path className="snow" d="M0 -128L9 -103L2 -108L-9 -103ZM-12 -88L-16 -78L-6 -84L4 -80L16 -78L10 -94L0 -90ZM-18 -62L-22 -52L-8 -60L6 -54L22 -52L16 -68L0 -64Z" />
        </>
      ) : (
        <>
          <path className={`crown-${tone}`} d="M1 -112C13 -113 20 -104 20 -96C31 -92 35 -80 30 -71C38 -61 33 -46 21 -43C14 -33 1 -33 -5 -38C-17 -33 -30 -41 -29 -53C-39 -61 -36 -76 -26 -80C-27 -92 -19 -100 -11 -101C-9 -108 -5 -112 1 -112Z" />
          <path className="shade" d="M20 -96C31 -92 35 -80 30 -71C38 -61 33 -46 21 -43C14 -33 1 -33 -5 -38C-14 -34 -23 -37 -27 -44C-10 -42 6 -50 10 -62C19 -70 22 -84 20 -96Z" />
          <path className="snow" d="M1 -112C13 -113 20 -104 20 -96C25 -94 29 -91 31 -87C22 -91 15 -89 9 -93C0 -97 -6 -90 -13 -89C-19 -89 -22 -85 -28 -79C-28 -91 -19 -100 -11 -101C-9 -108 -5 -112 1 -112Z" />
        </>
      )}
    </g>
  )
}
const trees = (list) => list.map((t) => <Tree key={t.x} {...t} />)

/** The garden behind the sign-in card, drawn flat so three.js is not loaded before sign-in. */
function LoginGarden() {
  const season = useSeason()
  return (
    <div className="login-garden" aria-hidden>
      <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" focusable="false">
        <defs>
          <linearGradient id="login-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--sky-1)" />
            <stop offset=".58" stopColor="var(--sky-2)" />
          </linearGradient>
          <radialGradient id="login-glow">
            <stop offset="0" stopColor="var(--glow)" stopOpacity=".85" />
            <stop offset=".45" stopColor="var(--glow)" stopOpacity=".32" />
            <stop offset="1" stopColor="var(--glow)" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="login-mist" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--sky-2)" stopOpacity="0" />
            <stop offset="1" stopColor="var(--sky-2)" stopOpacity=".6" />
          </linearGradient>
        </defs>
        <rect width="1600" height="900" fill="url(#login-sky)" />
        <g className="scene-stars" fill="#fff">
          {Array.from({ length: 60 }, (_, i) => <circle key={i} cx={chance(i + 300) * 1600} cy={chance(i + 500) * 340} r={0.6 + chance(i + 700) * 0.9} />)}
        </g>
        <g className="login-land">
          <circle className="login-glow" cx="1080" cy="330" r="380" fill="url(#login-glow)" />
          <path className="ridge-1" d="M0 420C90 392 150 344 236 340C330 336 372 398 470 392C566 386 610 318 706 316C812 314 850 382 950 384C1056 386 1108 304 1216 306C1320 308 1376 372 1460 366C1520 362 1560 340 1600 334V1200H0Z" />
          <path className="ridge-2" d="M0 462C140 424 238 410 360 436C500 466 590 416 730 420C880 424 960 462 1100 440C1260 414 1420 424 1600 452V1200H0Z" />
          <rect y="380" width="1600" height="130" fill="url(#login-mist)" />
          <path d="M0 500C220 478 420 512 660 502S1160 484 1600 504V1200H0Z" fill="var(--hill-1)" />
          <g className="trees-far">{trees(FAR)}</g>
          <path d="M0 542C260 524 520 552 800 540S1320 530 1600 546V1200H0Z" fill="var(--hill-2)" />
          <g className="trees-mid">{trees(MID)}</g>
          <path className="login-path" d="M-7 0H8C16 18 -4 30 8 52C26 84 6 120 40 240H-70C-54 130 -26 92 -20 54C-16 30 -2 18 -7 0Z" fill="var(--path)" />
          <g className="login-cabin"><Cabin /></g>
          {trees(NEAR)}
        </g>
        <path className="login-field" d="M0 742C300 716 560 760 820 750S1340 716 1600 740V900H0Z" fill="var(--hill-3)" />
        <g className="login-meadow">
          <path className="grass-1" d={GRASS[0]} />
          <path className="grass-2" d={GRASS[1]} />
          {season !== 'winter' && BLOOMS.map(({ x, y, r, tone }) => <ellipse key={x} className={`bloom-${tone}`} cx={x.toFixed(1)} cy={y.toFixed(1)} rx={r.toFixed(1)} ry={(r * 0.8).toFixed(1)} />)}
          <path className="grass-3" d={GRASS[2]} />
        </g>
      </svg>
      <SeasonAir count={season === 'autumn' || season === 'winter' ? 24 : 9} />
    </div>
  )
}

export default memo(LoginGarden)
