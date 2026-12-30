/**
 * Tempo customize: which tabs, fields and extra components a tempo shows, chosen by its tags.
 * Stored by mdg-tempo-svc. A field's text is also kept in this browser until the service has it, so it survives a failed save.
 *
 * custom: { id, name, tags: [], tabs: [{ id, on }], fields: [{ id, name, type, value }], parts: [] }
 * `fields` is the order inside the Content tab. `content` and `attachments` in it are the built-in ones.
 * The `content` field is tempo.content and is never stored here.
 */
import { useMemo, useSyncExternalStore } from 'react'
import { normalizeTag } from './tagSuggest.js'
import { createCustom, getCustoms, patchFieldValues, putCustom, removeCustom, tempoApiEnabled } from './tempoApi.js'

export const TABS = [
  ['content', 'Content'],
  ['examples', 'Examples'],
  ['review', 'Review'],
  ['reminder', 'Reminder'],
]
export const TAB_LABEL = Object.fromEntries(TABS)

export const FIELD_TYPES = [
  ['text', 'Text'],
  ['markdown', 'Rich text'],
  ['number', 'Number'],
  ['date', 'Date'],
  ['link', 'Link'],
  ['drawing', 'Handwriting'],
]

export const CONTENT_ID = 'content'
export const contentField = () => ({ id: CONTENT_ID, name: 'Content', type: 'markdown', value: '' })
export const ATTACHMENTS_ID = 'attachments'
export const attachmentsField = () => ({ id: ATTACHMENTS_ID, name: 'Attachments', type: 'attachments', value: '' })
export const BUILT_IN = [contentField(), attachmentsField()]
const allTabs = () => TABS.map(([id]) => ({ id, on: true }))

/** What a tempo without a matching customization shows. */
export const STANDARD = { id: null, name: '', tags: [], tabs: allTabs(), fields: BUILT_IN, parts: [] }

// The service gives these to every user. Here they are for the time before it answers.
const PRESETS = [{
  id: 'english-vocabulary',
  name: 'English vocabulary',
  tags: ['english', 'vocabulary'],
  tabs: allTabs(),
  fields: BUILT_IN,
  parts: ['speak-word', 'speak-examples'],
}]

// Tags are typed by hand, and this spelling is in use.
const SAME_TAG = { vocabolary: 'vocabulary' }
const tagKey = (tag) => { const name = normalizeTag(tag); return SAME_TAG[name] || name }

// ---- storage ----

/** values: texts by tempo and field, with those not saved yet. unsaved: only these. problems: why, by tempo. */
const fresh = () => ({ customs: PRESETS, failed: false, values: {}, unsaved: {}, problems: {} })
const listeners = new Set()
let user = null
let data = fresh()

function update(patch) {
  data = { ...data, ...patch }
  listeners.forEach((tell) => tell())
}

const list = (x) => (Array.isArray(x) ? x : [])
const without = (map, id) => { const { [id]: _gone, ...rest } = map; return rest }

/** Whatever is stored, the screens get a complete customization. */
function clean(raw) {
  const tabs = list(raw.tabs).filter((t) => TAB_LABEL[t?.id])
  for (const [id] of TABS) if (!tabs.some((t) => t.id === id)) tabs.push({ id, on: true })
  return {
    id: String(raw.id),
    name: String(raw.name || ''),
    tags: list(raw.tags).map(normalizeTag).filter(Boolean),
    tabs: tabs.map((t) => ({ id: t.id, on: t.id === 'content' || t.on !== false })),
    fields: list(raw.fields).filter((f) => f?.id).map((f) => ({
      id: String(f.id),
      name: String(f.name || ''),
      type: f.id === ATTACHMENTS_ID ? 'attachments' : FIELD_TYPES.some(([id]) => id === f.type) ? f.type : 'text',
      value: String(f.value ?? ''),
    })),
    parts: list(raw.parts).map(String),
  }
}

/** Load the customizations of the signed-in user, and send what an earlier visit could not save. */
export async function openCustoms(userId) {
  user = userId || null
  update(fresh())
  if (!user || !tempoApiEnabled()) return
  update({ unsaved: readUnsaved() })
  await loadCustoms()
  sendAll()
}

export async function loadCustoms() {
  const owner = user
  try {
    let answer = await getCustoms()
    if (owner === user && await moveOldStorage(owner, list(answer?.customs).map(clean))) answer = await getCustoms()
    if (owner === user) update({ customs: list(answer?.customs).map(clean), failed: false })
  } catch (err) {
    console.error('load customs failed', err)
    if (owner === user) update({ failed: true })
  }
}

