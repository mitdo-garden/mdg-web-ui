import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ChevronLeft, ChevronRight, Trash2, X } from 'lucide-react'
import { apiFetch } from '../api.js'
import { tempoURL } from '../config.js'
import { MAX_UPLOAD_BYTES, MEDIA_KINDS, validateUploadFile, youtubeId } from '../lib.js'

function groupsOf(items = []) {
  return MEDIA_KINDS.map((kind) => ({
    ...kind,
    items: items.filter((m) => m.kind === kind.id),
  }))
}

function Video({ item, tempoId }) {
  const mediaURL = resolveMediaURL(item.url)
  const url = resolveUploadURL(item, tempoId) || mediaURL
  const yt = youtubeId(url)
  if (yt) {
    return (
      <iframe
        src={`https://www.youtube-nocookie.com/embed/${yt}`}
        title={item.title || 'Video'}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
      />
    )
  }
  return <video src={url} controls preload="metadata" />
}

function isProtectedMediaURL(url) {
  return Boolean(extractProtectedMediaPath(url))
}

function extractProtectedMediaPath(url) {
  const raw = String(url || '').trim()
  if (!raw) return ''
  try {
    const u = new URL(raw, typeof window !== 'undefined' ? window.location.origin : 'http://localhost')
    const path = `${u.pathname}${u.search}`
    return /\/tempos\/[^/]+\/media\/[^/]+\/file(?:\?|$)/.test(path) ? path : ''
  } catch {
    return ''
  }
}

function resolveMediaURL(url) {
  const raw = String(url || '').trim()
  if (!raw) return ''
  const path = extractProtectedMediaPath(raw)
  if (!path) return raw
  return tempoURL(path)
}

function resolveUploadURL(item, tempoId) {
  const source = String(item?.source || '').toLowerCase()
  const mediaId = String(item?.id || '').trim()
  const tID = String(tempoId || '').trim()
  if (source !== 'upload' || !mediaId || !tID) return ''
  return tempoURL(`/tempos/${encodeURIComponent(tID)}/media/${encodeURIComponent(mediaId)}/file`)
}

function SecureImage({ item, alt = '', tempoId = '' }) {
  const src = String(item?.url || '')
  const uploadURL = resolveUploadURL(item, tempoId)
  const [resolved, setResolved] = useState(uploadURL || src)

  useEffect(() => {
    let active = true
    let localURL = ''

    const raw = String(src || '')
    const normalized = uploadURL || resolveMediaURL(raw)
    const shouldFetch = Boolean(uploadURL || isProtectedMediaURL(raw))
    if (!raw || raw.startsWith('data:') || !shouldFetch) {
      setResolved(normalized)
      return () => {}
    }

    ;(async () => {
      try {
        const res = await apiFetch(normalized)
        if (!res.ok) throw new Error(`media ${res.status}`)
        const blob = await res.blob()
        localURL = URL.createObjectURL(blob)
        if (active) setResolved(localURL)
      } catch {
        if (active) setResolved(normalized)
      }
    })()

    return () => {
      active = false
      if (localURL) URL.revokeObjectURL(localURL)
    }
  }, [src, uploadURL])

  return <img src={resolved} alt={alt} />
}

function RemoveButton({ item, onRemove }) {
  if (!onRemove) return null
  return (
    <button type="button" className="ghost" aria-label={`Remove ${item.title || item.kind}`} onClick={() => onRemove(item.id)}>
      <Trash2 size={14} aria-hidden />
    </button>
  )
}

