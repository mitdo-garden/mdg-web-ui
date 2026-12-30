import { useEffect, useRef, useState } from 'react'
import { fieldName, shownFields } from '../customs.js'
import { ATTACHMENTS, CONTENT, fieldKey, textOf } from '../fields.js'
import HandwritingPad, { HandwritingView } from './Handwriting.jsx'
import MarkdownEditor from './MarkdownEditor.jsx'
import MarkdownPreview from './MarkdownPreview.jsx'

const INPUT = { text: 'text', number: 'number', date: 'date', link: 'url' }
const isRich = (field) => field.type === 'markdown' || field.type === CONTENT

/** One field, whatever its type. */
export function FieldInput({ field, value, onChange, onBlur, height = 240 }) {
  if (isRich(field)) {
    return <MarkdownEditor value={value} onChange={onChange} onBlur={onBlur} ariaLabel={fieldName(field)} height={height} />
  }
  if (field.type === 'drawing') {
    return <HandwritingPad value={value} onChange={onChange} onBlur={onBlur} label={fieldName(field)} />
  }
  return (
    <input
      className="field-input"
      type={INPUT[field.type]}
      step={field.type === 'number' ? 'any' : undefined}
      value={value}
      aria-label={fieldName(field)}
      placeholder={field.type === 'link' ? 'https://' : undefined}
      onChange={(e) => onChange(e.target.value)}
      onBlur={onBlur}
    />
  )
}

/** Edits in place and saves when you leave the field or close the popup. */
export function FieldEditor({ field, value, onSave }) {
  const [draft, setDraft] = useState(value ?? '')
  const draftRef = useRef(value ?? '')
  const savedRef = useRef(value ?? '')
  const dirtyRef = useRef(false)
  const onSaveRef = useRef(onSave)
  onSaveRef.current = onSave

  useEffect(() => {
    if (dirtyRef.current) return
    const next = value ?? ''
    if (next === draftRef.current) return
    draftRef.current = next
    savedRef.current = next
    setDraft(next)
  }, [value])

  const flush = () => {
    const next = draftRef.current ?? ''
    if (next === savedRef.current) return
    savedRef.current = next
    dirtyRef.current = false
    onSaveRef.current(next)
  }

  useEffect(() => () => flush(), [])

  return (
    <FieldInput
      field={field}
      value={draft}
      height={field.type === CONTENT ? 280 : 200}
      onChange={(next) => {
        dirtyRef.current = true
        draftRef.current = next ?? ''
        setDraft(next ?? '')
      }}
      onBlur={flush}
    />
  )
}

function shortDate(value) {
  const d = new Date(`${value}T00:00`)
  return Number.isNaN(d.getTime()) ? value : d.toLocaleDateString(undefined, { dateStyle: 'medium' })
}

function FieldValue({ field, value, className }) {
  if (isRich(field)) return <MarkdownPreview source={value} className={className} />
  if (field.type === 'drawing') return <HandwritingView value={value} label={fieldName(field)} />
  if (field.type === 'link' && /^https?:\/\//i.test(value)) {
    return <p><a href={value} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()}>{value}</a></p>
  }
  return <p>{field.type === 'date' ? shortDate(value) : value}</p>
}

/** The filled fields to show, in order: [field, value]. */
export function filledFields(custom, content, values) {
  return shownFields(custom, { content })
    .filter((field) => field.type !== ATTACHMENTS)
    .map((field) => [field, String((field.type === CONTENT ? content : textOf(field, values)) ?? '')])
    .filter(([, value]) => value.trim())
}

/** Fields to read, in review and in the walk. A lone Content field needs no heading. */
export function FieldsView({ filled, className }) {
  const plain = filled.length === 1 && filled[0][0].type === CONTENT
  return filled.map(([field, value]) => (
    plain ? <FieldValue key={fieldKey(field)} field={field} value={value} className={className} /> : (
      <section key={fieldKey(field)} className="field-view">
        <h2>{fieldName(field)}</h2>
        <FieldValue field={field} value={value} className={className} />
      </section>
    )
  ))
}
