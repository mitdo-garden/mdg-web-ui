import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Eye, EyeOff, GripVertical, Paperclip, PenLine, Pencil, Plus, Trash2, X } from 'lucide-react'
import { useStore } from '../store.jsx'
import { useDarkMode } from '../theme.js'
import {
  ATTACHMENTS_ID, BUILT_IN, CONTENT_ID, FIELD_TYPES, TAB_LABEL, customFor, customName, deleteCustom, fieldName, newCustom, newField,
  sameTags, saveCustom, shownTabs, useCustoms,
} from '../customs.js'
import PartSlot, { PARTS } from '../parts.jsx'
import { useConfirm } from './ConfirmDialog.jsx'
import MarkdownPreview from './MarkdownPreview.jsx'
import NameInput from './NameInput.jsx'
import { Garland, SeasonBand } from './SeasonFrame.jsx'
import SortableList from './SortableList.jsx'
import TagPicker from './TagPicker.jsx'

const EXAMPLE = 'An example in your own words.'
const INPUT = { number: 'number', date: 'date', link: 'url' }
// The built-in ones keep their type: every tempo already has them.
const BUILT_IN_KIND = { [CONTENT_ID]: 'Rich text', [ATTACHMENTS_ID]: 'Files' }

// Changes not saved yet, by id. They wait here when you look at another page, until a reload.
const drafts = new Map()
export const hasDraft = (id) => drafts.has(id)

const FilesBox = () => <div className="custom-box muted"><Paperclip size={15} aria-hidden /> Images, video, sound and files</div>

const PadBox = () => <div className="custom-box is-tall muted"><PenLine size={15} aria-hidden /> Write or draw with a finger, pen or mouse</div>

function TabNote({ tab }) {
  return <p className="muted">{tab === 'review' ? 'How confident are you, from 1 to 5.' : 'Channels, frequency and time.'}</p>
}

/** The popup as a tempo will show it, without the editing tools. */
function Preview({ custom, actions }) {
  const { state } = useStore()
  const tabs = shownTabs(custom)
  const [chosen, setTab] = useState(null)
  const tab = tabs.some(([id]) => id === chosen) ? chosen : tabs[0][0]
  const name = state.tempos.find((t) => customFor([custom], t.tags).id === custom.id)?.name || 'Tempo name'

  return (
    <>
      <SeasonBand>
        <div className="tempo-peek-head">
          <div className="tempo-peek-titles">
            <div className="speak-line">
              <h2>{name}</h2>
              <PartSlot slot="name" custom={custom} text={name} />
            </div>
          </div>
          {actions}
        </div>
        <div className="tabs" role="tablist" aria-label="Preview tabs">
          {tabs.map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={tab === id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>{label}</button>
          ))}
        </div>
      </SeasonBand>
      <div className="tempo-peek-body">
        {tab === 'content' ? (
          <div className="stack">
            <section>
              <h2>Tags</h2>
              <div className="tag-row">{custom.tags.map((tag) => <span key={tag}>{tag}</span>)}</div>
            </section>
            {custom.fields.map((field) => (
              <section key={field.id}>
                <h2>{fieldName(field)}</h2>
                {field.type === 'attachments' ? <FilesBox /> : field.type === 'drawing' ? <PadBox /> : (
                  <div className={`custom-box ${field.type === 'markdown' ? 'is-tall' : ''}`}>
                    {field.type === 'markdown' ? <MarkdownPreview source={field.value} /> : field.value}
                  </div>
                )}
              </section>
            ))}
          </div>
        ) : tab === 'examples' ? (
          <div className="ex">
            <span className="ex-n" aria-hidden>1</span>
            <p className="ex-text is-static">{EXAMPLE}</p>
            <PartSlot slot="example" custom={custom} text={EXAMPLE} index={0} />
          </div>
        ) : <TabNote tab={tab} />}
      </div>
    </>
  )
}

/** The extra components of one place, each switched on or off where it will appear. */
function PartSwitches({ slot, custom, text, onChange }) {
  return PARTS.filter((part) => part.slot === slot).map((part) => {
    const on = custom.parts.includes(part.id)
    if (!on) {
      return (
        <button key={part.id} type="button" className="add-here" title={part.about} onClick={() => onChange([...custom.parts, part.id])}>
          <Plus size={15} aria-hidden /> {part.label}
        </button>
      )
    }
    return (
      <span key={part.id} className="part-here">
        <PartSlot slot={slot} custom={{ ...custom, parts: custom.parts.filter((id) => id === part.id || PARTS.find((p) => p.id === id)?.slot !== slot) }} text={text} index={0} />
        <button type="button" className="ghost" aria-label={`Remove ${part.label}`} title={`Remove ${part.label}`} onClick={() => onChange(custom.parts.filter((id) => id !== part.id))}><X size={15} aria-hidden /></button>
      </span>
    )
  })
}

