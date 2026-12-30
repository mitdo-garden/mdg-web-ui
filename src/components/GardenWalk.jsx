import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ArrowLeft, ArrowRight, Pencil, X } from 'lucide-react'
import { useStore } from '../store.jsx'
import { useDarkMode } from '../theme.js'
import { hash } from '../beds.js'
import { ensureTempoDetail } from '../garden.js'
import { exampleId, exampleText } from '../tempoApi.js'
import GardenScene from './GardenScene.jsx'
import MediaGallery from './MediaGallery.jsx'
import Plant from './Plant.jsx'
import { FieldsView, filledFields } from './TempoFields.jsx'
import PartSlot from '../parts.jsx'
import { CustomsFailed } from './CustomUsed.jsx'
import { tabShown, useCustomFor, useFieldValues, useKnownFields } from '../customs.js'

/** Full-screen stroll for showing what you know: one plant and its notes at a time. */
export default function GardenWalk({ stops, onClose, onOpen }) {
  const { state, dispatch } = useStore()
  const { dark } = useDarkMode()
  const [at, setAt] = useState(0)
  const [failed, setFailed] = useState(null)
  const [attempt, setAttempt] = useState(0)
  const rootRef = useRef(null)
  const notesRef = useRef(null)
  const trailRef = useRef(null)
  const stop = stops[at]
  const t = state.tempos.find((x) => x.id === stop.id)
  const last = stops.length - 1
  const custom = useCustomFor(t?.tags, t?.customId)
  const filled = filledFields(custom, t?.content, useFieldValues(stop.id), useKnownFields())

  useEffect(() => {
    let active = true
    setFailed(null)
    if (t && !t.detailLoaded) {
      ensureTempoDetail(dispatch, t.id, t).catch(() => { if (active) setFailed(t.id) })
    }
    notesRef.current?.scrollTo(0, 0)
    trailRef.current?.children[at]?.scrollIntoView({ block: 'nearest', inline: 'center' })
    return () => { active = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stop.id, attempt])

  useEffect(() => {
    const before = document.activeElement
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    rootRef.current?.focus()
    return () => {
      document.body.style.overflow = overflow
      before?.focus?.()
    }
  }, [])

  useEffect(() => {
    const onKey = (e) => {
      if (document.querySelector('.lightbox')) return
      if (e.target.type === 'range' && e.key.startsWith('Arrow')) return
      if (e.key === 'Escape') onClose()
      else if (e.key === 'ArrowRight') setAt((n) => Math.min(last, n + 1))
      else if (e.key === 'ArrowLeft') setAt((n) => Math.max(0, n - 1))
      else if (e.key === 'Tab') {
        const items = [...rootRef.current.querySelectorAll('button:not(:disabled), a[href], audio, video')]
        const edge = e.shiftKey ? items[0] : items[items.length - 1]
        if (document.activeElement === edge || (e.shiftKey && document.activeElement === rootRef.current)) {
          e.preventDefault()
          items[e.shiftKey ? items.length - 1 : 0]?.focus()
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [last, onClose])

  const examples = (tabShown(custom, 'examples') && t?.examples) || []
  const loading = t && !t.detailLoaded && failed !== t.id
  const bare = t && !loading && failed !== t.id && !filled.length && !examples.length && !t.media?.length

  return createPortal(
    <div className="walk" role="dialog" aria-modal="true" aria-label="Garden walk" tabIndex={-1} ref={rootRef}>
      <div className="walk-view">
        <GardenScene />
        <div className="walk-ground" />
        {t && <Plant key={t.id} className="walk-plant" kind={stop.kind} stage={t.confidence} seed={hash(t.id)} />}
        <span className="walk-bed">{stop.bed}</span>
      </div>

      <article className="walk-notes" ref={notesRef} aria-live="polite" data-color-mode={dark ? 'dark' : 'light'}>
        <div className="speak-line">
          <h1>{t?.name || 'This tempo was removed'}</h1>
          {t && <PartSlot key={t.id} slot="name" custom={custom} text={t.name} />}
        </div>
        {t?.tags?.length > 0 && <div className="tag-row">{t.tags.map((tag) => <span key={tag}>{tag}</span>)}</div>}
        <CustomsFailed />
        {loading && <p className="muted">Loading notes…</p>}
        {t && failed === t.id && (
          <p className="muted">The notes did not load. <button type="button" onClick={() => setAttempt((n) => n + 1)}>Try again</button></p>
        )}
        {bare && <p className="muted">No notes on this one yet.</p>}
        {t && <FieldsView filled={filled} className="walk-md" />}
        {examples.length > 0 && (
          <section>
            <h2>In practice</h2>
            <ul className="walk-examples">
              {examples.map((ex, i) => (
                <li key={exampleId(ex) || i}>
                  {exampleText(ex)}
                  <PartSlot slot="example" custom={custom} text={exampleText(ex)} index={i} />
                </li>
              ))}
            </ul>
          </section>
        )}
        {t && <MediaGallery items={t.media || []} tempoId={t.id} />}
      </article>

      <nav className="walk-bar" aria-label="Walk">
        <button type="button" onClick={() => setAt(at - 1)} disabled={at === 0} aria-label="Previous plant"><ArrowLeft size={18} aria-hidden /></button>
        <div className="walk-trail" ref={trailRef}>
          {stops.map((s, i) => {
            const x = state.tempos.find((y) => y.id === s.id)
            return (
              <button key={s.id} type="button" className={i === at ? 'on' : ''} aria-current={i === at ? 'step' : undefined} aria-label={x?.name || 'Removed'} title={x?.name} onClick={() => setAt(i)}>
                <Plant kind={s.kind} stage={x?.confidence || 1} seed={hash(s.id)} />
              </button>
            )
          })}
        </div>
        <span className="walk-count">{at + 1} of {stops.length}</span>
        <button type="button" onClick={() => setAt(at + 1)} disabled={at === last} aria-label="Next plant"><ArrowRight size={18} aria-hidden /></button>
        {t && <button type="button" onClick={() => onOpen(t.id)} aria-label="Edit this tempo" title="Edit this tempo"><Pencil size={16} aria-hidden /></button>}
        <button type="button" onClick={onClose} aria-label="Leave the walk" title="Leave the walk"><X size={18} aria-hidden /></button>
      </nav>
    </div>,
    document.body,
  )
}
