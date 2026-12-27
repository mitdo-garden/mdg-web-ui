import { LEVELS } from '../lib.js'
import { waterLabel } from '../beds.js'

/** Plain list shown only when the browser cannot draw the 3D garden. */
export default function PlantList({ beds, note, onOpen }) {
  return (
    <div className="plant-list">
      <p>{note}</p>
      {beds.map((bed) => (
        <section key={bed.key}>
          <h2>{bed.name}</h2>
          {bed.tempos.map((t) => (
            <button key={t.id} type="button" onClick={() => onOpen(t.id)}>
              <b>{t.name}</b> <span>{LEVELS[Math.min(4, Math.max(0, (t.confidence || 1) - 1))]}. {waterLabel(t)}</span>
            </button>
          ))}
        </section>
      ))}
    </div>
  )
}