function FieldBlock({ field, grip, place, fresh, onChange, onRemove }) {
  const set = (patch) => onChange({ ...field, ...patch })
  const label = fieldName(field)
  return (
    <>
      <button type="button" className="ghost sort-grip" aria-label={`Move ${label}, ${place}. Use the arrow keys.`} title="Drag to reorder" {...grip}>
        <GripVertical size={18} aria-hidden />
      </button>
      <div className="field-block">
        <div className="field-head">
          <input
            className="field-title"
            value={field.name}
            maxLength={40}
            placeholder="Name this field"
            aria-label="Field name"
            autoFocus={fresh}
            onChange={(e) => set({ name: e.target.value })}
          />
          {BUILT_IN_KIND[field.id] ? <span className="sm muted">{BUILT_IN_KIND[field.id]}</span> : (
            <select value={field.type} aria-label={`Type of ${label}`} onChange={(e) => set({ type: e.target.value, value: '' })}>
              {FIELD_TYPES.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
            </select>
          )}
          <button type="button" className="ghost" aria-label={`Remove ${label}`} title="Remove" onClick={onRemove}><Trash2 size={16} aria-hidden /></button>
        </div>
        {field.type === 'attachments' ? <FilesBox /> : field.type === 'drawing' ? <PadBox /> : field.type === 'markdown' ? (
          <textarea className="custom-box" rows={3} value={field.value} placeholder="Starting text for new tempos (optional)" aria-label={`Starting text of ${label}`} onChange={(e) => set({ value: e.target.value })} />
        ) : (
          <input className="custom-box" type={INPUT[field.type] || 'text'} step="any" value={field.value} placeholder="Starting value for new tempos (optional)" title="Starting value for new tempos" aria-label={`Starting value of ${label}`} onChange={(e) => set({ value: e.target.value })} />
        )}
      </div>
    </>
  )
}

/** A tempo popup you change in place: its name, tags, tabs, fields and extra components. */
export default function CustomizePopup({ id, saved, onClose }) {
  const customs = useCustoms()
  const confirm = useConfirm()
  const { dark } = useDarkMode()
  const [custom, setCustom] = useState(() => drafts.get(id) || saved || newCustom())
  const [tab, setTab] = useState('content')
  const [preview, setPreview] = useState(false)
  const [added, setAdded] = useState(null)
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')
  const nameRef = useRef(null)
  const closeRef = useRef(null)
  const dirty = drafts.has(id)
  const twin = customs.find((c) => c.id !== custom.id && sameTags(c.tags, custom.tags))
  const missing = BUILT_IN.filter((f) => !custom.fields.some((x) => x.id === f.id))
  const shown = custom.tabs.find((t) => t.id === tab)

  const set = (patch) => {
    const next = { ...custom, ...patch }
    drafts.set(id, next)
    setCustom(next)
  }

  const leave = () => {
    drafts.delete(id)
    onClose()
  }

  const cancel = async () => {
    if (busy) return
    if (dirty) {
      const ok = await confirm({
        title: saved ? `Discard changes to “${customName(saved)}”?` : 'Discard this customization?',
        message: 'What you changed here will be lost.',
        confirmLabel: 'Discard',
      })
      if (!ok) return
    }
    leave()
  }
  const cancelRef = useRef(cancel)
  cancelRef.current = cancel

  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    ;(saved ? closeRef : nameRef).current?.focus()
    const onKey = (e) => {
      if (e.key !== 'Escape') return
      e.preventDefault()
      cancelRef.current()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /** Closes once it is saved. Otherwise the popup stays, with everything in it. */
  const store = async (job) => {
    setBusy(true)
    setProblem('')
    try {
      await job()
      leave()
    } catch (err) {
      console.error('save customization failed', err)
      setProblem(err.status ? err.message : 'No connection to the garden. Try again.')
      setBusy(false)
    }
  }

  const remove = async () => {
    const ok = await confirm({
      title: `Delete “${customName(saved)}”?`,
      message: 'Tempos that use it go back to the standard popup, or to another customization that fits. What you wrote in its fields is kept, but no longer shown.',
    })
    if (!ok) return
    store(() => deleteCustom(id))
  }

  const addField = (field) => {
    setAdded(field.id)
    set({ fields: [...custom.fields, field] })
  }

  const actions = (
    <div className="tempo-peek-actions">
      <button type="button" className="ghost" aria-pressed={preview} onClick={() => setPreview(!preview)}>
        {preview ? <><Pencil size={15} aria-hidden /> Edit</> : <><Eye size={16} aria-hidden /> Preview</>}
      </button>
      <button ref={closeRef} type="button" className="ghost" aria-label="Close" onClick={cancel}><X size={16} aria-hidden /></button>
    </div>
  )

  return createPortal(
    <div className="tempo-peek-backdrop" role="presentation" onPointerDown={(e) => { if (e.target === e.currentTarget) cancel() }}>
      <div className="tempo-peek season-popup customize-popup" role="dialog" aria-modal="true" aria-label={saved ? `Update ${customName(saved)}` : 'New customization'}>
        <Garland />
        <div className="tempo-peek-main" data-color-mode={dark ? 'dark' : 'light'}>
          {preview ? <Preview custom={custom} actions={actions} /> : (
            <>
              <SeasonBand>
                <div className="tempo-peek-head">
                  <div className="tempo-peek-titles">
                    <div className="speak-line">
                      <NameInput ref={nameRef} value={custom.name} label="Customization name" placeholder="Name this customization" onChange={(name) => set({ name })} />
                      <PartSwitches slot="name" custom={custom} text={customName(custom)} onChange={(parts) => set({ parts })} />
                    </div>
                  </div>
                  {actions}
                </div>
                <SortableList className="tabs" across role="tablist" aria-label="Tabs, drag to reorder" items={custom.tabs} onSort={(tabs) => set({ tabs })}>
                  {(t, grip) => (
                    <button
                      type="button"
                      role="tab"
                      aria-selected={tab === t.id}
                      aria-label={`${TAB_LABEL[t.id]}${t.on ? '' : ', hidden'}`}
                      title="Drag to reorder"
                      className={`sort-grip ${tab === t.id ? 'on' : ''} ${t.on ? '' : 'is-off'}`}
                      onClick={() => setTab(t.id)}
                      {...grip}
                    >
                      {!t.on && <EyeOff size={14} aria-hidden />}{TAB_LABEL[t.id]}
                    </button>
                  )}
                </SortableList>
              </SeasonBand>
              <div className="tempo-peek-body">
                {tab === 'content' ? (
                  <div className="stack">
                    <section>
                      <h2>Tags</h2>
                      <TagPicker
                        tags={custom.tags}
                        onAdd={(tag) => set({ tags: [...custom.tags, tag] })}
                        onRemove={(tag) => set({ tags: custom.tags.filter((x) => x !== tag) })}
                      />
                      <p className="sm muted custom-note">Used by tempos that have all of these tags; other tags do not matter. If several fit, the one with more tags wins.</p>
                      {twin && <p className="sm custom-note custom-warn" role="status">“{customName(twin)}” has the same tags. Only the older of the two is used.</p>}
                    </section>
                    <SortableList className="field-list" items={custom.fields} onSort={(fields) => set({ fields })}>
                      {(field, grip, i) => (
                        <FieldBlock
                          field={field}
                          grip={grip}
                          place={`${i + 1} of ${custom.fields.length}`}
                          fresh={field.id === added}
                          onChange={(next) => set({ fields: custom.fields.map((f) => (f.id === field.id ? next : f)) })}
                          onRemove={() => set({ fields: custom.fields.filter((f) => f.id !== field.id) })}
                        />
                      )}
                    </SortableList>
                    <section>
                      <h2>Add</h2>
                      <div className="row add-row">
                        {FIELD_TYPES.map(([type, label]) => (
                          <button key={type} type="button" className="add-here" onClick={() => addField(newField(type))}><Plus size={15} aria-hidden /> {label}</button>
                        ))}
                        {missing.map((f) => (
                          <button key={f.id} type="button" className="add-here" onClick={() => set({ fields: [...custom.fields, f] })}><Plus size={15} aria-hidden /> {f.name}</button>
                        ))}
                      </div>
                      {missing.length > 0 && <p className="sm muted custom-note">Tempos that already have {missing.map((f) => f.name.toLowerCase()).join(' or ')} still show it.</p>}
                    </section>
                  </div>
                ) : (
                  <div className="stack">
                    <label className="tab-show">
                      <span>Show the {TAB_LABEL[tab]} tab</span>
                      <button type="button" className={`toggle ${shown.on ? 'on' : ''}`} role="switch" aria-checked={shown.on} aria-label={`Show ${TAB_LABEL[tab]}`} onClick={() => set({ tabs: custom.tabs.map((x) => (x.id === tab ? { ...x, on: !x.on } : x)) })} />
                    </label>
                    <div className={shown.on ? '' : 'is-off'}>
                      {tab === 'examples' ? (
                        <div className="ex">
                          <span className="ex-n" aria-hidden>1</span>
                          <p className="ex-text is-static">{EXAMPLE}</p>
                          <PartSwitches slot="example" custom={custom} text={EXAMPLE} onChange={(parts) => set({ parts })} />
                        </div>
                      ) : <TabNote tab={tab} />}
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
          <div className="create-tempo-foot">
            {saved && <button type="button" className="ghost custom-delete" disabled={busy} onClick={remove}><Trash2 size={15} aria-hidden /> Delete</button>}
            <span className={`sm custom-status ${problem ? 'custom-warn' : 'muted'}`} role="status">{problem || (!custom.tags.length ? 'Add a tag first.' : dirty && saved ? 'Changes not saved yet.' : '')}</span>
            <button type="button" className="ghost" disabled={busy} onClick={cancel}>Cancel</button>
            <button type="button" className="primary" disabled={busy || !custom.tags.length || (saved && !dirty)} onClick={() => store(() => saveCustom(custom))}>{busy ? 'Saving…' : saved ? 'Update' : 'Create'}</button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}
