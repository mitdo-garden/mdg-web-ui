import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { CopyPlus, Loader2, Sparkles, Trash2, X } from 'lucide-react'
import GrowthPicker from '../components/GrowthPicker.jsx'
import NameInput from '../components/NameInput.jsx'
import TagPicker from '../components/TagPicker.jsx'
import { FieldEditor } from '../components/TempoFields.jsx'
import PartSlot from '../parts.jsx'
import { fieldName, saveFieldText, sendFieldValues, shownFields, shownTabs, useCustomFor, useCustoms, useCustomsFailed, useFieldValues, useSaveProblem } from '../customs.js'
import { ATTACHMENTS, CONTENT, bringsChoice, choiceFor, fieldKey, fittingCustoms, textOf } from '../fields.js'
import ChooseCustom from '../components/ChooseCustom.jsx'
import CustomUsed from '../components/CustomUsed.jsx'
import { Garland, SeasonBand } from '../components/SeasonFrame.jsx'
import { flowerOf, groupBeds, hash, waterLabel } from '../beds.js'
import { useStore } from '../store.jsx'
import { CHANNELS, MODES, generateExample, clampEntityName, scaleForName } from '../lib.js'
import { selectTempo } from '../selectors.js'
import MediaGallery from '../components/MediaGallery.jsx'
import Burst from '../components/Burst.jsx'
import DueBadge from '../components/DueBadge.jsx'
import CreateTempoDialog from '../components/CreateTempoDialog.jsx'
import { useConfirm } from '../components/ConfirmDialog.jsx'
import { useDarkMode } from '../theme.js'
import {
  applyScheduleToStore,
  deleteExample,
  deleteMedia,
  exampleId,
  exampleText,
  generateExampleApi,
  patchExample,
  patchReminder,
  postExample,
  postMedia,
  postReview,
  tempoApiEnabled,
  uploadMedia,
  tryTempo,
} from '../tempoApi.js'
import { apiUpdateTempo, deleteAndDispatch, ensureTempoDetail, saveTags } from '../garden.js'
import { ExampleList } from '../components/InlineExample.jsx'

function ContentLoading() {
  return (
    <div className="detail-loading" role="status" aria-label="Loading content">
      <Loader2 className="spin" size={22} aria-hidden />
    </div>
  )
}

function NameField({ name, onSave }) {
  const [draft, setDraft] = useState(name ?? '')
  const draftRef = useRef(name ?? '')
  const savedRef = useRef(name ?? '')
  const dirtyRef = useRef(false)
  const onSaveRef = useRef(onSave)
  onSaveRef.current = onSave

  useEffect(() => {
    if (dirtyRef.current) return
    const next = name ?? ''
    if (next === draftRef.current) return
    draftRef.current = next
    savedRef.current = next
    setDraft(next)
  }, [name])

  const flush = () => {
    const next = clampEntityName(draftRef.current ?? '')
    draftRef.current = next
    if (next === savedRef.current) return
    savedRef.current = next
    dirtyRef.current = false
    onSaveRef.current(next)
  }

  useEffect(() => () => flush(), [])

  return (
    <NameInput
      value={draft}
      placeholder="Name this tempo"
      onChange={(next) => {
        dirtyRef.current = true
        draftRef.current = next
        setDraft(next)
      }}
      onBlur={flush}
    />
  )
}

