/**
 * Garden layout, worked out in the browser from tags. Nothing here is stored:
 * a bed is only a tag that several loaded tempos share.
 */
import { SPECIES } from './components/Plant.jsx'
import { DAY, isDue, rel } from './lib.js'

export const MIXED = 'Mixed border'
export const UNTAGGED = 'Open ground'

/** 0 fresh, 1 due, 2 overdue by more than a day. */
export const thirstOf = (t) => (!isDue(t) ? 0 : Date.now() - t.due > DAY ? 2 : 1)
export const waterLabel = (t) => (isDue(t) ? `Due ${rel(t.due)}` : `Water ${rel(t.due)}`)

export function hash(text) {
  let h = 2166136261
  for (const ch of String(text)) h = Math.imul(h ^ ch.codePointAt(0), 16777619)
  // Final mix: without it, similar ids land on similar values.
  h = Math.imul(h ^ (h >>> 15), 2246822507)
  return (h ^ (h >>> 13)) >>> 0
}

// A topic keeps its flower between visits on this device. New topics take the
// least used flower, so neighbouring beds look different.
const KEY = 'mitdo-garden-flowers'
const planted = new Map()
try {
  for (const [key, kind] of Object.entries(JSON.parse(localStorage.getItem(KEY) || '{}'))) {
    if (SPECIES.includes(kind)) planted.set(key, kind)
  }
} catch { /* start with an empty garden plan */ }

function speciesFor(key) {
  if (planted.has(key)) return planted.get(key)
  const uses = (kind) => [...planted.values()].filter((k) => k === kind).length
  const start = hash(key) % SPECIES.length
  const pick = SPECIES
    .map((_, i) => SPECIES[(start + i) % SPECIES.length])
    .reduce((best, kind) => (uses(kind) < uses(best) ? kind : best))
  planted.set(key, pick)
  try {
    localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(planted)))
  } catch { /* the flower still holds for this visit */ }
  return pick
}

/** Each tempo goes to its most shared tag. Tags used once share the mixed border. */
export function groupBeds(tempos = []) {
  const counts = new Map()
  for (const t of tempos) {
    for (const tag of new Set(t.tags || [])) counts.set(tag, (counts.get(tag) || 0) + 1)
  }
  const groups = new Map()
  for (const t of tempos) {
    const best = [...(t.tags || [])].sort((a, b) => counts.get(b) - counts.get(a) || a.localeCompare(b))[0]
    const key = !best ? 'untagged' : counts.get(best) > 1 ? `tag:${best}` : 'mixed'
    if (!groups.has(key)) {
      groups.set(key, { key, tag: key.startsWith('tag:') ? best : null, name: key === 'mixed' ? MIXED : best || UNTAGGED, tempos: [] })
    }
    groups.get(key).tempos.push(t)
  }
  const rank = (bed) => (bed.tag ? 0 : bed.key === 'mixed' ? 1 : 2)
  return [...groups.values()]
    .sort((a, b) => rank(a) - rank(b) || b.tempos.length - a.tempos.length || a.name.localeCompare(b.name))
    .map((bed) => ({ ...bed, due: bed.tempos.filter(isDue).length }))
}

/** Flower for one tempo. The mixed border and open ground grow a bit of everything. */
export function flowerOf(bed, tempo) {
  return bed?.tag ? speciesFor(bed.tag) : SPECIES[hash(tempo.id) % SPECIES.length]
}
