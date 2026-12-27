import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ChevronLeft, ChevronRight, ExternalLink, ImageOff, Paperclip, Trash2, X } from 'lucide-react'
import { tempoURL } from '../config.js'
import { MAX_UPLOAD_BYTES, MEDIA_KINDS, UPLOAD_ACCEPT, validateAnyUploadFile, youtubeId } from '../lib.js'

function groupsOf(items = []) {
  return MEDIA_KINDS.map((kind) => ({
    ...kind,
    items: items.filter((m) => m.kind === kind.id),
  }))
}

const srcOf = (item, tempoId) => resolveUploadURL(item, tempoId) || resolveMediaURL(item?.url)
const nameOf = (item, fallback) => item.title || item.fileName || fallback

function sizeLabel(bytes) {
  const n = Number(bytes)
  if (!(n > 0)) return ''
  return n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`
}

/** Says so when a file does not load, instead of leaving an empty frame. */
function Missing({ what, onRetry }) {
  return (
    <div className="media-missing">
      <ImageOff size={20} aria-hidden />
      <span>This {what} didn’t load.</span>
      <button type="button" onClick={onRetry}>Try again</button>
    </div>
  )
}

function Video({ item, tempoId }) {
  const [failed, setFailed] = useState(false)
  const url = srcOf(item, tempoId)
  const yt = youtubeId(url)
  if (yt) {
    return (
      <iframe
        src={`https://www.youtube-nocookie.com/embed/${yt}`}
        title={item.title || 'Video'}
        loading="lazy"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
      />
    )
  }
  if (failed) return <Missing what="video" onRetry={() => setFailed(false)} />
  return <video src={url} controls playsInline preload="metadata" aria-label={nameOf(item, 'Video')} onError={() => setFailed(true)} />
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

function RemoveButton({ item, onRemove }) {
  if (!onRemove) return null
  return (
    <button type="button" className="ghost media-remove" title="Remove" aria-label={`Remove ${nameOf(item, item.kind)}`} onClick={() => onRemove(item.id)}>
      <Trash2 size={16} aria-hidden />
    </button>
  )
}