export default function TempoPage({ id, tab: wantedTab, onTab, onBack }) {
  const { state, dispatch } = useStore()
  const { dark } = useDarkMode()
  const t = selectTempo(state, id)
  const [busy, setBusy] = useState(false)
  const [loading, setLoading] = useState(() => Boolean(tempoApiEnabled() && id && !t?.detailLoaded))
  const [exampleDraft, setExampleDraft] = useState('')
  const [burst, setBurst] = useState(0)
  const [saved, setSaved] = useState(false)
  const [copyOpen, setCopyOpen] = useState(false)
  const copyRef = useRef(false)
  copyRef.current = copyOpen
  const confirm = useConfirm()
  const closeRef = useRef(null)
  const customs = useCustoms()
  const customsFailed = useCustomsFailed()
  const custom = useCustomFor(t?.tags, t?.customId)
  const [tagProblem, setTagProblem] = useState('')
  const fieldValues = useFieldValues(id)
  const saveProblem = useSaveProblem(id)
  const [attempt, setAttempt] = useState(0)
  const tabList = shownTabs(custom)
  // A link to a tab this customization hides opens the first one.
  const tab = tabList.some(([tabId]) => tabId === wantedTab) ? wantedTab : tabList[0][0]

  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()
    const onKey = (e) => {
      // The copy dialog on top handles its own Escape.
      if (e.key !== 'Escape' || copyRef.current) return
      e.preventDefault()
      onBack()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
  }, [onBack])

  useEffect(() => { setExampleDraft(''); setCopyOpen(false); setTagProblem(''); setAsking(''); setAnswered(false) }, [id])

  useEffect(() => {
    let active = true
    if (!tempoApiEnabled() || !id) {
      setLoading(false)
      return undefined
    }
    if (t?.detailLoaded) {
      setLoading(false)
      return undefined
    }
    setLoading(true)
    ensureTempoDetail(dispatch, id, t || {})
      .catch((err) => console.error('load tempo failed', err))
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, t?.detailLoaded, attempt])

  // Several fit and none of them is saved: ask, once. `asking` is '', 'first' or 'change'.
  const [asking, setAsking] = useState('')
  const [answered, setAnswered] = useState(false)
  const ready = Boolean(t?.detailLoaded && !loading && !customsFailed)
  const fitting = ready ? fittingCustoms(customs, t.tags) : []
  const undecided = !answered && !fitting.some((c) => c.id === t?.customId)
  const choosing = fitting.length > 1 && (asking || (undecided && 'first'))

  // If only one fits it is saved without asking, so that the tempo counts as using it.
  // Tried once each time it opens. If that fails, the popup looks the same, and the next visit tries again.
  const associated = useRef('')
  const unsavedChoice = fitting.length === 1 && custom.id !== t.customId ? `${t.id} ${custom.id}` : ''
  useEffect(() => {
    if (!unsavedChoice || associated.current === unsavedChoice) return
    associated.current = unsavedChoice
    saveTags(dispatch, t, { tags: t.tags || [], customId: custom.id })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unsavedChoice])

  const bed = t && groupBeds(state.tempos).find((b) => b.tempos.some((x) => x.id === t.id))
  const shell = (title, body, actions = null, nav = null) => createPortal(
    <div
      className="tempo-peek-backdrop"
      role="presentation"
      onPointerDown={(e) => { if (e.target === e.currentTarget) onBack() }}
    >
      <div
        className="tempo-peek season-popup tempo-detail"
        role="dialog"
        aria-modal="true"
        aria-labelledby="tempo-detail-title"
        onPointerDown={(e) => e.stopPropagation()}
        onSubmit={(e) => e.preventDefault()}
      >
        <Garland />
        <div className="tempo-peek-main">
        <SeasonBand>
        <div className="tempo-peek-head">
          <div className="tempo-peek-titles">
            <h2 id="tempo-detail-title" className={t ? 'sr-only' : ''}>{title}</h2>
            {t && (
              <div className="speak-line">
                <NameField key={t.id} name={t.name ?? ''} onSave={saveName} />
                <PartSlot key={`parts-${t.id}`} slot="name" custom={custom} text={t.name} />
              </div>
            )}
            {t && <p className="popup-meta"><b>{bed.name}</b> {waterLabel(t)}</p>}
          </div>
          <div className="tempo-peek-actions">
            {actions}
            <button ref={closeRef} type="button" className="ghost" aria-label="Close" onClick={onBack}>
              <X size={16} aria-hidden />
            </button>
          </div>
        </div>
        {nav}
        </SeasonBand>
        <div className="tempo-peek-body" data-color-mode={dark ? 'dark' : 'light'}>
          {body}
        </div>
        </div>
      </div>
    </div>,
    document.body,
  )

  const tabs = (
    <div className="tabs" role="tablist" aria-label="Tempo">
      {tabList.map(([tabId, label]) => (
        <button
          key={tabId}
          type="button"
          role="tab"
          aria-selected={tab === tabId}
          className={tab === tabId ? 'on' : ''}
          onClick={() => onTab(tabId)}
        >
          {label}
        </button>
      ))}
    </div>
  )

  if (!t) {
    if (loading) {
      return shell(
        'Tempo',
        <section className="card tempo-content">
          <h2>Content</h2>
          <ContentLoading />
        </section>,
        null,
        tabs,
      )
    }
    return shell('Tempo', <p className="muted">This tempo is gone.</p>)
  }


  const saveName = (name) => {
    dispatch({ type: 'updateTempo', id: t.id, patch: { name, scale: scaleForName(name) } })
    if (!tempoApiEnabled()) return
    apiUpdateTempo(t.id, { name, scale: scaleForName(name) }).catch((err) => console.error('update tempo failed', err))
  }

  const saveContent = (content) => {
    dispatch({ type: 'updateTempo', id: t.id, patch: { content } })
    if (!tempoApiEnabled()) return
    apiUpdateTempo(t.id, { content }).catch((err) => console.error('update tempo failed', err))
  }

  const rem = async (patch) => {
    dispatch({ type: 'remind', id: t.id, patch })
    if (tempoApiEnabled()) {
      await tryTempo(() => patchReminder(t.id, patch))
    }
  }

  const gen = async () => {
    setBusy(true)
    let created = null
    if (tempoApiEnabled()) {
      created = await tryTempo(() => generateExampleApi(t.id))
    }
    if (created) {
      dispatch({ type: 'addExample', id: t.id, example: created })
    } else {
      const text = await generateExample(t, t.examples.length)
      dispatch({ type: 'addExample', id: t.id, text })
    }
    setBusy(false)
  }

  const addCustom = async (e) => {
    e.preventDefault()
    if (!exampleDraft.trim()) return
    const text = exampleDraft.trim()
    setExampleDraft('')
    let created = null
    if (tempoApiEnabled()) {
      created = await tryTempo(() => postExample(t.id, text))
    }
    dispatch({ type: 'addExample', id: t.id, text, example: created || undefined, exampleId: created?.id })
  }

  const saveEx = async ({ example, index, text, exampleId: eid }) => {
    if (tempoApiEnabled() && eid) {
      const updated = await tryTempo(() => patchExample(t.id, eid, text))
      if (!updated) throw new Error('Could not save example')
    }
    dispatch({ type: 'updateExample', id: t.id, index, exampleId: eid || undefined, text })
  }

  const removeEx = async (ex, index) => {
    const text = exampleText(ex)
    const ok = await confirm({
      title: 'Delete this example?',
      message: text ? `“${text.slice(0, 80)}${text.length > 80 ? '…' : ''}”` : 'This can’t be undone.',
    })
    if (!ok) return
    const eid = exampleId(ex)
    if (tempoApiEnabled() && eid) {
      await tryTempo(() => deleteExample(t.id, eid))
    }
    dispatch({ type: 'removeExample', id: t.id, index, exampleId: eid || undefined })
  }

  const tags = t.tags || []

  const changeTags = async (nextTags, customId) => {
    setTagProblem('')
    setTagProblem(await saveTags(dispatch, t, { tags: nextTags, customId }))
  }
  // Without the customizations there is nothing to choose from: the tempo keeps its choice.
  const withChoice = (nextTags) => {
    if (!customsFailed && bringsChoice(customs, t, nextTags)) setAsking('first')
    changeTags(nextTags, customsFailed ? t.customId : choiceFor(customs, t, nextTags))
  }
  const choose = (customId) => {
    setAsking('')
    setAnswered(true)
    if (customId !== t.customId) changeTags(tags, customId)
  }
  const addTag = (tag) => withChoice([...tags, tag])
  const removeTag = (tag) => withChoice(tags.filter((x) => x !== tag))

  const rate = async (n) => {
    let schedule = null
    if (tempoApiEnabled()) {
      const res = await tryTempo(() => postReview(t.id, n))
      if (res) schedule = applyScheduleToStore(res)
    }
    dispatch({
      type: 'rate',
      id: t.id,
      rating: n,
      schedule: schedule
        ? { confidence: schedule.confidence, ease: schedule.ease, interval: schedule.interval, due: schedule.due }
        : undefined,
    })
    if (n >= 4) setBurst((b) => b + 1)
  }

  const onAddMedia = async (item) => {
    let media = null
    const localFileUrl = (!tempoApiEnabled() && item.file instanceof File) ? URL.createObjectURL(item.file) : ''
    if (tempoApiEnabled() && item.file instanceof File) {
      media = await tryTempo(() => uploadMedia(t.id, item))
    } else if (tempoApiEnabled() && item.url && !String(item.url).startsWith('data:')) {
      media = await tryTempo(() => postMedia(t.id, item))
    }
    // The upload failed: say so instead of showing an attachment that is not there.
    if (tempoApiEnabled() && item.file && !media) return false
    dispatch({
      type: 'addMedia',
      id: t.id,
      kind: item.kind,
      url: media?.url || item.url || localFileUrl,
      title: media?.title || item.title || '',
      mediaId: media?.id,
      source: media?.source,
      fileName: media?.fileName,
      mimeType: media?.mimeType,
      sizeBytes: media?.sizeBytes,
    })
  }

  const onRemoveMedia = async (mediaId) => {
    const item = (t.media || []).find((m) => m.id === mediaId)
    const ok = await confirm({
      title: 'Remove this attachment?',
      message: item?.title ? `“${item.title}”` : 'This can’t be undone.',
      confirmLabel: 'Remove',
    })
    if (!ok) return
    if (tempoApiEnabled()) await tryTempo(() => deleteMedia(t.id, mediaId))
    dispatch({ type: 'removeMedia', id: t.id, mediaId })
  }

  const onDelete = async () => {
    const ok = await confirm({
      title: `Delete “${t.name}”?`,
      message: 'It will be removed from your garden. This can’t be undone.',
    })
    if (!ok) return
    try {
      if (tempoApiEnabled()) {
        await deleteAndDispatch(dispatch, t.id)
      } else {
        dispatch({ type: 'delete', id: t.id })
      }
      onBack()
    } catch (err) {
      alert(err.message || 'Could not delete.')
    }
  }

  const flashSaved = async () => {
    if (tempoApiEnabled()) await tryTempo(() => patchReminder(t.id, t.reminder))
    setSaved(true)
    setTimeout(() => setSaved(false), 1500)
  }

  const pts = (t.history || []).slice(-10)
  const spark = pts.map((h, i) => `${(i / Math.max(1, pts.length - 1)) * 200},${50 - (h.r - 1) * 11}`).join(' ')

  return shell(
    t.name || 'Tempo',
    <>
      {tab === 'reminder' ? (
        <section className="card">
          <h2>Reminders</h2>
          <div className="xs muted">Channels</div>
          <div className="row" style={{ gap: 6, margin: '4px 0 10px' }}>
            {Object.entries(CHANNELS).map(([k, label]) => (
              <button key={k} type="button" className={`chip ${t.reminder.channels[k] ? 'on' : ''}`} aria-pressed={t.reminder.channels[k]}
                onClick={() => rem({ channels: { ...t.reminder.channels, [k]: !t.reminder.channels[k] } })}>{label}</button>
            ))}
          </div>
          <div className="row">
            <select value={t.reminder.mode} onChange={(e) => rem({ mode: e.target.value })} aria-label="Frequency">
              {Object.entries(MODES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <input type="time" value={t.reminder.time} onChange={(e) => rem({ time: e.target.value })} aria-label="Reminder time" />
          </div>
          <label className="row sm" style={{ marginTop: 10 }}>
            <input type="checkbox" checked={t.reminder.fun} onChange={(e) => rem({ fun: e.target.checked })} /> Funny tone
          </label>
          <div className="row" style={{ marginTop: 10 }}>
            <button type="button" onClick={flashSaved}>Save reminders</button>
            {saved && <span className="sm" style={{ color: 'var(--grn)' }}>Saved</span>}
          </div>
        </section>
      ) : tab === 'examples' ? (
        <section className="card">
          <div className="row" style={{ marginBottom: 6 }}>
            <h2 style={{ margin: 0 }}>Examples ({(t.examples || []).length})</h2>
            <div className="sp" />
            <button type="button" onClick={gen} disabled={busy}><Sparkles size={15} aria-hidden /> {busy ? 'Thinking of an example...' : 'Generate example'}</button>
          </div>
          <ExampleList
            examples={t.examples || []}
            custom={custom}
            onSave={saveEx}
            onDelete={removeEx}
            addValue={exampleDraft}
            onAddChange={setExampleDraft}
            onAdd={addCustom}
            addPlaceholder="Write your own example"
          />
        </section>
      ) : tab === 'review' ? (
        <section className="card" style={{ position: 'relative' }}>
          <h2>How confident are you?</h2>
          <GrowthPicker kind={flowerOf(bed, t)} seed={hash(t.id)} value={t.confidence} onPick={rate} />
          <Burst k={burst} />
          <div className="row" style={{ marginTop: 10, gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <span className="sm muted">Reviewed {(t.history || []).length} times</span>
            <DueBadge tempo={t} />
          </div>
          {pts.length > 1 && (
            <svg viewBox="0 0 200 56" width="100%" height="56" style={{ marginTop: 8 }} role="img" aria-label="Confidence trend">
              <polyline points={spark} fill="none" stroke="var(--accent)" strokeWidth="2" />
            </svg>
          )}
        </section>
      ) : (
        <div className="stack">
      <section className="card">
        <h2>Tags</h2>
        <TagPicker tags={tags} onAdd={addTag} onRemove={removeTag} />
        {tagProblem && <p className="sm custom-note custom-warn" role="alert">Your last change here was not saved. {tagProblem}</p>}
        <CustomUsed tags={tags} custom={custom} values={fieldValues} onChange={() => setAsking('change')} />
        {saveProblem && (
          <p className="sm custom-note custom-warn" role="alert">
            Your last changes are only in this browser. {saveProblem} <button type="button" onClick={() => sendFieldValues(t.id)}>Try again</button>
          </p>
        )}
      </section>

      {(loading ? custom.fields : shownFields(custom, t)).map((field) => {
        const key = `${t.id}-${field.type}-${fieldKey(field)}`
        if (field.type === ATTACHMENTS) {
          return (
            <section key={key} className="card tempo-media-card">
              <h2>{fieldName(field)}{t.media?.length > 0 && ` (${t.media.length})`}</h2>
              <MediaGallery mode="edit" tempoId={t.id} items={t.media} onAdd={onAddMedia} onRemove={onRemoveMedia} />
            </section>
          )
        }
        const built = field.type === CONTENT
        return (
          <section key={key} className="card tempo-content" aria-busy={loading || undefined}>
            <h2>{fieldName(field)}</h2>
            {/* Never an empty editor for text that did not load: saving it would replace that text. */}
            {loading ? <ContentLoading /> : tempoApiEnabled() && !t.detailLoaded ? (
              <p className="muted">This did not load. <button type="button" onClick={() => setAttempt((n) => n + 1)}>Try again</button></p>
            ) : (
              <FieldEditor
                field={field}
                value={(built ? t.content : textOf(field, fieldValues)) ?? ''}
                onSave={built ? saveContent : (value) => saveFieldText(t.id, field, value)}
              />
            )}
          </section>
        )
      })}
        </div>
      )}
      {choosing && (
        <ChooseCustom
          customs={fitting}
          current={custom.id}
          name={t.name}
          content={t.content}
          values={fieldValues}
          onChoose={choose}
          onCancel={choosing === 'change' ? () => setAsking('') : undefined}
        />
      )}
      {copyOpen && (
        <CreateTempoDialog
          onClose={() => setCopyOpen(false)}
          initialDraft={{
            name: t.name,
            content: t.content,
            fields: fieldValues,
            tags: t.tags,
            customId: custom.id,
            examples: t.examples,
            media: t.media,
            confidence: t.confidence,
            due: t.due,
            reminder: t.reminder,
          }}
        />
      )}
    </>,
    <>
      <button type="button" className="ghost" onClick={() => setCopyOpen(true)} aria-label="Copy as new tempo"><CopyPlus size={15} aria-hidden /></button>
      <button type="button" className="ghost" style={{ color: 'var(--red)' }} onClick={onDelete} aria-label="Delete tempo"><Trash2 size={15} aria-hidden /></button>
    </>,
    tabs,
  )
}
