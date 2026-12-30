import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams, useLocation } from 'react-router-dom'
import { ArrowUpRight, X } from 'lucide-react'
import { useStore } from '../store.jsx'
import { isDue, tone, LEVELS } from '../lib.js'
import { useDarkMode } from '../theme.js'
import { paths, readMapSearch } from '../paths.js'
import { flowerOf, groupBeds, hash, thirstOf, waterLabel } from '../beds.js'
import Burst from './Burst.jsx'
import GrowthPicker from './GrowthPicker.jsx'
import Plant from './Plant.jsx'
import { FieldsView, filledFields } from './TempoFields.jsx'
import PartSlot from '../parts.jsx'
import { CustomsFailed } from './CustomUsed.jsx'
import { attachmentsName, loadWithFields, tabShown, useCustomFor, useFieldValues, useKnownFields } from '../customs.js'
import { Garland, SeasonBand } from './SeasonFrame.jsx'
import { ExampleList } from './InlineExample.jsx'
import MediaGallery, { MediaHints } from './MediaGallery.jsx'
import {
  applyScheduleToStore,
  getReview,
  getReviewTempo,
  postExample,
  postReview,
  reviewQueueItemToStore,
  reviewTempoToStore,
  tempoApiEnabled,
  tryTempo,
} from '../tempoApi.js'

const NO_TAGS = []

function buildLocalSession(tempos, preferId, tags = []) {
  const selected = (Array.isArray(tags) ? tags : (tags ? [tags] : []))
    .map((tag) => String(tag).trim().toLowerCase())
    .filter(Boolean)
  const matching = selected.length
    ? tempos.filter((t) => {
      const names = new Set((t.tags || []).map((name) => String(name).trim().toLowerCase()))
      return selected.every((tag) => names.has(tag))
    })
    : tempos
  const due = matching.filter(isDue)
  const list = due.length ? due : [...matching].sort((a, b) => a.confidence - b.confidence).slice(0, 5)
  const queue = list.map((t) => t.id)
  const at = preferId ? queue.indexOf(preferId) : 0
  return {
    queue,
    i: at >= 0 ? at : 0,
    flip: false,
    results: [],
    source: 'local',
    items: Object.fromEntries(list.map((t) => [t.id, { id: t.id, name: t.name, tags: t.tags || [] }])),
  }
}

function buildApiSession(review, preferId) {
  const items = review?.items || []
  const queue = items.map((t) => t.id)
  const at = preferId ? queue.indexOf(preferId) : 0
  return {
    queue,
    i: at >= 0 ? at : 0,
    flip: false,
    results: [],
    source: review?.source || 'due',
    items: Object.fromEntries(items.map((t) => [t.id, t])),
  }
}