function Lightbox({ items, index, onClose, onIndex, tempoId }) {
  const closeRef = useRef(null)
  const item = items[index]

  // Keyboard users return to the picture they opened. After a click nothing is focused, so the review's keys work again.
  useEffect(() => {
    const before = document.activeElement?.matches(':focus-visible') ? document.activeElement : null
    closeRef.current?.focus()
    return () => before?.focus?.({ preventScroll: true })
  }, [])

  useEffect(() => {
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
    <div className="lightbox" role="dialog" aria-modal="true" aria-label={nameOf(item, 'Image')} onClick={(e) => { e.stopPropagation(); onClose() }}>
      <button ref={closeRef} type="button" className="lightbox-close" aria-label="Close" onClick={(e) => { e.stopPropagation(); onClose() }}><X size={22} aria-hidden /></button>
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
        <img key={item.id} src={srcOf(item, tempoId)} alt={nameOf(item, 'Image')} />
        <figcaption>
          <span>{nameOf(item, 'Image')}</span>
          {items.length > 1 && <span>{index + 1} of {items.length}</span>}
          <a href={srcOf(item, tempoId)} target="_blank" rel="noreferrer">Open original <ExternalLink size={14} aria-hidden /></a>
        </figcaption>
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

/** One picture in its own proportions. `--r` is width / height, kept within reason so a long screenshot stays in the row. */
function Shot({ item, tempoId, onOpen, onRemove }) {
  const [ratio, setRatio] = useState(4 / 3)
  const [failed, setFailed] = useState(false)
  const name = nameOf(item, 'Image')
  return (
    <figure className="media-shot" style={{ '--r': Math.min(2.4, Math.max(0.62, ratio)) }}>
      {failed ? <Missing what="image" onRetry={() => setFailed(false)} /> : (
        <button type="button" className="media-open" aria-label={`View ${name} larger`} onClick={onOpen}>
          <img
            src={srcOf(item, tempoId)}
            alt=""
            onLoad={(e) => { const { naturalWidth: w, naturalHeight: h } = e.currentTarget; if (w && h) setRatio(w / h) }}
            onError={() => setFailed(true)}
          />
        </button>
      )}
      <figcaption>
        <span title={name}>{name}</span>
        <RemoveButton item={item} onRemove={onRemove} />
      </figcaption>
    </figure>
  )
}

function ImageShelf({ items, onRemove, tempoId }) {
  const [openId, setOpenId] = useState(null)
  const index = items.findIndex((m) => m.id === openId)

  return (
    <>
      <div className="media-images">
        {items.map((m) => <Shot key={m.id} item={m} tempoId={tempoId} onOpen={() => setOpenId(m.id)} onRemove={onRemove} />)}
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

function VideoShelf({ items, onRemove, tempoId }) {
  return items.map((m) => (
    <figure key={m.id} className="media-video">
      <Video item={m} tempoId={tempoId} />
      <figcaption>
        <span>{nameOf(m, 'Video')}</span>
        <RemoveButton item={m} onRemove={onRemove} />
      </figcaption>
    </figure>
  ))
}

function SoundShelf({ items, onRemove, tempoId }) {
  return items.map((m) => (
    <div key={m.id} className="media-row media-sound">
      <span className="media-name">{nameOf(m, 'Sound')}</span>
      <RemoveButton item={m} onRemove={onRemove} />
      <audio src={srcOf(m, tempoId)} controls preload="metadata" aria-label={nameOf(m, 'Sound')} />
    </div>
  ))
}

function FileShelf({ items, onRemove, tempoId }) {
  return items.map((m) => {
    const ext = /\.([a-z0-9]{1,5})$/i.exec(m.fileName || m.title || '')?.[1] || 'file'
    return (
      <div key={m.id} className="media-row">
        <a href={srcOf(m, tempoId)} target="_blank" rel="noreferrer" className="media-file">
          <b className="media-ext" aria-hidden>{ext}</b>
          <span className="media-name">{nameOf(m, 'File')}<small>{sizeLabel(m.sizeBytes)}</small></span>
          <ExternalLink size={16} aria-hidden />
        </a>
        <RemoveButton item={m} onRemove={onRemove} />
      </div>
    )
  })
}

const SHELVES = { image: ImageShelf, video: VideoShelf, audio: SoundShelf, file: FileShelf }

/** Choose a file or drop one. `onAdd` answers false when the upload did not go through. */
function UploadForm({ onAdd }) {
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [over, setOver] = useState(false)

  const add = async (file) => {
    if (!file || busy) return
    const checked = validateAnyUploadFile(file)
    if (!checked.ok) {
      setErr(checked.error)
      return
    }
    setErr('')
    setBusy(true)
    const saved = await onAdd({ kind: checked.kind, file, title: file.name })
    setBusy(false)
    if (saved === false) setErr(`${file.name} was not uploaded. Try again.`)
  }

  return (
    <div className="media-add">
      <label
        className={over ? 'over' : ''}
        aria-busy={busy || undefined}
        onDragOver={(e) => { e.preventDefault(); setOver(true) }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); add(e.dataTransfer.files?.[0]) }}
      >
        <Paperclip size={18} aria-hidden />
        <span><b>{busy ? 'Uploading…' : 'Add an attachment'}</b> Image, video, sound or document, up to {Math.floor(MAX_UPLOAD_BYTES / (1024 * 1024))} MB</span>
        <input
          type="file"
          className="sr-only"
          accept={UPLOAD_ACCEPT}
          disabled={busy}
          onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ''; add(file) }}
          aria-label="Add an attachment"
        />
      </label>
      {err && <p className="media-error" role="alert">{err}</p>}
    </div>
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

/** A tempo's attachments: pictures first and large, then video, sound and files. */
export default function MediaGallery({ items = [], mode = 'view', onAdd, onRemove, tempoId = '' }) {
  const editing = mode === 'edit'
  if (!editing && !items?.length) return null

  return (
    <div className="media-board">
      {Object.entries(SHELVES).map(([kind, Shelf]) => {
        const list = (items || []).filter((m) => m.kind === kind)
        return list.length > 0 && <Shelf key={kind} items={list} onRemove={onRemove} tempoId={tempoId} />
      })}
      {editing && <UploadForm onAdd={onAdd} />}
    </div>
  )
}
