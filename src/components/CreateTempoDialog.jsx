import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { useStore } from '../store.jsx'
import {
  CHANNELS,
  MODES,
  clampEntityName,
  defaultReminder,
  isDue,
  scaleForName,
  validEntityName,
} from '../lib.js'
import { useDarkMode } from '../theme.js'
import { useConfirm } from './ConfirmDialog.jsx'
import DueBadge from './DueBadge.jsx'
import GrowthPicker from './GrowthPicker.jsx'
import NameInput from './NameInput.jsx'
import { Garland, SeasonBand } from './SeasonFrame.jsx'
import TagPicker from './TagPicker.jsx'
import { FieldInput } from './TempoFields.jsx'
import PartSlot, { hasParts } from '../parts.jsx'
import { fieldName, setFieldValues, shownFields, shownTabs, useCustomFor, useCustoms, useCustomsFailed } from '../customs.js'
import { ATTACHMENTS, CONTENT, bringsChoice, choiceFor, fieldKey, fittingCustoms, isBuiltIn, textOf } from '../fields.js'
import ChooseCustom from './ChooseCustom.jsx'
import CustomUsed from './CustomUsed.jsx'
import { ExampleList } from './InlineExample.jsx'
import MediaGallery from './MediaGallery.jsx'
import { flowerOf, groupBeds, hash, waterLabel } from '../beds.js'
import { createAndDispatch } from '../garden.js'
import { exampleText, patchReminder, postExample, postMedia, putTags, tempoApiEnabled, uploadMedia } from '../tempoApi.js'
import { normalizeTag } from '../tagSuggest.js'

const CONTENT_KEY = fieldKey({ type: CONTENT })
const DRAFT_ID = 'draft'
const DRAFT_SEED = hash(DRAFT_ID)