function Lightbox({ items, index, onClose, onIndex, tempoId }) {
  const closeRef = useRef(null)
  const item = items[index]

  useEffect(() => {
    closeRef.current?.focus()
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopImmediatePropagation()
        onClose()
      } else if (e.key === 'ArrowRight' && items.length > 1) {
        e.preventDefault()
        e.stopImmediatePropagation()
        onIndex((index + 1) % items.length)
      } else if (e.key === 'ArrowLeft' && items.length > 1) {
        e.preventDefault()
        e.stopImmediatePropagation()
        onIndex((index - 1 + items.length) % items.length)
      } else if (e.code === 'Space' || /^[1-5]$/.test(e.key)) {
        e.preventDefault()
        e.stopImmediatePropagation()
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => {
      document.body.style.overflow = previous
      window.removeEventListener('keydown', onKey, true)
    }
  }, [index, items.length, onClose, onIndex])

  if (!item) return null

  return createPortal(
    <div className="lightbox" role="dialog" aria-modal="true" aria-label={item.title || 'Image'} onClick={onClose}>
      <button ref={closeRef} type="button" className="lightbox-close" aria-label="Close" onClick={onClose}><X size={18} aria-hidden /></button>
      {items.length > 1 && (
        <button
          type="button"
          className="lightbox-nav prev"
          aria-label="Previous image"
          onClick={(e) => { e.stopPropagation(); onIndex((index - 1 + items.length) % items.length) }}
        >
          <ChevronLeft size={22} aria-hidden />
        </button>
      )}
      <figure onClick={(e) => e.stopPropagation()}>
        <SecureImage item={item} tempoId={tempoId} alt={item.title || 'Image'} />
        {item.title && <figcaption>{item.title}{items.length > 1 ? ` · ${index + 1} / ${items.length}` : ''}</figcaption>}
      </figure>
      {items.length > 1 && (
        <button
          type="button"
          className="lightbox-nav next"
          aria-label="Next image"
          onClick={(e) => { e.stopPropagation(); onIndex((index + 1) % items.length) }}
        >
          <ChevronRight size={22} aria-hidden />
        </button>
      )}
    </div>,
    document.body,
  )
}

function ImageShelf({ items, onRemove, tempoId }) {
  const [openId, setOpenId] = useState(null)
  const index = items.findIndex((m) => m.id === openId)

  return (
    <>
      <div className="media-images">
        {items.map((m) => (
          <figure key={m.id} className="media-shot">
            <button type="button" className="media-open" aria-label={`View ${m.title || 'image'} larger`} onClick={() => setOpenId(m.id)}>
              <SecureImage item={m} tempoId={tempoId} alt="" />
            </button>
            <figcaption>
              <span>{m.title || 'Image'}</span>
              <RemoveButton item={m} onRemove={onRemove} />
            </figcaption>
          </figure>
        ))}
      </div>
      {index >= 0 && (
        <Lightbox
          items={items}
          index={index}
          onClose={() => setOpenId(null)}
          onIndex={(next) => setOpenId(items[next].id)}
          tempoId={tempoId}
        />
      )}
    </>
  )
}

function Clip({ item, onRemove, children }) {
  return (
    <div className="media-clip">
      <div className="media-clip-head">
        <span>{item.title || (item.kind === 'audio' ? 'Sound' : 'Video')}</span>
        <RemoveButton item={item} onRemove={onRemove} />
      </div>
      {children}
    </div>
  )
}

function SoundShelf({ items, onRemove, tempoId }) {
  return items.map((m) => (
    <Clip key={m.id} item={m} onRemove={onRemove}>
      <audio src={resolveUploadURL(m, tempoId) || resolveMediaURL(m.url)} controls preload="metadata" />
    </Clip>
  ))
}

function FileShelf({ items, onRemove, tempoId }) {
  return items.map((item) => (
    <Clip key={item.id} item={item} onRemove={onRemove}>
      <a href={resolveUploadURL(item, tempoId) || resolveMediaURL(item.url)} target="_blank" rel="noreferrer" className="ghost">
        {item.fileName || item.title || 'Open file'}
      </a>
      {Number(item.sizeBytes) > 0 && (
        <div className="xs faint" style={{ marginTop: 6 }}>
          {(Number(item.sizeBytes) / 1024).toFixed(1)} KB
        </div>
      )}
    </Clip>
  ))
}

function VideoShelf({ items, onRemove, oneAtATime, tempoId }) {
  const [picked, setPicked] = useState(items[0]?.id)
  if (oneAtATime && items.length > 1) {
    const current = items.find((m) => m.id === picked) || items[0]
    return (
      <>
        <div className="media-pick" role="tablist" aria-label="Videos">
          {items.map((m, i) => (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={m.id === current.id}
              className={m.id === current.id ? 'on' : ''}
              onClick={() => setPicked(m.id)}
            >
              {m.title || `Video ${i + 1}`}
            </button>
          ))}
        </div>
        <div className="media-clip">
          <Video item={current} tempoId={tempoId} />
        </div>
      </>
    )
  }
  return items.map((m) => (
    <Clip key={m.id} item={m} onRemove={onRemove}>
      <Video item={m} tempoId={tempoId} />
    </Clip>
  ))
}

