// Sets the season's colours on the page before the first landscape is drawn.
import '../seasons.js'

/** Log cabin standing on 0,0. */
export function Cabin() {
  return (
    <>
      <path d="M22 -58V-94H37V-46Z" fill="var(--cabin-stone)" />
      <path d="M-44 0V-46L0 -86L44 -46V0Z" fill="var(--cabin-dark)" />
      {[0, 1, 2, 3, 4].map((i) => <rect key={i} x="-48" y={-10 - i * 9.2} width="96" height="8.200" rx="4.100" fill={i % 2 ? 'var(--cabin-log-2)' : 'var(--cabin-log)'} />)}
      {[0, 1, 2, 3].map((i) => <rect key={i} x={-37 + i * 10} y={-56 - i * 9.2} width={74 - i * 20} height="8.200" rx="4.100" fill={i % 2 ? 'var(--cabin-log)' : 'var(--cabin-log-2)'} />)}
      <path d="M0 -94L58 -41L52 -34L0 -81L-52 -34L-58 -41Z" fill="var(--cabin-roof)" />
      <path d="M-9 0V-30H9V0Z" fill="var(--cabin-door)" />
      {[-28, 28].map((x) => (
        <g key={x}>
          <rect x={x - 9} y="-34" width="18" height="16" fill="var(--cabin-pane)" stroke="var(--cabin-trim)" strokeWidth="2.400" />
          <path d={`M${x} -34V-18M${x - 9} -26H${x + 9}`} stroke="var(--cabin-trim)" strokeWidth="1.400" />
        </g>
      ))}
      <circle cy="-61" r="6" fill="var(--cabin-pane)" stroke="var(--cabin-trim)" strokeWidth="2.200" />
    </>
  )
}

/** Landscape behind the walk. Colours come from garden.css, so it turns to night in dark mode. */
export default function GardenScene({ className = '' }) {
  return (
    <svg className={`scene ${className}`} viewBox="0 0 1200 300" preserveAspectRatio="xMidYMax slice" aria-hidden focusable="false">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--sky-1)" />
          <stop offset="1" stopColor="var(--sky-2)" />
        </linearGradient>
      </defs>
      <rect width="1200" height="300" fill="url(#sky)" />
      <g className="scene-stars" fill="#fff">
        {[[90, 40], [210, 84], [330, 30], [470, 66], [610, 28], [700, 92], [800, 44], [1010, 34], [1090, 96], [1150, 50]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="1.6" />)}
      </g>
      <circle cx="905" cy="82" r="60" fill="var(--sun)" opacity=".22" />
      <circle cx="905" cy="82" r="36" fill="var(--sun)" />
      <g fill="var(--cloud)">
        <path d="M560 92a18 18 0 0 1 34-9a24 24 0 0 1 44 5a15 15 0 0 1 14 25h-84a12 12 0 0 1-8-21Z" />
        <path d="M1040 66a13 13 0 0 1 25-6a18 18 0 0 1 33 4a11 11 0 0 1 9 19h-62a9 9 0 0 1-5-17Z" />
      </g>
      <path d="M0 190C160 120 290 150 430 176S720 120 880 156S1100 130 1200 160V300H0Z" fill="var(--hill-1)" />
      <path d="M0 226C180 178 330 214 520 212S860 172 1200 220V300H0Z" fill="var(--hill-2)" />
      {[[716, 200, 1], [748, 204, 0.8], [1096, 214, 1.15], [1140, 220, 0.85], [60, 220, 1], [470, 216, 0.75]].map(([x, y, s]) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
          <path d="M-2.500 0V-26H2.500V0Z" fill="var(--trunk)" />
          <path d="M0 -82C-20 -60 -23 -20 0 -16C23 -20 20 -60 0 -82Z" fill="var(--tree)" />
          <path d="M0 -82C20 -60 23 -20 0 -16C9 -34 9 -60 0 -82Z" fill="var(--tree-shade)" />
        </g>
      ))}
      <g transform="translate(948 230)"><Cabin /></g>
      <path d="M0 254C220 226 420 262 640 244S1000 232 1200 252V300H0Z" fill="var(--hill-3)" />
      <path d="M928 300C930 274 946 258 930 228L936 228C962 256 962 274 984 300Z" fill="var(--path)" />
    </svg>
  )
}
