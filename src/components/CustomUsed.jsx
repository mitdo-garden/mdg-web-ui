import { customName, loadCustoms, useCustoms, useCustomsFailed, useKnownFields } from '../customs.js'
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
          <span className="sm muted">Customize with</span>
          {fitting.map((c) => (
            <button key={c.id} type="button" role="radio" aria-checked={c.id === custom.id} className={`chip ${c.id === custom.id ? 'on' : ''}`} onClick={() => c.id !== custom.id && onChoose(c.id)}>{customName(c)}</button>
          ))}
        </div>
      ) : custom.id && <p className="sm muted custom-used">Customized by “{customName(custom)}”</p>}
      {hidden.length > 0 && <p className="sm muted custom-used">Not shown here, but kept: {hidden.join(', ')}</p>}
    </>
  )
}
