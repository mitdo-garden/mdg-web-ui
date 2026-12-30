import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check } from 'lucide-react'
import { customName, fieldName } from '../customs.js'
import { CONTENT, textOf } from '../fields.js'
import { useDarkMode } from '../theme.js'
import CustomPreview from './CustomPreview.jsx'

/**
 * Choose which of several customizations a tempo uses, with a preview of this tempo. Without `onCancel` it has to be
 * answered; one is always picked, so that takes one click.
 */
export default function ChooseCustom({ customs, current, name, content, values, onChoose, onCancel }) {
  const { dark } = useDarkMode()
  const [picked, setPicked] = useState(current)
  const panelRef = useRef(null)
  const cancelRef = useRef(onCancel)
  cancelRef.current = onCancel
  const custom = customs.find((c) => c.id === picked) || customs[0]
  const filled = { ...custom, fields: custom.fields.map((f) => ({ ...f, value: (f.type === CONTENT ? content : textOf(f, values)) || f.value })) }

  useEffect(() => {
    const before = document.activeElement
    const panel = panelRef.current
    panel.querySelector('[aria-checked=true]')?.focus()
    // First, so that the popup below does not take the key too.
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopImmediatePropagation()
        cancelRef.current?.()
      } else if (e.key === 'Tab') {
        const all = [...panel.querySelectorAll('button, a[href], input')].filter((x) => !x.disabled)
        const at = all.indexOf(document.activeElement)
        const to = e.shiftKey ? (at <= 0 ? all.length - 1 : null) : (at < 0 || at === all.length - 1 ? 0 : null)
        if (to === null) return
        e.preventDefault()
        all[to].focus()
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => {
      window.removeEventListener('keydown', onKey, true)
      if (before?.isConnected) before.focus()
    }
  }, [])

  return createPortal(
    <div className="tempo-peek-backdrop choose-backdrop" role="presentation" onPointerDown={(e) => { if (e.target === e.currentTarget) onCancel?.() }}>
      <div ref={panelRef} className="tempo-peek season-popup choose-custom" role="dialog" aria-modal="true" aria-labelledby="choose-custom-title" data-color-mode={dark ? 'dark' : 'light'}>
        <header>
          <h2 id="choose-custom-title">How should this tempo look?</h2>
          <p className="sm muted">Its tags fit {customs.length} customizations. You can change this later.</p>
        </header>
        <div className="choose-body">
          <div className="custom-choice" role="radiogroup" aria-label="Customization of this tempo">
            {customs.map((c) => {
              const on = c.id === custom.id
              return (
                <button key={c.id} type="button" role="radio" aria-checked={on} aria-label={customName(c)} aria-describedby={`custom-fields-${c.id}`} onClick={() => setPicked(c.id)}>
                  <span className="custom-choice-text">
                    <b>{customName(c)}</b>
                    <span id={`custom-fields-${c.id}`}>{c.fields.map(fieldName).join(', ')}</span>
                  </span>
                  <span className="custom-choice-mark">{on && <Check size={14} strokeWidth={3} aria-hidden="true" />}</span>
                </button>
              )
            })}
          </div>
          <div className="choose-preview" role="group" aria-label="Preview">
            <CustomPreview key={custom.id} custom={filled} name={name || 'Tempo name'} showTags={false} />
          </div>
        </div>
        <div className="create-tempo-foot">
          {onCancel && <button type="button" className="ghost" onClick={onCancel}>Cancel</button>}
          <button type="button" className="primary" onClick={() => onChoose(custom.id)}>OK</button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
