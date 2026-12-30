import { forwardRef } from 'react'
import { MAX_ENTITY_NAME, clampEntityName, nameLen } from '../lib.js'

/** The popup's title, editable in place. It wraps, so a long name stays readable on a phone. */
const NameInput = forwardRef(function NameInput({ value, onChange, onBlur, placeholder, label = 'Tempo name' }, ref) {
  const length = nameLen(value)
  return (
    <div className="name-input">
      <div data-value={value || placeholder}>
        <textarea
          ref={ref}
          rows={1}
          value={value}
          onChange={(e) => onChange(clampEntityName(e.target.value.replace(/\s*\n\s*/g, ' ')))}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); e.currentTarget.blur() } }}
          onBlur={onBlur}
          maxLength={MAX_ENTITY_NAME}
          placeholder={placeholder}
          aria-label={label}
        />
      </div>
      {length > MAX_ENTITY_NAME - 12 && <span className="xs muted">{length}/{MAX_ENTITY_NAME}</span>}
    </div>
  )
})

export default NameInput
