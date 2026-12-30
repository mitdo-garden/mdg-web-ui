import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Eraser, Hand, Highlighter, Maximize2, Minimize2, Minus, Pen, Plus, Redo2, Trash2, Undo2 } from 'lucide-react'
import { isInk } from '../customs.js'

/**
 * Handwriting is kept as lines, not as a picture, so it stays small and sharp. Colours are kept by name, so they
 * follow the light and dark themes.
 * value: '{"ink":[line, …]}'. The page starts 1000 wide and 500 high and has no edges: points may lie outside it.
 * line: { p:[x, y, x, y, …], c: colour, w: width, m: 1 if highlighter }, or just the points for a plain pen line.
 */
const W = 1000
const H = 500
const COLOURS = [
  ['ink', 'Black or white'], ['red', 'Red'], ['orange', 'Orange'], ['yellow', 'Yellow'], ['green', 'Green'], ['blue', 'Blue'], ['purple', 'Purple'],
]
const SIZES = { pen: [3, 6, 14], marker: [20, 36, 60] }
const SIZE_NAMES = ['Thin', 'Medium', 'Thick']
const ERASER = 14
// How much of the page the view shows across: 8 times closer, or 8 times more room.
const NEAREST = W / 8
const FARTHEST = W * 8

function read(value) {
  if (!isInk(value)) return []
  try {
    return JSON.parse(value).ink.map((l) => (Array.isArray(l) ? { p: l } : l)).filter((l) => Array.isArray(l?.p) && l.p.length > 1)
  } catch {
    return []
  }
}
const write = (lines) => (lines.length ? JSON.stringify({ ink: lines }) : '')

/** The starting page, made larger where the drawing goes outside it. */
function pageOf(lines) {
  let [x0, y0, x1, y1] = [0, 0, W, H]
  for (const { p } of lines) {
    for (let i = 0; i < p.length; i += 2) {
      x0 = Math.min(x0, p[i] - 40)
      x1 = Math.max(x1, p[i] + 40)
      y0 = Math.min(y0, p[i + 1] - 40)
      y1 = Math.max(y1, p[i + 1] + 40)
    }
  }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }
}

/** The view that shows the whole page in a box of this shape. */
function fit(page, shape) {
  const w = Math.max(page.w, page.h / shape)
  return { x: page.x - (w - page.w) / 2, y: page.y, w }
}

/** A smooth line through the points. */
function pathOf(p) {
  if (p.length < 4) return `M${p[0]} ${p[1]}h.1`
  let d = `M${p[0]} ${p[1]}`
  for (let i = 2; i < p.length - 2; i += 2) d += `Q${p[i]} ${p[i + 1]} ${(p[i] + p[i + 2]) / 2} ${(p[i + 1] + p[i + 3]) / 2}`
  return `${d}L${p[p.length - 2]} ${p[p.length - 1]}`
}

/** Highlighter goes under the pen, whichever was drawn first. */
const Lines = ({ lines }) => [...lines.filter((l) => l.m), ...lines.filter((l) => !l.m)].map((l, i) => (
  <path key={i} className={`ink${l.m ? ' is-marker' : ''}`} data-ink={l.c} style={{ strokeWidth: l.w }} d={pathOf(l.p)} />
))

/** Distance from a point to the nearest part of a line. */
function distance(p, x, y) {
  let best = Math.hypot(p[0] - x, p[1] - y)
  for (let i = 2; i < p.length; i += 2) {
    const ax = p[i - 2]
    const ay = p[i - 1]
    const dx = p[i] - ax
    const dy = p[i + 1] - ay
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)))
    best = Math.min(best, Math.hypot(ax + t * dx - x, ay + t * dy - y))
  }
  return best
}

/** The drawing to look at, in review and on the walk. It opens in full screen, to zoom. */
export function HandwritingView({ value, label }) {
  const [open, setOpen] = useState(false)
  const lines = read(value)
  if (!lines.length) return null
  const page = pageOf(lines)
  const stop = (e) => e.stopPropagation()
  return (
    <div className="ink-view">
      <svg viewBox={`${page.x} ${page.y} ${page.w} ${page.h}`} role="img" aria-label={`${label}, handwritten`}><Lines lines={lines} /></svg>
      <button type="button" className="ghost" aria-label={`Open ${label} in full screen`} title="Full screen" onClick={(e) => { e.stopPropagation(); setOpen(true) }}><Maximize2 size={16} aria-hidden /></button>
      {/* Outside the review card, which turns over when clicked. */}
      {open && createPortal(
        <div className="md-fullscreen ink-viewer" role="dialog" aria-modal="true" aria-label={label} onClick={stop} onKeyDown={stop}>
          <HandwritingPad value={value} label={label} onClose={() => setOpen(false)} />
        </div>,
        document.body,
      )}
    </div>
  )
}

