import { useEffect, useRef, useState } from 'react'

const move = (list, from, to) => {
  const next = [...list]
  next.splice(to, 0, ...next.splice(from, 1))
  return next
}

/**
 * Items put in order by dragging, by mouse, finger, or arrow keys.
 * children(item, grip, i): spread `grip` on the button that is dragged. A press that does not move stays a click.
 */
export default function SortableList({ items, onSort, across = false, className = '', children, ...rest }) {
  const [drag, setDrag] = useState(null) // { id, items } while an item is held
  const listRef = useRef(null)
  const stopRef = useRef(null)
  const refocus = useRef(null)
  const shown = drag ? drag.items : items
  const [back, forward] = across ? ['ArrowLeft', 'ArrowRight'] : ['ArrowUp', 'ArrowDown']

  useEffect(() => () => stopRef.current?.(), [])

  // Moving an item in the page can take the focus off it.
  useEffect(() => {
    if (!refocus.current) return
    listRef.current?.querySelector(`[data-grip="${refocus.current}"]`)?.focus()
    refocus.current = null
  }, [items])

  const start = (e, id) => {
    if (e.button !== 0 || stopRef.current) return
    let order = items
    let held = false
    const onMove = (ev) => {
      if (ev.pointerId !== e.pointerId) return
      if (!held && Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) < 6) return
      if (!held) { held = true; setDrag({ id, items: order }) }
      const box = !across && listRef.current?.closest('.tempo-peek-body')
      if (box) {
        const { top, bottom } = box.getBoundingClientRect()
        if (ev.clientY > bottom - 40) box.scrollBy(0, 14)
        else if (ev.clientY < top + 40) box.scrollBy(0, -14)
      }
      const before = [...listRef.current.children].filter((row) => {
        const r = row.getBoundingClientRect()
        return row.dataset.id !== id && (across ? r.left + r.width / 2 < ev.clientX : r.top + r.height / 2 < ev.clientY)
      }).length
      const from = order.findIndex((x) => x.id === id)
      if (before === from) return
      order = move(order, from, before)
      setDrag({ id, items: order })
    }
    const stop = () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', end)
      window.removeEventListener('pointercancel', cancel)
      stopRef.current = null
    }
    const end = (ev) => {
      if (ev.pointerId !== e.pointerId) return
      stop()
      setDrag(null)
      if (order !== items) onSort(order)
    }
    const cancel = (ev) => {
      if (ev.pointerId !== e.pointerId) return
      stop()
      setDrag(null)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', end)
    window.addEventListener('pointercancel', cancel)
    stopRef.current = stop
  }

  return (
    <div className={`sort-list ${className}`} ref={listRef} {...rest}>
      {shown.map((item, i) => (
        <div key={item.id} data-id={item.id} role="presentation" className={drag?.id === item.id ? 'is-held' : ''}>
          {children(item, {
            'data-grip': item.id,
            onPointerDown: (e) => start(e, item.id),
            onKeyDown: (e) => {
              const to = i + (e.key === forward ? 1 : e.key === back ? -1 : 0)
              if (to === i) return
              e.preventDefault()
              if (to < 0 || to >= items.length) return
              refocus.current = item.id
              onSort(move(items, i, to))
            },
          }, i)}
        </div>
      ))}
    </div>
  )
}
