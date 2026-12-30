import { Check } from 'lucide-react'
import { customName, fieldName, loadCustoms, useCustoms, useCustomsFailed, useKnownFields } from '../customs.js'
import { fittingCustoms, hiddenTexts } from '../fields.js'

/** Without them a tempo could show the wrong fields, so it says so. */
export function CustomsFailed() {
  if (!useCustomsFailed()) return null
  return (
    <p className="sm custom-note custom-warn" role="alert">
      Your customizations did not load, so this may not show all fields. <button type="button" onClick={(e) => { e.stopPropagation(); loadCustoms() }}>Try again</button>
    </p>
  )
}

/** Under the tags of a tempo: the customization it uses, a choice if several fit, and what it has that is not shown. */
export default function CustomUsed({ tags, custom, values, onChoose }) {
  const fitting = fittingCustoms(useCustoms(), tags)
  const known = useKnownFields()
  if (useCustomsFailed()) return <CustomsFailed />
  const hidden = hiddenTexts(custom.fields, values, known)
  return (
    <>
      {fitting.length > 1 ? (
        <div className="custom-choice" role="radiogroup" aria-label="Customization of this tempo">
          <p>Customize with</p>
          {fitting.map((c) => {
            const on = c.id === custom.id
            return (
              <button key={c.id} type="button" role="radio" aria-checked={on} aria-label={customName(c)} aria-describedby={`custom-fields-${c.id}`} onClick={() => !on && onChoose(c.id)}>
                <span className="custom-choice-text">
                  <b>{customName(c)}</b>
                  <span id={`custom-fields-${c.id}`}>{c.fields.map(fieldName).join(', ')}</span>
                </span>
                <span className="custom-choice-mark">{on && <Check size={14} strokeWidth={3} aria-hidden="true" />}</span>
              </button>
            )
          })}
        </div>
      ) : custom.id && <p className="sm muted custom-used">Customized by “{customName(custom)}”</p>}
      {hidden.length > 0 && <p className="sm muted custom-used">Not shown here, but kept: {hidden.join(', ')}</p>}
    </>
  )
}
