import Plant from './Plant.jsx'
import { LEVELS, tone } from '../lib.js'

/** Confidence 1–5, shown as the plant it would be. */
export default function GrowthPicker({ kind, seed = 0, value = 0, disabled = false, onPick }) {
  return (
    <div className="rate" role="group" aria-label="Confidence">
      {LEVELS.map((label, i) => (
        <button
          key={label}
          type="button"
          className={value === i + 1 ? `on tone-${tone(i + 1)}` : ''}
          aria-pressed={value === i + 1}
          disabled={disabled}
          onClick={() => onPick(i + 1)}
        >
          <Plant kind={kind} stage={i + 1} seed={seed} />
          <span><b>{i + 1}</b> {label}</span>
        </button>
      ))}
    </div>
  )
}
