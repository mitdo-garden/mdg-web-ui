/**
 * Tempo customize: which tabs, fields and extra components a tempo shows, chosen by its tags.
 * The rules are in fields.js; here they are stored, by mdg-tempo-svc. A field's text is also kept in this browser until
 * the service has it, so it survives a failed save.
 *
 * custom: { id, name, tags: [], tabs: [{ id, on }], fields: [{ name, type, value }], parts: [] }
 * `id` is a UUID, made by the service. A field has none: its name says which one it is.
 * `fields` is the order inside the Content tab. Those of type `content` and `attachments` are the built-in ones.
 * The text of the `content` field is tempo.content and is never stored here.
 */
import { useMemo, useSyncExternalStore } from 'react'
import { ATTACHMENTS, CONTENT, fieldKey, usedCustom } from './fields.js'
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

export const contentField = () => ({ name: 'Content', type: CONTENT, value: '' })
export const attachmentsField = () => ({ name: 'Attachments', type: ATTACHMENTS, value: '' })
export const BUILT_IN = [contentField(), attachmentsField()]
const allTabs = () => TABS.map(([id]) => ({ id, on: true }))

/** What a tempo without a matching customization shows. */
export const STANDARD = { id: null, name: '', tags: [], tabs: allTabs(), fields: BUILT_IN, parts: [] }

// The service gives these to every user, with an id for each. Here they are for the time before it answers.
const PRESETS = [{
  id: '',
  name: 'English vocabulary',
  tags: ['english', 'vocabulary'],
  tabs: allTabs(),
  fields: BUILT_IN,
  parts: ['speak-word', 'speak-examples'],
}]

// ---- storage ----

/**
 * customs: oldest first.
 * values: texts by tempo and field name, with those not saved yet. unsaved: only these. problems: why, by tempo.
 */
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
    fields: list(raw.fields).map((f) => ({
      name: String(f.name || ''),
      type: [CONTENT, ATTACHMENTS].includes(f.type) || FIELD_TYPES.some(([id]) => id === f.type) ? f.type : 'text',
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
    const answer = await getCustoms()
    if (owner !== user) return
    update({ customs: list(answer?.customs).map(clean), failed: false })
  } catch (err) {
    console.error('load customs failed', err)
    if (owner === user) update({ failed: true })
  }
}

const subscribe = (tell) => { listeners.add(tell); return () => listeners.delete(tell) }

export const useCustoms = () => useSyncExternalStore(subscribe, () => data.customs)
export const useCustomsFailed = () => useSyncExternalStore(subscribe, () => data.failed)

export const newCustom = () => ({ ...STANDARD, id: '', tabs: allTabs() })

/** Create it, or update it if it has an id. The service makes the id. Throws if it could not be saved. */
export async function saveCustom(draft) {
  const { id, ...rest } = clean(draft)
  let saved = { ...rest, id: id || `local${Date.now()}` }
  if (tempoApiEnabled()) saved = clean(await (id ? putCustom(saved) : createCustom(rest)))
  update({ customs: id ? data.customs.map((c) => (c.id === id ? saved : c)) : [...data.customs, saved] })
}

/** Throws if it is still saved on a tempo. Texts that tempos have in its fields stay on them. */
export async function deleteCustom(id) {
  if (tempoApiEnabled()) await removeCustom(id).catch((err) => { if (err.status !== 404) throw err })
  update({ customs: data.customs.filter((c) => c.id !== id) })
}

export const newField = (type) => ({ name: '', type, value: '' })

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
if (typeof window !== 'undefined') {
  window.addEventListener('online', () => {
    if (data.failed) loadCustoms()
    sendAll()
  })
}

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

export const saveFieldText = (tempoId, field, text) => setFieldValues(tempoId, { [fieldKey(field)]: text })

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

// ---- choosing ----

export const customFor = (customs, tempo) => usedCustom(customs, tempo) || STANDARD

export function useCustomFor(tags, customId) {
  const customs = useCustoms()
  return useMemo(() => customFor(customs, { tags, customId }), [customs, tags, customId])
}

export const shownTabs = (custom) => custom.tabs.filter((t) => t.on).map((t) => [t.id, TAB_LABEL[t.id]])
export const tabShown = (custom, id) => custom.tabs.some((t) => t.id === id && t.on)

/** Text and files a tempo already has still show, even if its customization leaves them out. */
export function shownFields(custom, { content, media } = {}) {
  const lost = BUILT_IN.filter((f) => (
    !custom.fields.some((x) => x.type === f.type) && (f.type === CONTENT ? content?.trim() : media?.length)
  ))
  return lost.length ? [...custom.fields, ...lost] : custom.fields
}

export const attachmentsName = (custom) => fieldName(custom.fields.find((f) => f.type === ATTACHMENTS) || attachmentsField())

export const customName = (custom) => custom.name.trim() || custom.tags.join(' + ') || 'Untitled'

export const fieldName = (field) => field.name.trim() || 'Untitled'
