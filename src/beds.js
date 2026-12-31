/**
 * Garden layout, worked out in the browser from tags. Nothing here is stored:
 * a bed is only a tag, or a combination of tags, that several loaded tempos share.
 */
import { ANIMALS } from './animals3d.js'
import { KINDS, SPECIES } from './components/Plant.jsx'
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

function speciesFor(key, keep = true) {
  if (planted.has(key)) return planted.get(key)
  const uses = (kind) => [...planted.values()].filter((k) => k === kind).length
  const start = hash(key) % SPECIES.length
  const pick = SPECIES
    .map((_, i) => SPECIES[(start + i) % SPECIES.length])
    .reduce((best, kind) => (uses(kind) < uses(best) ? kind : best))
  if (!keep) return pick
  planted.set(key, pick)
  try {
    localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(planted)))
  } catch { /* the flower still holds for this visit */ }
  return pick
}

// What a tempo was given apart from its topic's own plant: a plant or an animal, kept on this device.
const GIVEN = 'mitdo-garden-animals' // the first version kept only animals here
const given = new Map()
try {
  for (const [id, kind] of Object.entries(JSON.parse(localStorage.getItem(GIVEN) || '{}'))) if (KINDS.includes(kind)) given.set(id, kind)
} catch { /* nothing given yet */ }

function saveGiven() {
  try {
    localStorage.setItem(GIVEN, JSON.stringify(Object.fromEntries(given)))
  } catch { /* it still holds for this visit */ }
}

const countKinds = (kinds) => {
  const uses = Object.fromEntries(KINDS.map((kind) => [kind, 0]))
  for (const kind of kinds) uses[kind] += 1
  return uses
}
const leastUsed = (pool, uses) => pool.reduce((best, kind) => (uses[kind] < uses[best] ? kind : best))

// A bed with more plants than this is split by the other tags its tempos carry.
const CROWDED = 24
// Fewer than this is not worth a bed of its own.
const SMALLEST = 3

function countTags(tempos) {
  const counts = new Map()
  for (const t of tempos) {
    for (const tag of new Set(t.tags || [])) counts.set(tag, (counts.get(tag) || 0) + 1)
  }
  return counts
}

const mostShared = (tags, counts) => [...tags].sort((a, b) => counts.get(b) - counts.get(a) || a.localeCompare(b))[0]

/**
 * Split a crowded bed into tag combinations ("aws + ecs"), again and again while
 * a part is still crowded. Tempos without a useful second tag stay in the plain bed.
 */
function splitBed(tempos, path) {
  if (tempos.length <= CROWDED) return [{ path, tempos }]
  const counts = countTags(tempos)
  // A tag that every tempo here carries separates nothing.
  const useful = (tag) => !path.includes(tag) && counts.get(tag) >= SMALLEST && counts.get(tag) < tempos.length
  const parts = new Map()
  const rest = []
  for (const t of tempos) {
    const next = mostShared((t.tags || []).filter(useful), counts)
    if (!next) rest.push(t)
    else if (parts.has(next)) parts.get(next).push(t)
    else parts.set(next, [t])
  }
  const beds = []
  for (const [tag, part] of parts) {
    if (part.length < SMALLEST) rest.push(...part)
    else beds.push(...splitBed(part, [...path, tag]))
  }
  if (rest.length) beds.push({ path, tempos: rest })
  return beds.sort((a, b) => b.tempos.length - a.tempos.length || a.path.join().localeCompare(b.path.join()))
}

/**
 * Each tempo goes to its most shared tag. Tags used once share the mixed border.
 * Beds split from one topic keep its `tag`, and so its flower, and stand together.
 */
export function groupBeds(tempos = []) {
  const counts = countTags(tempos)
  const groups = new Map()
  for (const t of tempos) {
    const best = mostShared(t.tags || [], counts)
    const key = !best ? 'untagged' : counts.get(best) > 1 ? `tag:${best}` : 'mixed'
    if (!groups.has(key)) {
      groups.set(key, { key, tag: key.startsWith('tag:') ? best : null, name: key === 'mixed' ? MIXED : best || UNTAGGED, tempos: [] })
    }
    groups.get(key).tempos.push(t)
  }
  const rank = (bed) => (bed.tag ? 0 : bed.key === 'mixed' ? 1 : 2)
  return [...groups.values()]
    .sort((a, b) => rank(a) - rank(b) || b.tempos.length - a.tempos.length || a.name.localeCompare(b.name))
    .flatMap((bed) => (!bed.tag ? [bed] : splitBed(bed.tempos, [bed.tag]).map(({ path, tempos: part }) => ({
      key: `tag:${path.join('+')}`, tag: bed.tag, name: path.join(' + '), tempos: part,
    }))))
    .map((bed) => ({ ...bed, due: bed.tempos.filter(isDue).length }))
}

/**
 * Of 7 tempos in a topic, about 2 are its own plant, 3 another plant and 2 an animal. Without a topic, 5 are any plant.
 * The id decides, so it never changes.
 */
function shareOf(bed, tempo) {
  const slot = hash(`${tempo.id}*`) % 7
  return slot > 4 ? ANIMALS : slot < 2 && bed?.tag ? null : SPECIES
}

/**
 * Plant or animal for one tempo.
 * Pass `keep` false for a draft, so a tag that is never planted claims no plant.
 */
export function flowerOf(bed, tempo, keep = true) {
  const id = String(tempo.id)
  if (given.has(id)) return given.get(id)
  const pool = shareOf(bed, tempo)
  if (!pool) return speciesFor(bed.tag, keep)
  const kind = leastUsed(pool, countKinds([...given.values(), ...planted.values()]))
  if (keep) { given.set(id, kind); saveGiven() }
  return kind
}

/**
 * Makes sure that every plant grows somewhere in the garden, and every animal lives there, as soon as there are as many
 * tempos for them as kinds. New tempos take what the garden has least of. If a kind is still missing, for example
 * after a delete, one tempo of the most common kind changes. The best known come first, because sprouts look alike.
 * `beds` must be the whole garden: a filtered view would seem to miss kinds.
 */
export function shareKinds(beds) {
  const all = beds.flatMap((bed) => bed.tempos.map((t) => {
    const id = String(t.id)
    const pool = given.has(id) ? (ANIMALS.includes(given.get(id)) ? ANIMALS : SPECIES) : shareOf(bed, t)
    return { id, pool: pool || SPECIES, own: !pool, sure: t.confidence || 0, kind: given.get(id) || (pool ? null : speciesFor(bed.tag)) }
  })).sort((a, b) => b.sure - a.sure || (a.id < b.id ? -1 : 1))
  const uses = countKinds(all.filter((t) => t.kind).map((t) => t.kind))
  let changed = false
  const give = (t, kind) => {
    if (t.kind) uses[t.kind] -= 1
    uses[kind] += 1
    t.kind = kind
    given.set(t.id, kind)
    changed = true
  }
  for (const t of all) if (!t.kind) give(t, leastUsed(t.pool, uses))
  for (const pool of [SPECIES, ANIMALS]) {
    for (const missing of pool.filter((kind) => !uses[kind])) {
      const most = pool.reduce((best, kind) => (uses[kind] > uses[best] ? kind : best))
      if (uses[most] < 2) break // fewer tempos than kinds
      const those = all.filter((t) => t.kind === most)
      give(those.find((t) => !t.own) || those[0], missing)
    }
  }
  if (changed) saveGiven()
}
