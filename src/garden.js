/**
 * Garden tempos via mdg-tempo-svc: create, update, delete, and load one in full.
 */

import {
  apiTempoToStore,
  createTempo,
  deleteTempo,
  getTempo,
  patchTempo,
  putTags,
  putTempoCustom,
  tempoApiEnabled,
} from './tempoApi.js'
import { dropFieldValues, loadWithFields, receiveFieldValues } from './customs.js'
import { scaleForName } from './lib.js'

function requireApi() {
  if (!tempoApiEnabled()) {
    const err = new Error('Tempo API is not configured (VITE_TEMPO_API_BASE_URL).')
    err.status = 0
    throw err
  }
}

/**
 * Load full tempo detail once and cache on the store (`detailLoaded`).
 * Hover → peek → page share this so the same id is not fetched three times.
 */
export async function ensureTempoDetail(dispatch, id, local = {}) {
  if (!id) return local
  if (local.detailLoaded) return local
  if (!tempoApiEnabled()) return local
  const api = await loadWithFields(id, getTempo)
  const merged = { ...apiTempoToStore(api, local), detailLoaded: true }
  dispatch({ type: 'hydrateTempo', tempo: merged })
  return merged
}

/** POST /tempos. */
export async function apiCreateTempo(body) {
  requireApi()
  return createTempo({
    name: body.name,
    content: body.content,
    confidence: body.confidence,
    due: body.due,
    ease: body.ease,
    intervalDays: body.intervalDays ?? body.interval,
    fieldValues: body.fieldValues,
  })
}

export async function apiUpdateTempo(id, patch) {
  requireApi()
  return patchTempo(id, patch)
}

export async function apiDeleteTempo(id) {
  requireApi()
  return deleteTempo(id)
}

/** Apply a create response into the store. */
export function dispatchCreated(dispatch, created, local = {}) {
  if (!created) return
  dispatch({
    type: 'hydrateTempo',
    tempo: apiTempoToStore(created, local),
  })
}

/** Create via API and hydrate the store. Existing tempos are left as they are. */
export async function createAndDispatch(dispatch, body) {
  const name = body.name
  const payload = {
    name,
    content: body.content,
    confidence: body.confidence,
    due: body.due,
    ease: body.ease,
    intervalDays: body.intervalDays ?? body.interval,
    scale: body.scale ?? scaleForName(name),
  }
  const created = await apiCreateTempo({ ...payload, fieldValues: body.fieldValues })
  if (created?.id) receiveFieldValues(created)
  dispatchCreated(dispatch, created, payload)
  return created
}

const tagSaves = new Map() // by tempo: { wanted, saved, done }

/**
 * Show and save new tags with the customization chosen for them: `next` is { tags, customId }. If the tags are the same,
 * only the customization is sent. One request at a time per tempo, so the last change wins. Returns '' or why it was not saved; the tempo then has its last saved tags again.
 */
export function saveTags(dispatch, tempo, next) {
  const { id } = tempo
  const show = (patch) => dispatch({ type: 'update', id, patch })
  show(next)
  if (!tempoApiEnabled()) return Promise.resolve('')
  const running = tagSaves.get(id)
  if (running) {
    running.wanted = next
    return running.done
  }
  const job = { wanted: next, saved: { tags: tempo.tags || [], customId: tempo.customId } }
  tagSaves.set(id, job)
  job.done = (async () => {
    try {
      while (job.saved !== job.wanted) {
        const sent = job.wanted
        const sameTags = JSON.stringify(sent.tags) === JSON.stringify(job.saved.tags)
        if (sameTags && sent.customId) await putTempoCustom(id, sent.customId)
        else await putTags(id, sent.tags, sent.customId)
        job.saved = sent
      }
      return ''
    } catch (err) {
      console.error('save tags failed', err)
      show(job.saved)
      return err.status ? err.message : 'No connection to the garden.'
    } finally {
      tagSaves.delete(id)
    }
  })()
  return job.done
}

export async function deleteAndDispatch(dispatch, id) {
  await apiDeleteTempo(id)
  dropFieldValues(id)
  dispatch({ type: 'deleteTempo', id })
}