/** Before the service had an API, everything was in this browser. Moves it there once; true if customizations changed. */
async function moveOldStorage(owner, stored) {
  const oldKey = `mitdo-tempo-customs-v1:${owner}`
  let old = null
  try { old = JSON.parse(localStorage.getItem(oldKey)) } catch { /* unreadable: nothing to move */ }
  if (!old) return false
  const same = (a, b) => JSON.stringify(clean(a)) === JSON.stringify(clean(b))
  const customs = list(old.customs).filter((c) => c?.id).map(clean)
  let changed = false
  // First, so that its tags are free again.
  for (const preset of PRESETS) {
    const there = stored.find((c) => c.id === preset.id)
    if (there && same(there, preset) && !customs.some((c) => c.id === preset.id)) {
      await removeCustom(preset.id)
      changed = true
    }
  }
  for (const custom of customs) {
    const there = stored.find((c) => c.id === custom.id)
    const preset = PRESETS.find((c) => c.id === custom.id)
    // What the service has wins, unless that is only the preset.
    if (there ? !preset || !same(there, preset) || same(there, custom) : preset) continue
    try {
      await (there ? putCustom(custom) : createCustom(custom))
      changed = true
    } catch (err) {
      if (err.status !== 400 && err.code !== 'tags_clash') throw err
      console.error('customization not moved', custom, err)
    }
  }
  if (owner !== user) return false
  let kept = true
  for (const [id, values] of Object.entries(old.values || {})) {
    if (Object.keys(values || {}).length) kept = keep(id, { ...values, ...data.unsaved[id] }) && kept
  }
  if (kept) localStorage.removeItem(oldKey)
  return changed
}

