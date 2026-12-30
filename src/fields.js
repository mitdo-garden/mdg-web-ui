/**
 * The rules of Tempo customize: which customization a tempo uses, and which text belongs in which field.
 * No storage and no React here. Customizations are always oldest first.
 */
import { normalizeTag } from './tagSuggest.js'

export const CONTENT_ID = 'content'
export const ATTACHMENTS_ID = 'attachments'
const isBuiltIn = (id) => id === CONTENT_ID || id === ATTACHMENTS_ID

// ---- the customization of a tempo ----

// Tags are typed by hand, and this spelling is in use. mdg-tempo-svc has the same list.
const SAME_TAG = { vocabolary: 'vocabulary' }
const tagKey = (tag) => { const name = normalizeTag(tag); return SAME_TAG[name] || name }

/** Those whose tags are all on the tempo, which may have other tags too. */
export function fittingCustoms(customs, tags) {
  const have = new Set((tags || []).map(tagKey))
  return customs.filter((custom) => custom.tags.length && custom.tags.every((tag) => have.has(tagKey(tag))))
}

/**
 * The chosen one while it fits, or else the one with the most tags, then the oldest. Null is the standard popup.
 * mdg-tempo-svc has the same rule, to know what cannot be deleted.
 */
export function usedCustom(customs, { tags, customId } = {}) {
  const fitting = fittingCustoms(customs, tags)
  return fitting.find((c) => c.id === customId)
    || fitting.reduce((best, c) => (!best || c.tags.length > best.tags.length ? c : best), null)
}

/** The choice to save with new tags: a tempo keeps the customization it has for as long as that fits. */
export function choiceFor(customs, tempo, nextTags) {
  const before = usedCustom(customs, tempo)
  return usedCustom(customs, { tags: nextTags, customId: before?.id })?.id || ''
}

// ---- the same field in several customizations ----

const nameKey = (field) => { const name = normalizeTag(field.name); return name && `${field.type}:${name}` }

/** Fields with the same name and type are the same field. '' for one without a name; the built-in ones match by id. */
export const fieldKey = (field) => (isBuiltIn(field.id) ? '' : nameKey(field))

/** Every field a tempo can have text for: those of the customizations, then those they had before. */
export function knownFields(customs, past = []) {
  const known = customs.flatMap((c) => c.fields).filter((f) => !isBuiltIn(f.id))
  const ids = new Set(known.map((f) => f.id))
  return [...known, ...past.filter((f) => !isBuiltIn(f.id) && !ids.has(f.id))]
}

export const isInk = (text) => String(text || '').startsWith('{"ink":')
const readable = (field, text) => !text || isInk(text) === (field.type === 'drawing')

/**
 * The id under which the text of this field is stored on a tempo: its own, or that of the same field elsewhere.
 * `has` tells a text from none; a new tempo also counts a field that was emptied by hand.
 */
export function placeOf(field, values, known, has = Boolean) {
  const ok = (id) => has(values[id]) && readable(field, values[id])
  if (ok(field.id)) return field.id
  const key = fieldKey(field)
  return (key && known.find((f) => f.id !== field.id && fieldKey(f) === key && ok(f.id))?.id) || null
}

export const textOf = (field, values, known) => values[placeOf(field, values, known)] ?? ''

/** What to store for a new text: under the field's own id, and no longer where it was. So there is one text for both. */
export function changeText(field, text, values, known, has = Boolean) {
  const place = placeOf(field, values, known, has)
  return place && place !== field.id ? { [field.id]: text, [place]: '' } : { [field.id]: text }
}

/** Labels of the texts a tempo has that these fields do not show. */
export function hiddenTexts(fields, values, known) {
  const own = fields.filter((f) => !isBuiltIn(f.id))
  const shown = new Map(own.map((f) => [placeOf(f, values, known), fieldKey(f)]))
  const texts = new Map(own.map((f) => [fieldKey(f), textOf(f, values, known)]))
  const labels = Object.entries(values).filter(([id, text]) => text && !isBuiltIn(id) && !shown.has(id)).map(([id, text]) => {
    const field = known.find((f) => f.id === id)
    if (!field?.name.trim()) return 'a field without a name'
    const key = fieldKey(field)
    if (key && texts.get(key) === text) return ''
    return `${key && texts.has(key) ? 'another ' : ''}“${field.name.trim()}”`
  })
  return [...new Set(labels.filter(Boolean))]
}

// ---- saving a customization ----

const WRITTEN = ['text', 'markdown', 'link']
const keepsText = (a, b) => a === b || (WRITTEN.includes(a) && WRITTEN.includes(b))

/**
 * A field whose type changed to one that cannot show its texts becomes a new field, so that nothing new is written
 * over them. They come back with the old name and type.
 */
export function renewChangedFields(custom, saved, newId) {
  const typeWas = new Map((saved?.fields || []).map((f) => [f.id, f.type]))
  return {
    ...custom,
    fields: custom.fields.map((f) => (typeWas.has(f.id) && !keepsText(typeWas.get(f.id), f.type) ? { ...f, id: newId() } : f)),
  }
}

/** The fields that `saved` had and `next` (or nothing) has no more. */
export const lostFields = (saved, next) => (saved?.fields || [])
  .filter((f) => !isBuiltIn(f.id) && !next?.fields.some((x) => x.id === f.id))
  .map(({ id, name, type }) => ({ id, name, type }))

/** The name that two fields of one customization share, with the same type. Null if there is none. */
export function repeatedField(custom) {
  const seen = new Set()
  for (const field of custom.fields) {
    const key = nameKey(field)
    if (key && seen.has(key)) return field
    seen.add(key)
  }
  return null
}