/**
 * onChange after each line; onBlur then lets the field save.
 * With onClose instead, it is only to look at, in full screen.
 */
export default function HandwritingPad({ value, onChange, onBlur, label, onClose }) {
  const readOnly = !!onClose
  const saved = read(value)
  const [tool, setTool] = useState(readOnly ? 'move' : 'pen')
  const [colour, setColour] = useState({ pen: 'ink', marker: 'yellow' })
  const [size, setSize] = useState({ pen: 1, marker: 1 })
  const [past, setPast] = useState([])
  const [future, setFuture] = useState([])
  const [full, setFull] = useState(readOnly)
  // Height ÷ width of the box on the screen.
  const [shape, setShape] = useState(0.5)
  // Null: the whole page. Drawing, zooming or moving fixes the view, so it never jumps.
  const [view, setView] = useState(null)
  // While the pointer is down: the lines as they would be.
  const [draft, setDraft] = useState(null)
  const work = useRef(null)
  const penSeen = useRef(false)
  const fingers = useRef(new Map())
  const svg = useRef(null)
  const root = useRef(null)

  const lines = draft || saved
  const page = pageOf(saved)
  const seen = view || fit(page, shape)
  const seenHeight = seen.w * shape
  // Colour and size belong to what you draw with; with the eraser they show the pen's.
  const brush = tool === 'marker' ? 'marker' : 'pen'

  /** Up to one screen past the drawing, so it cannot get lost. */
  const look = (v) => {
    const w = Math.min(Math.max(FARTHEST, page.w * 2), Math.max(NEAREST, v.w))
    const h = w * shape
    setView({
      w,
      x: Math.min(page.x + page.w, Math.max(page.x - w, v.x)),
      y: Math.min(page.y + page.h, Math.max(page.y - h, v.y)),
    })
  }
  /** `from`, zoomed and moved so that what was at screen point `a` is now at `b`. */
  const lookFrom = (from, zoom, a, b = a) => {
    const box = svg.current.getBoundingClientRect()
    const w = Math.min(Math.max(FARTHEST, page.w * 2), Math.max(NEAREST, from.w / zoom))
    look({
      w,
      x: from.x + ((a.x - box.left) / box.width) * from.w - ((b.x - box.left) / box.width) * w,
      y: from.y + ((a.y - box.top) / box.width) * from.w - ((b.y - box.top) / box.width) * w,
    })
  }
  const zoomBy = (zoom) => {
    const box = svg.current.getBoundingClientRect()
    lookFrom(seen, zoom, { x: box.left + box.width / 2, y: box.top + box.height / 2 })
  }
  const resize = (next) => {
    setView(null)
    setFull(next)
  }
  const close = () => (readOnly ? onClose() : resize(false))

  useLayoutEffect(() => {
    const measure = () => {
      const box = svg.current.getBoundingClientRect()
      if (box.width && box.height) setShape(box.height / box.width)
    }
    measure()
    const watch = new ResizeObserver(measure)
    watch.observe(svg.current)
    return () => watch.disconnect()
  }, [])

  // Every render, so that it sees the view as it is now.
  useEffect(() => {
    const el = svg.current
    const onWheel = (e) => {
      // In the popup a plain wheel scrolls the popup. A trackpad pinch arrives as Ctrl + wheel.
      if (!full && !e.ctrlKey && !e.metaKey) return
      e.preventDefault()
      if (work.current) return
      const step = e.deltaMode === 1 ? 16 : 1
      if (e.ctrlKey || e.metaKey) {
        lookFrom(seen, Math.exp(-Math.max(-60, Math.min(60, e.deltaY * step)) / 150), { x: e.clientX, y: e.clientY })
      } else {
        const unit = seen.w / el.getBoundingClientRect().width
        const [dx, dy] = e.shiftKey && !e.deltaX ? [e.deltaY, 0] : [e.deltaX, e.deltaY]
        look({ ...seen, x: seen.x + dx * step * unit, y: seen.y + dy * step * unit })
      }
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  })

  useEffect(() => {
    if (!full) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopImmediatePropagation()
        close()
      } else if (readOnly && e.key !== 'Tab') {
        // The keys of the review and the walk behind it.
        e.stopImmediatePropagation()
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  })

  useEffect(() => {
    if (!readOnly) return undefined
    const before = document.activeElement
    root.current.focus()
    return () => before?.focus?.()
  }, [readOnly])

  const store = (next) => {
    onChange(next)
    onBlur?.()
  }
  const change = (next) => {
    setPast([...past, value || ''])
    setFuture([])
    store(write(next))
  }
  const undo = () => {
    if (!past.length) return
    setPast(past.slice(0, -1))
    setFuture([value || '', ...future])
    store(past[past.length - 1])
  }
  const redo = () => {
    if (!future.length) return
    setPast([...past, value || ''])
    setFuture(future.slice(1))
    store(future[0])
  }

  const move = (e) => {
    const w = work.current
    if (w.grab) {
      lookFrom(w.from, 1, w.grab, { x: e.clientX, y: e.clientY })
      return
    }
    // Closer in, points are finer and the eraser is smaller, so both feel the same on the screen.
    const near = Math.min(1, seen.w / W)
    const round = (v) => (near < 0.6 ? Math.round(v * 10) / 10 : Math.round(v))
    const reach = ERASER * Math.max(near, seen.w / W)
    const toPage = svg.current.getScreenCTM().inverse()
    const events = e.nativeEvent.getCoalescedEvents?.() || []
    for (const ev of events.length ? events : [e]) {
      const at = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(toPage)
      const x = round(Math.min(seen.x + seen.w, Math.max(seen.x, at.x)))
      const y = round(Math.min(seen.y + seenHeight, Math.max(seen.y, at.y)))
      if (w.line) {
        const { p } = w.line
        if (!p.length || Math.hypot(x - p[p.length - 2], y - p[p.length - 1]) >= 4 * near) p.push(x, y)
      } else {
        // Fast moves leave gaps, so rub out everything on the way.
        const [fx, fy] = w.last || [x, y]
        const steps = Math.ceil(Math.hypot(x - fx, y - fy) / reach) || 1
        for (let i = 1; i <= steps; i += 1) {
          const ex = fx + ((x - fx) * i) / steps
          const ey = fy + ((y - fy) * i) / steps
          w.left = w.left.filter((l) => distance(l.p, ex, ey) > reach + (l.w || 6) / 2)
        }
        w.last = [x, y]
      }
    }
    setDraft(w.line ? [...saved, { ...w.line, p: [...w.line.p] }] : w.left)
  }

  /** Middle and distance of the two fingers. */
  const pinch = () => {
    const [a, b] = [...fingers.current.values()]
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) || 1 }
  }

  const down = (e) => {
    if (e.pointerType === 'touch') {
      fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (fingers.current.size === 2 && !work.current?.pen) {
        // A second finger means zoom and move: the line the first one began is dropped.
        e.currentTarget.setPointerCapture(e.pointerId)
        setDraft(null)
        work.current = { pinch: pinch(), from: seen }
        return
      }
    }
    // Button 1 is the wheel, and moves the page. Button 5 is the eraser end of a pen.
    if (![0, 1, 5].includes(e.button) || work.current) return
    const moving = tool === 'move' || e.button === 1
    // With a pen in use, a touch is the resting hand.
    if (e.pointerType === 'pen') penSeen.current = true
    else if (e.pointerType === 'touch' && penSeen.current && !moving) return
    if (e.button === 1) e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    setView(seen)
    const id = e.pointerId
    if (moving) {
      work.current = { id, grab: { x: e.clientX, y: e.clientY }, from: seen }
      return
    }
    const pen = e.pointerType === 'pen'
    work.current = tool === 'eraser' || e.button === 5
      ? { id, pen, left: saved }
      : { id, pen, line: { p: [], c: colour[brush], w: SIZES[brush][size[brush]], ...(brush === 'marker' ? { m: 1 } : {}) } }
    move(e)
  }

  const onMove = (e) => {
    if (fingers.current.has(e.pointerId)) fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    const w = work.current
    if (w?.pinch) {
      if (fingers.current.size < 2) return
      const now = pinch()
      lookFrom(w.from, now.d / w.pinch.d, w.pinch, now)
    } else if (w && w.id === e.pointerId) move(e)
  }

  const up = (e) => {
    fingers.current.delete(e.pointerId)
    const w = work.current
    if (w?.pinch) {
      // Drawing starts again once every finger is up.
      if (!fingers.current.size) work.current = null
      return
    }
    if (!w || e.pointerId !== w.id) return
    work.current = null
    setDraft(null)
    if (w.line) change([...saved, w.line])
    else if (w.left && w.left.length < saved.length) change(w.left)
  }

  const onKeyDown = (e) => {
    if (readOnly || !(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== 'z') return
    e.preventDefault()
    e.stopPropagation()
    if (e.shiftKey) redo()
    else undo()
  }

  const toolButton = (id, name, Icon) => (
    <button type="button" className="ghost" aria-label={name} title={name} aria-pressed={tool === id} onClick={() => setTool(id)}><Icon size={18} aria-hidden /></button>
  )
  const action = (name, Icon, disabled, onClick) => (
    <button type="button" className="ghost" aria-label={name} title={name} disabled={disabled} onClick={onClick}><Icon size={18} aria-hidden /></button>
  )
  // Dotted lines to write on, over the part in view.
  const gap = 125 * 2 ** Math.max(0, Math.round(Math.log2(seen.w / 2000)))
  const rules = []
  for (let y = Math.ceil(seen.y / gap) * gap; y < seen.y + seenHeight; y += gap) rules.push(y)
  const dots = Math.floor(seen.x / 14) * 14

  // Choosing a colour or a size means you want to draw.
  const choose = (set, v) => {
    set((all) => ({ ...all, [brush]: v }))
    if (tool !== brush) setTool('pen')
  }

  return (
    <div ref={root} className={`ink-pad${full ? ' is-full' : ''}`} tabIndex={-1} onKeyDown={onKeyDown}>
      {readOnly ? (
        <div className="ink-tools"><b>{label}</b>{action('Close full screen', Minimize2, false, close)}</div>
      ) : <div className="ink-tools" role="toolbar" aria-label={`${label}, drawing tools`}>
        <span>
          {toolButton('pen', 'Pen', Pen)}
          {toolButton('marker', 'Highlighter', Highlighter)}
          {toolButton('eraser', 'Eraser', Eraser)}
          {toolButton('move', 'Move the page', Hand)}
        </span>
        <span>
          {COLOURS.map(([id, name]) => (
            <button key={id} type="button" className="ghost ink-colour" data-ink={id} aria-label={name} title={name} aria-pressed={tool === brush && colour[brush] === id} onClick={() => choose(setColour, id)}><i /></button>
          ))}
        </span>
        <span>
          {SIZE_NAMES.map((name, i) => (
            <button key={name} type="button" className="ghost ink-size" aria-label={name} title={name} aria-pressed={tool === brush && size[brush] === i} onClick={() => choose(setSize, i)}><i style={{ height: [2, 4, 8][i] }} /></button>
          ))}
        </span>
        <span>
          {action('Undo', Undo2, !past.length, undo)}
          {action('Redo', Redo2, !future.length, redo)}
          {action('Clear all', Trash2, !saved.length, () => change([]))}
          {action(full ? 'Close full screen' : 'Full screen', full ? Minimize2 : Maximize2, false, () => resize(!full))}
        </span>
      </div>}
      <div className="ink-page">
        <svg
          ref={svg}
          className={{ eraser: 'is-erasing', move: 'is-moving' }[tool]}
          viewBox={`${seen.x} ${seen.y} ${seen.w} ${seenHeight}`}
          role="img"
          aria-label={readOnly ? `${label}, handwritten` : `${label}, handwriting pad`}
          onPointerDown={down}
          onPointerMove={onMove}
          onPointerUp={up}
          onPointerCancel={up}
        >
          {!readOnly && rules.map((y) => <path key={y} className="ink-rule" d={`M${dots} ${y}H${seen.x + seen.w}`} />)}
          <Lines lines={lines} />
        </svg>
        {!lines.length && <span className="ink-hint muted" aria-hidden>Write or draw here</span>}
        <div className="ink-zoom">
          {action('Zoom out', Minus, seen.w >= Math.max(FARTHEST, page.w * 2), () => zoomBy(1 / 1.5))}
          <button type="button" className="ghost" aria-label={`Zoom ${Math.round((W / seen.w) * 100)}%. Show the whole page`} title="Show the whole page" onClick={() => setView(null)}>{Math.round((W / seen.w) * 100)}%</button>
          {action('Zoom in', Plus, seen.w <= NEAREST, () => zoomBy(1.5))}
        </div>
      </div>
    </div>
  )
}