const subscribe = (tell) => { listeners.add(tell); return () => listeners.delete(tell) }
const newId = (prefix) => `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

export const useCustoms = () => useSyncExternalStore(subscribe, () => data.customs)
export const useCustomsFailed = () => useSyncExternalStore(subscribe, () => data.failed)

export const newCustom = () => ({ ...STANDARD, id: newId('c'), tabs: allTabs() })

/** Create it, or update the one with the same id. Throws if it could not be saved. */
export async function saveCustom(custom) {
  const known = data.customs.some((c) => c.id === custom.id)
  let saved = custom
  if (tempoApiEnabled()) {
    saved = clean(await (known ? putCustom(custom) : createCustom(custom).catch((err) => {
      // An earlier try got through, but its answer did not.
      if (err.code === 'conflict') return putCustom(custom)
      throw err
    })))
  }
  update({ customs: known ? data.customs.map((c) => (c.id === saved.id ? saved : c)) : [...data.customs, saved] })
}

/** The text saved in its fields stays, so nothing written on a tempo is lost with a customization. */
export async function deleteCustom(id) {
  if (tempoApiEnabled()) await removeCustom(id).catch((err) => { if (err.status !== 404) throw err })
  update({ customs: data.customs.filter((l) => l.id !== id) })
}

export const newField = (type) => ({ id: newId('f'), name: '', type, value: '' })

// ---- the texts of a tempo's fields ----

const unsavedKey = (id = '') => `mitdo-tempo-unsaved-v1:${user}:${id}`

function readUnsaved() {
  const found = {}
  try {
    for (const key of Object.keys(localStorage).filter((k) => k.startsWith(unsavedKey()))) {
      const values = JSON.parse(localStorage.getItem(key))
      if (values && typeof values === 'object') found[key.slice(unsavedKey().length)] = values
    }
  } catch (err) {
    console.error('read unsaved fields failed', err)
  }
  return found
}

/** Remember texts the service does not have yet; none forgets them. False if this browser has no room. */
function keep(id, values) {
  const any = Object.keys(values).length > 0
  update({ unsaved: any ? { ...data.unsaved, [id]: values } : without(data.unsaved, id) })
  try {
    if (any) localStorage.setItem(unsavedKey(id), JSON.stringify(values))
    else localStorage.removeItem(unsavedKey(id))
    return true
  } catch (err) {
    console.error('keep unsaved fields failed', err)
    return false
  }
}

const sending = new Map()

/** Send the unsaved texts of a tempo, one request at a time so an older text never replaces a newer one. */
export function sendFieldValues(id) {
  if (!sending.has(id)) sending.set(id, send(id))
  return sending.get(id)
}

async function send(id) {
  const owner = user
  await null // so that `sending` has it before it can end
  while (owner === user && data.unsaved[id]) {
    const sent = data.unsaved[id]
    let problem = null
    try {
      await patchFieldValues(id, sent)
    } catch (err) {
      console.error('save fields failed', err)
      // A tempo that is gone needs no text.
      if (err.status !== 404) problem = err.status ? err.message : 'No connection to the garden.'
    }
    if (owner !== user) break
    update({ problems: problem ? { ...data.problems, [id]: problem } : without(data.problems, id) })
    if (problem) break
    keep(id, Object.fromEntries(Object.entries(data.unsaved[id] || {}).filter(([field, text]) => text !== sent[field])))
  }
  sending.delete(id)
}

const sendAll = () => Object.keys(data.unsaved).forEach(sendFieldValues)
if (typeof window !== 'undefined') window.addEventListener('online', sendAll)

const NO_VALUES = {}
export const useFieldValues = (tempoId) => useSyncExternalStore(subscribe, () => data.values[tempoId] || NO_VALUES)
/** Why the last texts of this tempo are not saved, or undefined. */
export const useSaveProblem = (tempoId) => useSyncExternalStore(subscribe, () => data.problems[tempoId])

export function setFieldValues(tempoId, patch) {
  if (!Object.keys(patch).length) return
  update({ values: { ...data.values, [tempoId]: { ...data.values[tempoId], ...patch } } })
  if (!tempoApiEnabled()) return
  keep(tempoId, { ...data.unsaved[tempoId], ...patch })
  sendFieldValues(tempoId)
}

/** Take the field texts from the service's answer. */
export function receiveFieldValues(tempo) {
  update({ values: { ...data.values, [tempo.id]: { ...tempo.fieldValues, ...data.unsaved[tempo.id] } } })
  return tempo
}

/** Load a tempo with its field texts, after those on their way have arrived. */
export async function loadWithFields(id, load) {
  await sending.get(id)
  return receiveFieldValues(await load(id))
}

export function dropFieldValues(tempoId) {
  keep(tempoId, {})
  update({ values: without(data.values, tempoId), problems: without(data.problems, tempoId) })
}

export const isInk = (value) => String(value || '').startsWith('{"ink":')

/** A field's text. If its type was changed between handwriting and text, the old value is kept but not shown. */
export function valueFor(field, value) {
  return isInk(value) === (field.type === 'drawing') ? value ?? '' : ''
}

// ---- choosing ----

/**
 * The customization whose tags are all on the tempo, which may have other tags too.
 * If several fit, the one with more tags wins, then the older one.
 */
export function customFor(customs, tags) {
  const have = new Set((tags || []).map(tagKey))
  let best = null
  for (const custom of customs) {
    if (!custom.tags.length || !custom.tags.every((tag) => have.has(tagKey(tag)))) continue
    if (!best || custom.tags.length > best.tags.length) best = custom
  }
  return best || STANDARD
}

export function useCustomFor(tags) {
  const customs = useCustoms()
  return useMemo(() => customFor(customs, tags), [customs, tags])
}

/**
 * One customization cannot have all tags of another, whichever was there first. The service refuses it too.
 * Returns what to change, or '' if the tags are fine.
 */
export function tagsProblem(customs, { id, tags }) {
  if (!tags.length) return ''
  const hasAll = (many, few) => few.every((tag) => many.some((other) => tagKey(other) === tagKey(tag)))
  for (const other of customs) {
    if (other.id === id || !other.tags.length) continue
    const name = `“${customName(other)}” (${other.tags.join(' + ')})`
    const inOther = hasAll(other.tags, tags)
    const inThis = hasAll(tags, other.tags)
    if (inOther && inThis) return `${name} already has these tags. Use at least one other tag here.`
    if (inThis) return `These are all the tags of ${name} and more. Remove one that it has.`
    if (inOther) return `${name} already has all of these tags. Add one that it does not have.`
  }
  return ''
}

export const shownTabs = (custom) => custom.tabs.filter((t) => t.on).map((t) => [t.id, TAB_LABEL[t.id]])
export const tabShown = (custom, id) => custom.tabs.some((t) => t.id === id && t.on)

/** Text and files a tempo already has still show, even if its customization leaves them out. */
export function shownFields(custom, { content, media } = {}) {
  const lost = BUILT_IN.filter((f) => (
    !custom.fields.some((x) => x.id === f.id) && (f.id === CONTENT_ID ? content?.trim() : media?.length)
  ))
  return lost.length ? [...custom.fields, ...lost] : custom.fields
}

export const attachmentsName = (custom) => fieldName(custom.fields.find((f) => f.id === ATTACHMENTS_ID) || attachmentsField())

export const customName = (custom) => custom.name.trim() || custom.tags.join(' + ') || 'Untitled'

export const fieldName = (field) => field.name.trim() || 'Untitled'