const TRAIL = 12
const GROWING = 700
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// Review queue: fills the review popup.
export default function ReviewPanel({ onOpen, onClose }) {
  const { state, dispatch } = useStore()
  const { dark } = useDarkMode()
  const navigate = useNavigate()
  const location = useLocation()
  const { id: routeId } = useParams()
  const routeIdRef = useRef(routeId)
  routeIdRef.current = routeId
  const selectedTags = useMemo(() => readMapSearch(location.search).tags, [location.search])
  const [s, setS] = useState(() => buildLocalSession(state.tempos, routeId, selectedTags))
  const temposRef = useRef(state.tempos)
  temposRef.current = state.tempos
  const [loading, setLoading] = useState(tempoApiEnabled())
  const [readyIds, setReadyIds] = useState(() => new Set())
  const readyRef = useRef(readyIds)
  readyRef.current = readyIds
  const inflightRef = useRef(new Set())
  const [detailLoading, setDetailLoading] = useState(false)
  const [burst, setBurst] = useState(0)
  const [example, setExample] = useState('')
  const [busy, setBusy] = useState(false)
  const bodyRef = useRef(null)
  const beds = useMemo(() => groupBeds(state.tempos), [state.tempos])

  const loadSession = useCallback(async () => {
    const preferId = routeIdRef.current
    setReadyIds(new Set())
    inflightRef.current = new Set()
    if (!tempoApiEnabled()) {
      setS(buildLocalSession(temposRef.current, preferId, selectedTags))
      setLoading(false)
      return
    }
    setLoading(true)
    const review = await tryTempo(() => getReview(selectedTags))
    if (review?.items) {
      for (const item of review.items) {
        const local = temposRef.current.find((t) => t.id === item.id)
        dispatch({ type: 'hydrateTempo', tempo: reviewQueueItemToStore(item, local) })
      }
      setS(buildApiSession(review, preferId))
    } else {
      setS(buildLocalSession(temposRef.current, preferId, selectedTags))
    }
    setLoading(false)
  }, [dispatch, selectedTags])

  useEffect(() => {
    loadSession()
  }, [loadSession])

  const done = !loading && s.i >= s.queue.length
  const currentId = !done ? s.queue[s.i] : null
  const queueItem = currentId ? s.items?.[currentId] : null
  const stored = currentId ? state.tempos.find((x) => x.id === currentId) : null
  const t = done
    ? null
    : (stored
      ? { ...reviewQueueItemToStore(queueItem || {}, stored), ...stored, name: stored.name || queueItem?.name }
      : (queueItem ? reviewQueueItemToStore(queueItem) : null))

  const tags = t?.tags || queueItem?.tags || NO_TAGS
  const custom = useCustomFor(tags, t?.customId)
  const known = useKnownFields()
  const fieldValues = useFieldValues(currentId)

  const detailReady = !tempoApiEnabled() || (currentId ? readyIds.has(currentId) : false)

  // Fetch the active (and next) review card on demand.
  useEffect(() => {
    if (loading || done || !tempoApiEnabled() || !currentId) return
    let stop = false

    const pull = async (id, { showSpinner } = {}) => {
      if (!id || readyRef.current.has(id) || inflightRef.current.has(id)) return
      inflightRef.current.add(id)
      if (showSpinner) setDetailLoading(true)
      try {
        const rt = await tryTempo(() => loadWithFields(id, getReviewTempo))
        if (stop) return
        if (rt) {
          const local = state.tempos.find((x) => x.id === id)
          dispatch({ type: 'hydrateTempo', tempo: reviewTempoToStore(rt, local) })
          setReadyIds((prev) => {
            if (prev.has(id)) return prev
            const next = new Set(prev)
            next.add(id)
            return next
          })
        }
      } finally {
        inflightRef.current.delete(id)
        if (showSpinner && !stop) setDetailLoading(false)
      }
    }

    pull(currentId, { showSpinner: !readyRef.current.has(currentId) })
    const nextId = s.queue[s.i + 1]
    if (nextId) pull(nextId, { showSpinner: false })

    return () => { stop = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, done, currentId, s.i, dispatch])

  // Keep the URL on /review/:id while reviewing (and /review when done).
  useEffect(() => {
    if (loading) return
    const next = done || !currentId ? paths.review : paths.reviewTempo(currentId)
    // The router's location, not window.location: production keeps the path and the filters after the #.
    if (location.pathname !== next) {
      navigate({ pathname: next, search: location.search }, { replace: true })
    }
  }, [loading, done, currentId, navigate, location.pathname, location.search])

  useEffect(() => { setExample('') }, [currentId])
  useEffect(() => { bodyRef.current?.scrollTo(0, 0) }, [currentId, s.flip])

  const rate = async (n) => {
    if (!t || busy || detailLoading) return
    setBusy(true)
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
    // Let the plant be seen growing before the next one comes.
    if (!still()) await new Promise((resolve) => { setTimeout(resolve, GROWING) })
    setS((p) => ({ ...p, i: p.i + 1, flip: false, results: [...p.results, { id: t.id, n }] }))
    setBusy(false)
  }

  const flip = () => {
    if (detailLoading || busy) return
    setS((p) => ({ ...p, flip: !p.flip }))
  }

  const addExample = async (e) => {
    e.preventDefault()
    if (!t || !example.trim() || busy || detailLoading) return
    const text = example.trim()
    setBusy(true)
    let created = null
    if (tempoApiEnabled()) {
      created = await tryTempo(() => postExample(t.id, text))
    }
    dispatch({
      type: 'addExample',
      id: t.id,
      text,
      example: created || undefined,
      exampleId: created?.id,
    })
    setExample('')
    setBusy(false)
  }

  useEffect(() => {
    const onKey = (e) => {
      // A tempo opened from here covers the review, so its keys are not for us.
      if (document.querySelector('body > .tempo-peek-backdrop')) return
      if (/INPUT|TEXTAREA|SELECT|BUTTON/.test(e.target.tagName)) return
      if (e.code === 'Space') { e.preventDefault(); flip() }
      else if (s.flip && !done && !busy && !detailLoading && /^[1-5]$/.test(e.key)) rate(Number(e.key))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const flower = (x) => flowerOf(beds.find((b) => b.tempos.some((y) => y.id === x.id)), x)
  const find = (id) => state.tempos.find((x) => x.id === id) || s.items?.[id]
  const shell = (title, { actions = null, trail = null, body, foot = null }) => (
    <>
      <Garland />
      <div className="tempo-peek-main">
        <SeasonBand>
        <div className="tempo-peek-head">
          <div className="tempo-peek-titles"><h2 id="review-title" className="popup-title">{title}</h2></div>
          <div className="tempo-peek-actions">
            {actions}
            <button type="button" className="ghost" aria-label="Close" onClick={onClose}><X size={16} aria-hidden /></button>
          </div>
        </div>
        {trail}
        </SeasonBand>
        <div className="tempo-peek-body" ref={bodyRef}>{body}</div>
        {foot && <div className="review-foot">{foot}</div>}
      </div>
    </>
  )

  if (loading) return shell('Review', { body: <p className="muted" role="status">Loading review…</p> })

  if (done) {
    const good = s.results.filter((r) => r.n >= 4).length
    const n = s.results.length
    return shell(
      'Review',
      {
        body: (
          <div className="review-done">
            <Burst k={burst} />
            <h1>{n ? 'All watered' : 'Nothing to review here'}</h1>
            <p className="muted">
              {n
                ? `You reviewed ${n} ${n === 1 ? 'tempo' : 'tempos'}. ${good} stuck firmly.`
                : 'Plant a tempo, or clear the tag filter.'}
            </p>
            {s.results.map((r, k) => {
              const x = find(r.id)
              return (
                <div className="trow" key={k}>
                  {x && <Plant kind={flower(x)} stage={r.n} seed={hash(r.id)} />}
                  <span className="trow-name">{x?.name || r.id}</span>
                  <span className={`pill tone-${tone(r.n)}`}>{LEVELS[r.n - 1]}</span>
                  <button type="button" className="ghost sm" onClick={() => onOpen(r.id)}>Open</button>
                </div>
              )
            })}
          </div>
        ),
        foot: n > 0 && <button type="button" className="primary" onClick={() => loadSession()}>Review again</button>,
      },
    )
  }

  if (!t) return shell('Review', { body: <p className="muted">Couldn’t load this tempo.</p> })

  const showExamples = tabShown(custom, 'examples')
  const examples = showExamples ? (t.examples || []).slice(-3) : []
  const filled = filledFields(custom, t.content, fieldValues, known)
  const ready = detailReady && !detailLoading
  const bed = beds.find((b) => b.tempos.some((x) => x.id === t.id))
  const kind = flowerOf(bed, t)
  const seed = hash(t.id)
  const heading = (
    <div className="flash-title">
      <Plant key={`${t.confidence}${thirstOf(t)}`} className="popup-plant" kind={kind} stage={t.confidence} thirst={thirstOf(t)} seed={seed} />
      <div>
        <div className="speak-line">
          <h1>{t.name}</h1>
          <PartSlot key={t.id} slot="name" custom={custom} text={t.name} />
        </div>
        <p className="popup-meta">{bed && <b>{bed.name}</b>} {waterLabel(t)}</p>
      </div>
    </div>
  )
  // A long queue shows the part around the current plant.
  const from = Math.max(0, Math.min(s.i - 4, s.queue.length - TRAIL))
  const tagRow = tags.length > 0 && (
    <div className="tag-row review-tags" aria-label="Tags" onClick={(e) => e.stopPropagation()}>
      {tags.map((tag) => <span key={tag}>{tag}</span>)}
    </div>
  )

  return shell(
    <>Review <span className="review-count">{s.i + 1} of {s.queue.length}</span></>,
    {
      actions: (
        <button type="button" className="ghost" onClick={() => onOpen(t.id)} title="Open tempo to edit content, tags, or media">
          Open tempo <ArrowUpRight size={14} aria-hidden />
        </button>
      ),
      trail: (
        <div className="review-trail" aria-hidden>
          {s.queue.slice(from, from + TRAIL).map((id, k) => {
            const x = find(id)
            const at = from + k
            return (
              <span key={id} className={at === s.i ? 'on' : at < s.i ? 'past' : ''}>
                {x && <Plant kind={flower(x)} stage={x.confidence} thirst={at < s.i ? 0 : thirstOf(x)} seed={hash(id)} preserveAspectRatio="xMidYMax meet" />}
              </span>
            )
          })}
        </div>
      ),
      body: (
        <>
          <div
            className={`flash ${s.flip ? 'is-back' : ''}`}
            key={t.id + String(s.flip)}
            onClick={ready ? flip : undefined}
            role="button"
            tabIndex={0}
            aria-label="Flip tempo"
            aria-busy={detailLoading || undefined}
            onKeyDown={(e) => e.key === 'Enter' && e.target === e.currentTarget && ready && flip()}
          >
            <Burst k={burst} />
            {!s.flip ? (
              <>
                {heading}
                {tagRow}
                {ready ? <MediaHints items={t.media} /> : <p className="sm muted">Loading card…</p>}
                <p className="muted">Say it in your own words, then turn it over.</p>
              </>
            ) : (
              <>
                {heading}
                {tagRow}
                <CustomsFailed />
                {!ready ? (
                  <p className="muted">Loading content…</p>
                ) : (
                  <>
                    <div className="review-md" data-color-mode={dark ? 'dark' : 'light'}>
                      {filled.length ? (
                        <FieldsView filled={filled} />
                      ) : (
                        <p className="muted">No content yet.</p>
                      )}
                    </div>
                    {examples.length > 0 && (
                      <section className="review-examples" aria-label="Examples">
                        <h2>Examples</h2>
                        <ExampleList examples={examples} custom={custom} readOnly />
                      </section>
                    )}
                  </>
                )}
              </>
            )}
          </div>

          {s.flip && ready && (t.media || []).length > 0 && (
            <section className="review-media-card">
              <h2>{attachmentsName(custom)}</h2>
              <MediaGallery key={t.id} items={t.media} tempoId={t.id} />
            </section>
          )}

          {showExamples && (
            <ExampleList
              examples={[]}
              addValue={example}
              onAddChange={setExample}
              onAdd={addExample}
              addPlaceholder="Write an example in your own words"
              addLabel="Add example"
              adding={busy || !ready}
            />
          )}
        </>
      ),
      foot: s.flip ? (
        <>
          <GrowthPicker kind={kind} seed={seed} disabled={busy || !ready} onPick={rate} />
          <p className="sm muted">How well did you know it? <span className="keys">Press 1–5, or Space to turn back.</span></p>
        </>
      ) : (
        <>
          <button type="button" className="primary" onClick={flip} disabled={!ready || busy}>Turn it over</button>
          <p className="sm muted keys">Or press Space.</p>
        </>
      ),
    },
  )
}
