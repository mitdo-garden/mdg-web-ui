/**
 * The rules of Tempo customize: which customization a tempo uses, and which text belongs in which field.
 * No storage and no React here. Customizations are always oldest first.
 */
import { normalizeTag } from './tagSuggest.js'

// The types of the two fields every tempo has. All others are known by their name.
export const CONTENT = 'content'
export const ATTACHMENTS = 'attachments'
export const isBuiltIn = (field) => field.type === CONTENT || field.type === ATTACHMENTS

// ---- the customization of a tempo ----

// Tags are typed by hand, and this spelling is in use.
const SAME_TAG = { vocabolary: 'vocabulary' }
const tagKey = (tag) => { const name = normalizeTag(tag); return SAME_TAG[name] || name }

/** Those whose tags are all on the tempo, which may have other tags too. */
export function fittingCustoms(customs, tags) {
  const have = new Set((tags || []).map(tagKey))
  return customs.filter((custom) => custom.tags.length && custom.tags.every((tag) => have.has(tagKey(tag))))
}

/**
 * The chosen one while it fits, or else the one with the most tags, then the oldest. Null is the standard popup.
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

/** Do new tags bring a choice to make: do several fit now, where before there was none to choose or the used one is out? */
export function bringsChoice(customs, tempo, nextTags) {
  const next = fittingCustoms(customs, nextTags)
  const used = usedCustom(customs, tempo)
  return next.length > 1 && (fittingCustoms(customs, tempo.tags).length < 2 || !next.includes(used))
}

// ---- the texts of a tempo's fields ----

/**
 * What a field is known by, and where a tempo keeps its text: its name, without regard to capitals and spaces.
 * Names are in small letters here, so the built-in fields, in capitals, are never mixed up with them.
 */
export const fieldKey = (field) => (isBuiltIn(field) ? field.type.toUpperCase() : normalizeTag(field.name))

export const isInk = (text) => String(text || '').startsWith('{"ink":')

/** Handwriting is never shown as text, nor text as handwriting: such a field is empty until something is written. */
export function textOf(field, values) {
  const text = values[fieldKey(field)] ?? ''
  return isInk(text) === (field.type === 'drawing') ? text : ''
}

/** Names of the texts a tempo has that these fields do not show, as written in a customization if there is one. */
export function hiddenTexts(fields, values, customs) {
  const shown = new Set(fields.map(fieldKey))
  const known = customs.flatMap((c) => c.fields)
  return Object.keys(values).filter((key) => values[key] && !shown.has(key))
    .map((key) => `“${known.find((f) => fieldKey(f) === key)?.name.trim() || key}”`)
}

// ---- saving a customization ----

/** Why the fields cannot be saved like this, or ''. */
export function fieldProblem(fields) {
  const seen = new Set()
  for (const { name } of fields) {
    const key = normalizeTag(name)
    if (!key) return 'Give every field a name.'
    if (seen.has(key)) return `Two fields are named “${name.trim()}”. Rename or remove one.`
    seen.add(key)
  }
  return ''
}
