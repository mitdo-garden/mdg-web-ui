import { useCallback, useEffect, useLayoutEffect, useState } from 'react'

const KEY = 'mitdo-map-edu-v3'

/**
 * Spotlight steps for the tempo-only chart.
 * `focus: 'inset'` → small hole in the map center (card stays near demos).
 */
const STEPS = [
  {
    id: 'map',
    target: '[data-tour="map"]',
    focus: 'inset',
    focusSize: { w: 340, h: 240 },
    title: 'Your garden',
    body: 'Every plant is a tempo. It grows from sprout to bloom as you get surer of it, and droops when it is due. Drag to look around, scroll to zoom in where you point, click a plant to open it.',
    placement: 'bottom',
  },
  {
    id: 'create',
    target: '[data-tour="create"]',
    fallback: '[data-tour="map"]',
    title: 'Plant a tempo',
    body: 'Add something you want to remember. Fill in the details, then save.',
    placement: 'bottom',
  },
  {
    id: 'tags',
    target: '.g3d-beds',
    fallback: '[data-tour="map"]',
    title: 'Tags make the beds',
    body: 'Tempos that share a tag grow in one bed with their own flower. A crowded topic splits into beds by its other tags. These buttons take you to a topic.',
    placement: 'top',
  },
  {
    id: 'review',
    target: '[data-tour="review"]',
    fallback: '[data-tour="map"]',
    title: 'Water when thirsty',
    body: 'Click Review. One tempo at a time: say it in your own words, flip the card, then rate it.',
    placement: 'right',
  },
]

export function mapTourSeen() {
  try {
    return localStorage.getItem(KEY) === '1'
  } catch {
    return true
  }
}

export function markMapTourSeen() {
  try {
    localStorage.setItem(KEY, '1')
  } catch { /* ignore */ }
}

function rectOf(el) {
  const r = el.getBoundingClientRect()
  return {
    top: r.top,
    left: r.left,
    width: r.width,
    height: r.height,
    right: r.right,
    bottom: r.bottom,
  }
}

function measure(selector, fallback) {
  const el = document.querySelector(selector) || (fallback ? document.querySelector(fallback) : null)
  if (!el) return null
  const r = rectOf(el)
  if (r.width < 8 || r.height < 8) return null
  return r
}

function insetFocus(map, size = { w: 300, h: 220 }) {
  const w = Math.min(size.w, Math.max(200, map.width * 0.5))
  const h = Math.min(size.h, Math.max(160, map.height * 0.45))
  const left = map.left + (map.width - w) / 2
  const top = map.top + (map.height - h) / 2
  return { top, left, width: w, height: h, right: left + w, bottom: top + h }
}

function resolveHole(step) {
  const base = measure(step.target, step.fallback)
  if (!base) return null
  if (step.focus === 'inset') {
    return insetFocus(base, step.focusSize)
  }
  return base
}

function placeCard(hole, preferred, cardW = 292, cardH = 170) {
  const pad = 12
  const vw = window.innerWidth
  const vh = window.innerHeight
  const order = [preferred, 'right', 'bottom', 'left', 'top'].filter((v, i, a) => a.indexOf(v) === i)

  for (const placement of order) {
    let left = hole.left
    let top = hole.bottom + pad
    if (placement === 'right') {
      left = hole.right + pad
      top = hole.top + Math.max(0, (hole.height - cardH) / 2)
    } else if (placement === 'left') {
      left = hole.left - cardW - pad
      top = hole.top + Math.max(0, (hole.height - cardH) / 2)
    } else if (placement === 'top') {
      left = hole.left + (hole.width - cardW) / 2
      top = hole.top - cardH - pad
    } else {
      left = hole.left + (hole.width - cardW) / 2
      top = hole.bottom + pad
    }
    const fits =
      left >= 8 &&
      top >= 8 &&
      left + cardW <= vw - 8 &&
      top + cardH <= vh - 8
    if (fits) return { left, top, width: cardW }
  }

  return {
    left: Math.min(Math.max(8, hole.right + pad), vw - cardW - 8),
    top: Math.min(Math.max(8, hole.top), vh - cardH - 8),
    width: cardW,
  }
}

/** Spotlight coach-marks focused on real map UI regions. */
export default function MapTour({ open, onDone }) {
  const [step, setStep] = useState(0)
  const [hole, setHole] = useState(null)

  const current = STEPS[step] || STEPS[0]
  const last = step >= STEPS.length - 1

  const finish = useCallback(() => {
    markMapTourSeen()
    onDone?.()
  }, [onDone])

  const next = useCallback(() => {
    setStep((s) => {
      if (s >= STEPS.length - 1) {
        finish()
        return s
      }
      return s + 1
    })
  }, [finish])

  const refresh = useCallback(() => {
    const s = STEPS[step]
    if (!s) return
    setHole(resolveHole(s))
  }, [step])

  useLayoutEffect(() => {
    if (!open) return undefined
    refresh()
    const onResize = () => refresh()
    window.addEventListener('resize', onResize)
    const id = window.setInterval(refresh, 400)
    return () => {
      window.removeEventListener('resize', onResize)
      window.clearInterval(id)
    }
  }, [open, refresh])

  useEffect(() => {
    if (open) setStep(0)
  }, [open])

  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape') finish()
      if (e.key === 'ArrowRight' || e.key === 'Enter') next()
      if (e.key === 'ArrowLeft') setStep((s) => Math.max(0, s - 1))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, finish, next])

  if (!open) return null

  const card = hole ? placeCard(hole, current.placement) : { left: 24, top: 24, width: 292 }
  const radius = current.id === 'review' ? 14 : 20

  return (
    <div className="tour-root" role="dialog" aria-modal="true" aria-labelledby="map-tour-title">
      <div className="tour-veil" aria-hidden />

      {hole && (
        <div
          className="tour-spot"
          style={{
            top: hole.top - 4,
            left: hole.left - 4,
            width: hole.width + 8,
            height: hole.height + 8,
            borderRadius: radius,
          }}
        />
      )}

      <div
        className="tour-card"
        style={{ left: card.left, top: card.top, width: card.width }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="tour-kicker">Tour · {step + 1} / {STEPS.length}</div>
        <h2 id="map-tour-title">{current.title}</h2>
        <p className="sm muted">{current.body}</p>
        <div className="tour-dots" aria-hidden>
          {STEPS.map((s, i) => (
            <i key={s.id} className={i === step ? 'on' : ''} />
          ))}
        </div>
        <div className="tour-actions">
          <button type="button" className="ghost" onClick={finish}>Skip</button>
          <span className="sp" />
          {step > 0 && (
            <button type="button" onClick={() => setStep((s) => s - 1)}>Back</button>
          )}
          <button type="button" className="primary" onClick={next}>
            {last ? 'Start growing' : 'Next'}
          </button>
        </div>
      </div>
    </div>
  )
}