function Shelf({ kind, items, onRemove, oneAtATime, tempoId }) {
  if (!items.length) return <p className="sm faint media-empty">No {kind.plural.toLowerCase()} yet.</p>
  if (kind.id === 'image') return <ImageShelf items={items} onRemove={onRemove} tempoId={tempoId} />
  if (kind.id === 'audio') return <SoundShelf items={items} onRemove={onRemove} tempoId={tempoId} />
  if (kind.id === 'file') return <FileShelf items={items} onRemove={onRemove} tempoId={tempoId} />
  return <VideoShelf items={items} onRemove={onRemove} oneAtATime={oneAtATime} tempoId={tempoId} />
}

function AddForm({ kind, onAdd }) {
  const [title, setTitle] = useState('')
  const [url, setUrl] = useState('')
  const [err, setErr] = useState('')

  const add = (next) => {
    onAdd(next)
    setTitle('')
    setUrl('')
    setErr('')
  }

  const submit = (e) => {
    e.preventDefault()
    const link = url.trim()
    if (!link) return
    if (kind.id !== 'video' && youtubeId(link)) {
      setErr('YouTube links go on the Video tab.')
      return
    }
    add({ kind: kind.id, url: link, title: title.trim() })
  }

  const onFile = (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    const checked = validateUploadFile(kind.id, file)
    if (!checked.ok) {
      setErr(checked.error)
      return
    }
    add({ kind: kind.id, file, title: title.trim() || file.name })
  }

  const linkHint = kind.id === 'video' ? 'Paste a video or YouTube link' : kind.id === 'image' ? 'Paste an image link' : 'Paste a sound link'

  return (
    <form className="media-add" onSubmit={submit}>
      <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Caption" aria-label={`${kind.label} caption`} />
      <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder={linkHint} aria-label={`${kind.label} link`} />
      <div className="row">
        <button type="submit" disabled={!url.trim()}>Add {kind.label.toLowerCase()}</button>
        <label className="ghost" style={{ cursor: 'pointer' }}>
          Upload
          <input type="file" accept={kind.accept} hidden onChange={onFile} aria-label={`Upload ${kind.label.toLowerCase()}`} />
        </label>
      </div>
      {err && <div className="xs" style={{ color: 'var(--red)' }}>{err}</div>}
      <div className="xs faint">
        {kind.id === 'video'
          ? `A link is the better choice for video. Uploads stay under ${Math.floor(MAX_UPLOAD_BYTES / (1024 * 1024))} MB.`
          : `Uploads stay under ${Math.floor(MAX_UPLOAD_BYTES / (1024 * 1024))} MB.`}
      </div>
    </form>
  )
}

export function MediaHints({ items = [] }) {
  const groups = groupsOf(items).filter((g) => g.items.length)
  if (!groups.length) return null
  return (
    <div className="media-hints">
      <span className="xs faint">After the flip</span>
      {groups.map((g) => (
        <span key={g.id} className="pill">{g.plural} {g.items.length}</span>
      ))}
    </div>
  )
}

export default function MediaGallery({ items = [], mode = 'view', onAdd, onRemove, tempoId = '' }) {
  const editing = mode === 'edit'
  const groups = groupsOf(items).filter((g) => editing || g.items.length)
  const [tab, setTab] = useState(() => (groups.find((g) => g.items.length) || groups[0])?.id || 'image')
  const current = groups.find((g) => g.id === tab) || groups[0]
  if (!current) return null

  const showTabs = groups.length > 1

  return (
    <div className={`media-board ${editing ? '' : 'media-compact'}`}>
      {showTabs && (
        <div className="tabs" role="tablist" aria-label="Media">
          {groups.map((g) => (
            <button
              key={g.id}
              type="button"
              role="tab"
              aria-selected={g.id === current.id}
              className={g.id === current.id ? 'on' : ''}
              onClick={() => setTab(g.id)}
            >
              {g.plural}{g.items.length ? ` ${g.items.length}` : ''}
            </button>
          ))}
        </div>
      )}
      {!showTabs && <h3>{current.plural}</h3>}
      <Shelf kind={current} items={current.items} onRemove={onRemove} oneAtATime={!editing} tempoId={tempoId} />
      {editing && <AddForm key={current.id} kind={current} onAdd={onAdd} />}
    </div>
  )
}