function localDueValue(ms = Date.now()) {
  const d = new Date(ms)
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export default function CreateTempoDialog({ onClose, initialDraft = null }) {
  const { state, dispatch } = useStore()
  const { dark } = useDarkMode()
  const confirm = useConfirm()
  const closeRef = useRef(null)
  const nameRef = useRef(null)
  const initial = initialDraft && typeof initialDraft === 'object' ? initialDraft : {}
  const initialName = clampEntityName(String(initial.name || ''))
  const initialTags = Array.isArray(initial.tags)
    ? initial.tags.map((tag) => normalizeTag(tag)).filter(Boolean)
    : []
  const initialExamples = Array.isArray(initial.examples)
    ? initial.examples.map((example) => exampleText(example).trim()).filter(Boolean)
    : []
  const initialMedia = Array.isArray(initial.media)
    ? initial.media.map((item, index) => ({
      ...item,
      id: item?.id || `m${Date.now()}-${index}`,
      title: item?.title || '',
    }))
    : []
  const initialConfidence = Math.min(5, Math.max(1, Number(initial.confidence) || 1))
  const initialDue = Number.isFinite(Number(initial.due)) ? Number(initial.due) : Date.now()
  const initialReminder = {
    ...defaultReminder(),
    ...(initial.reminder || {}),
    channels: {
      ...defaultReminder().channels,
      ...(initial.reminder?.channels || {}),
    },
  }
  const [busy, setBusy] = useState(false)
  const [name, setName] = useState(initialName)
  // Field key → text. A field that was not touched is not in it, and shows its starting value.
  const [texts, setTexts] = useState(() => ({
    ...Object.fromEntries(Object.entries(initial.fields || {}).filter(([, text]) => text)),
    ...(initial.content ? { [CONTENT_KEY]: String(initial.content) } : {}),
  }))
  const [tags, setTags] = useState(initialTags)
  const [customId, setCustomId] = useState(initial.customId || '')
  const customs = useCustoms()
  const customsFailed = useCustomsFailed()
  const custom = useCustomFor(tags, customId)
  const valueOf = (field) => (texts[fieldKey(field)] === '' ? '' : textOf(field, texts) || field.value)
  const write = (field, text) => setTexts((all) => ({ ...all, [fieldKey(field)]: text }))
  const [asking, setAsking] = useState('') // '', 'first' or 'change'
  const changeTags = (next) => {
    if (bringsChoice(customs, { tags, customId }, next)) setAsking('first')
    setCustomId(choiceFor(customs, { tags, customId }, next))
    setTags(next)
  }
  const [examples, setExamples] = useState(initialExamples)
  const [exampleDraft, setExampleDraft] = useState('')
  const [media, setMedia] = useState(initialMedia)
  const fields = shownFields(custom, { content: texts[CONTENT_KEY], media })
  const [confidence, setConfidence] = useState(initialConfidence)
  const [dueLocal, setDueLocal] = useState(() => localDueValue(initialDue))
  const [reminder, setReminder] = useState(initialReminder)
  // Always starts on Content: the tags there choose the customization.
  const [tab, setTab] = useState('content')
  const [seenTabs, setSeenTabs] = useState(() => new Set(['content']))

  const showTab = (id) => {
    setTab(id)
    setSeenTabs((prev) => {
      if (prev.has(id)) return prev
      const next = new Set(prev)
      next.add(id)
      return next
    })
  }
  const tabList = shownTabs(custom)
  const unseen = tabList.find(([id]) => !seenTabs.has(id))
  const readyToCreate = !unseen

  const dirty = Boolean(
    name.trim() || Object.values(texts).some((text) => text.trim()) || tags.length || examples.length || media.length || exampleDraft.trim(),
  )

  const requestClose = async () => {
    if (busy) return
    if (dirty) {
      const ok = await confirm({
        title: 'Discard this tempo?',
        message: 'The name, content, and other details in this popup will be lost.',
        confirmLabel: 'Discard',
        danger: true,
      })
      if (!ok) return
    }
    onClose()
  }

  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    nameRef.current?.focus()
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        requestClose()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
    // Close handler reads the latest draft via requestClose on each keypress through state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dirty, busy])

  const addExample = (e) => {
    e.preventDefault()
    const text = exampleDraft.trim()
    if (!text) return
    setExamples((list) => [...list, text])
    setExampleDraft('')
  }

  const dueMs = Date.parse(dueLocal)
  const previewDue = Number.isFinite(dueMs) ? dueMs : Date.now()
  const previewTempo = { id: DRAFT_ID, due: previewDue, tags }
  // The bed it would join, worked out the same way as in the garden.
  const bed = useMemo(
    () => groupBeds([...(state.tempos || []), { id: DRAFT_ID, tags }]).find((b) => b.tempos.some((x) => x.id === DRAFT_ID)),
    [state.tempos, tags],
  )
  const kind = flowerOf(bed, previewTempo, false)

  const save = async () => {
    if (!validEntityName(name) || busy) return
    const trimmed = clampEntityName(name.trim())
    const contentField = fields.find((field) => field.type === CONTENT)
    const content = contentField ? valueOf(contentField) : ''
    // What was written in fields that are not shown now goes along too.
    const { [CONTENT_KEY]: _content, ...fieldValues } = texts
    for (const field of fields) {
      const text = valueOf(field)
      if (text && !isBuiltIn(field)) fieldValues[fieldKey(field)] = text
    }
    for (const key of Object.keys(fieldValues)) if (!fieldValues[key]) delete fieldValues[key]
    // Unknown while the customizations did not load.
    const chosen = customsFailed ? undefined : custom.id || ''
    const exampleTexts = examples.map((text) => text.trim()).filter(Boolean)
    const dueIso = new Date(previewDue).toISOString()
    setBusy(true)
    try {
      if (!tempoApiEnabled()) {
        const id = `t${Date.now()}`
        setFieldValues(id, fieldValues)
        dispatch({
          type: 'add',
          id,
          name: trimmed,
          content,
          confidence,
          due: previewDue,
          tags,
          customId: chosen,
          examples: exampleTexts,
          media,
          reminder,
          scale: scaleForName(trimmed),
        })
        onClose()
        return
      }
      const created = await createAndDispatch(dispatch, {
        name: trimmed,
        content,
        confidence,
        due: dueIso,
        scale: scaleForName(trimmed),
        fieldValues,
      })
      const id = created?.id
      if (!id) throw new Error('Could not create.')
      const jobs = []
      if (tags.length) {
        jobs.push(putTags(id, tags, chosen).then((res) => {
          dispatch({ type: 'updateTempo', id, patch: { tags: res?.tags || tags, customId: chosen || '' } })
        }))
      }
      for (const text of exampleTexts) {
        jobs.push(postExample(id, text).then((example) => {
          dispatch({ type: 'addExample', id, text, example: example || undefined, exampleId: example?.id })
        }))
      }
      for (const item of media) {
        if (item.file instanceof File) {
          jobs.push(uploadMedia(id, item).then((saved) => {
            dispatch({
              type: 'addMedia',
              id,
              kind: item.kind,
              url: saved?.url || '',
              title: saved?.title || item.title || '',
              mediaId: saved?.id || item.id,
              source: saved?.source,
              fileName: saved?.fileName,
              mimeType: saved?.mimeType,
              sizeBytes: saved?.sizeBytes,
            })
          }))
        } else if (item.url && !String(item.url).startsWith('data:')) {
          jobs.push(postMedia(id, item).then((saved) => {
            dispatch({
              type: 'addMedia',
              id,
              kind: item.kind,
              url: saved?.url || item.url,
              title: saved?.title || item.title || '',
              mediaId: saved?.id || item.id,
              source: saved?.source,
              fileName: saved?.fileName,
              mimeType: saved?.mimeType,
              sizeBytes: saved?.sizeBytes,
            })
          }))
        } else {
          dispatch({
            type: 'addMedia',
            id,
            kind: item.kind,
            url: item.url,
            title: item.title || '',
            mediaId: item.id,
          })
        }
      }
      jobs.push(patchReminder(id, reminder).then(() => {
        dispatch({ type: 'remind', id, patch: reminder })
      }))
      const settled = await Promise.allSettled(jobs)
      if (settled.some((result) => result.status === 'rejected')) {
        console.error('create details failed', settled)
        alert('The tempo was created, but some details could not be saved. Open it to finish.')
      }
      onClose()
    } catch (err) {
      console.error('create tempo failed', err)
      alert(err.message || 'Could not create.')
    } finally {
      setBusy(false)
    }
  }

  return createPortal(
    <div
      className="tempo-peek-backdrop"
      role="presentation"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) requestClose()
      }}
    >
      <div
        className="tempo-peek season-popup create-tempo"
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-tempo-title"
        onPointerDown={(e) => e.stopPropagation()}
      >
        <Garland />
        <div className="tempo-peek-main">
        <SeasonBand>
        <div className="tempo-peek-head">
          <div className="tempo-peek-titles">
            <h2 id="create-tempo-title" className="popup-title">Plant a tempo</h2>
            {/* The same row as in Tempo customize. Without a component beside it, the name keeps the full width. */}
            <div className={hasParts(custom, 'name') ? 'speak-line' : undefined}>
              <NameInput ref={nameRef} value={name} onChange={setName} placeholder="Name this tempo" />
              <PartSlot slot="name" custom={custom} text={name} />
            </div>
            <p className="popup-meta"><b>{bed.name}</b> {isDue(previewTempo) ? 'Due now' : waterLabel(previewTempo)}</p>
          </div>
          <div className="tempo-peek-actions">
            <button ref={closeRef} type="button" className="ghost" aria-label="Close" onClick={requestClose}>
              <X size={16} aria-hidden />
            </button>
          </div>
        </div>
        <div className="tabs" role="tablist" aria-label="Tempo">
          {tabList.map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              className={tab === id ? 'on' : ''}
              onClick={() => showTab(id)}
            >
              {label}
            </button>
          ))}
        </div>
        </SeasonBand>

        <div className="tempo-peek-body" data-color-mode={dark ? 'dark' : 'light'}>
            {tab === 'examples' ? (
              <section className="card">
                <h2>Examples ({examples.length})</h2>
                <ExampleList
                  examples={examples}
                  custom={custom}
                  onSave={({ index, text }) => setExamples((list) => list.map((item, i) => (i === index ? text : item)))}
                  onDelete={(_example, index) => setExamples((list) => list.filter((_, i) => i !== index))}
                  addValue={exampleDraft}
                  onAddChange={setExampleDraft}
                  onAdd={addExample}
                />
              </section>
            ) : tab === 'review' ? (
              <section className="card">
                <h2>How confident are you?</h2>
                <GrowthPicker kind={kind} seed={DRAFT_SEED} value={confidence} onPick={setConfidence} />
                <div className="row" style={{ marginTop: 12 }}>
                  <span className="sm muted">Due</span>
                  <input type="datetime-local" value={dueLocal} onChange={(e) => setDueLocal(e.target.value)} aria-label="Due" />
                  <DueBadge tempo={previewTempo} />
                </div>
              </section>
            ) : tab === 'reminder' ? (
              <section className="card">
                <h2>Reminders</h2>
                <div className="xs muted">Channels</div>
                <div className="row" style={{ gap: 6, margin: '4px 0 10px' }}>
                  {Object.entries(CHANNELS).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      className={`chip ${reminder.channels[key] ? 'on' : ''}`}
                      aria-pressed={reminder.channels[key]}
                      onClick={() => setReminder((current) => ({
                        ...current,
                        channels: { ...current.channels, [key]: !current.channels[key] },
                      }))}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <div className="row">
                  <select
                    value={reminder.mode}
                    onChange={(e) => setReminder((current) => ({ ...current, mode: e.target.value }))}
                    aria-label="Frequency"
                  >
                    {Object.entries(MODES).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                  </select>
                  <input
                    type="time"
                    value={reminder.time}
                    onChange={(e) => setReminder((current) => ({ ...current, time: e.target.value }))}
                    aria-label="Reminder time"
                  />
                </div>
                <label className="row sm" style={{ marginTop: 10 }}>
                  <input
                    type="checkbox"
                    checked={reminder.fun}
                    onChange={(e) => setReminder((current) => ({ ...current, fun: e.target.checked }))}
                  />
                  Funny tone
                </label>
              </section>
            ) : (
              <div className="stack">
                <section className="card">
                  <h2>Tags</h2>
                  <TagPicker
                    tags={tags}
                    onAdd={(tag) => changeTags([...tags, tag])}
                    onRemove={(tag) => changeTags(tags.filter((item) => item !== tag))}
                  />
                  <CustomUsed tags={tags} custom={custom} values={texts} onChange={() => setAsking('change')} />
                </section>

                {fields.map((field) => (field.type === ATTACHMENTS ? (
                  <section key={`${field.type}-${fieldKey(field)}`} className="card">
                    <h2>{fieldName(field)}{media.length > 0 && ` (${media.length})`}</h2>
                    <MediaGallery
                      mode="edit"
                      items={media}
                      onAdd={(item) => {
                        const next = { ...item, id: `m${Date.now()}` }
                        if (item.file instanceof File && !item.url) {
                          next.url = URL.createObjectURL(item.file)
                          next.fileName = item.file.name
                          next.sizeBytes = item.file.size
                          next.mimeType = item.file.type
                        }
                        setMedia((list) => [...list, next])
                      }}
                      onRemove={(mediaId) => setMedia((list) => list.filter((item) => item.id !== mediaId))}
                    />
                  </section>
                ) : (
                  <section key={`${field.type}-${fieldKey(field)}`} className="card tempo-content">
                    <h2>{fieldName(field)}</h2>
                    <FieldInput
                      field={field}
                      value={valueOf(field)}
                      height={field.type === CONTENT ? 240 : 200}
                      onChange={(next) => write(field, next ?? '')}
                    />
                  </section>
                )))}
              </div>
            )}
        </div>
        <div className="create-tempo-foot">
          {readyToCreate && !validEntityName(name) && <span className="sm muted">Give it a name first.</span>}
          <button type="button" className="ghost" onClick={requestClose} disabled={busy}>Cancel</button>
          <button
            type="button"
            className="primary"
            onClick={() => (readyToCreate ? save() : showTab(unseen[0]))}
            disabled={busy || (readyToCreate && !validEntityName(name))}
          >
            {busy ? 'Planting…' : readyToCreate ? 'Plant tempo' : 'Next'}
          </button>
        </div>
        </div>
      </div>
      {asking && (
        <ChooseCustom
          customs={fittingCustoms(customs, tags)}
          current={custom.id}
          name={name}
          content={texts[CONTENT_KEY]}
          values={texts}
          onChoose={(next) => { setCustomId(next); setAsking('') }}
          onCancel={asking === 'change' ? () => setAsking('') : undefined}
        />
      )}
    </div>,
    document.body,
  )
}
