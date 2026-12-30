/** A small mdg-tempo-svc in memory, behind `fetch`. `fail` and `hold` match "METHOD /path". */
import { vi } from 'vitest'

export const TABS = ['content', 'examples', 'review', 'reminder'].map((id) => ({ id, on: true }))
export const CONTENT = { name: 'Content', type: 'content', value: '' }
export const field = (name, type = 'text', value = '') => ({ name, type, value })
export const custom = (id, tags, ...fields) => ({ id, name: id, tags: tags.split(' '), tabs: TABS, fields: [CONTENT, ...fields], parts: [] })

export function startService({ customs = [], tempos = [] } = {}) {
  const service = { customs, tempos: new Map(), log: [], fail: null, hold: null, release: () => {} }
  const addTempo = (t) => {
    const tempo = {
      content: '', examples: [], tags: [], media: [], confidence: 3, due: '2026-01-01T00:00:00Z', ease: 2.3, intervalDays: 0, scale: 1,
      reminder: { channels: { push: true }, mode: 'auto', time: '08:00', fun: true }, fieldValues: {}, customId: '', ...t,
    }
    service.tempos.set(tempo.id, tempo)
    return tempo
  }
  tempos.forEach(addTempo)

  const answer = (method, path, body) => {
    const [, , id, part] = path.split('/')
    if (id === 'customs') {
      const at = service.customs.findIndex((c) => c.id === part)
      if (method === 'GET') return [200, { customs: service.customs }]
      if (method === 'POST') { const made = { ...body, id: `id${service.customs.length}` }; service.customs = [...service.customs, made]; return [201, made] }
      if (at < 0) return [404, { error: { message: 'Customization was not found.' } }]
      if (method === 'PUT') { service.customs = service.customs.with(at, body); return [200, body] }
      const uses = [...service.tempos.values()].some((t) => t.customId === part)
      if (uses) return [409, { error: { code: 'in_use', message: '1 tempo uses it: “run”.' } }]
      service.customs = service.customs.filter((c) => c.id !== part)
      return [204]
    }
    if (id === 'tags') return [200, { tags: [] }]
    if (method === 'POST' && !id) return [201, addTempo({ ...body, id: 'new' })]
    const tempo = service.tempos.get(id)
    if (!tempo) return [404, { error: { message: 'Not found.' } }]
    if (part === 'tags') {
      tempo.tags = [...body.tags].sort()
      if (body.customId !== undefined) tempo.customId = body.customId
      return [200, { tags: tempo.tags }]
    }
    if (part === 'custom') {
      if (!service.customs.some((c) => c.id === body.customId)) return [404, { error: { message: 'Customization was not found.' } }]
      tempo.customId = body.customId
      return [204]
    }
    if (part === 'fields') {
      tempo.fieldValues = Object.fromEntries(Object.entries({ ...tempo.fieldValues, ...body.values }).filter(([, text]) => text))
      return [204]
    }
    if (part === 'reminder') return [200, body]
    if (method === 'PATCH') Object.assign(tempo, body)
    return [200, tempo]
  }

  vi.stubGlobal('fetch', vi.fn(async (url, init = {}) => {
    const method = init.method || 'GET'
    const path = new URL(url, 'http://x').pathname
    const line = `${method} ${path}`
    const body = init.body ? JSON.parse(init.body) : undefined
    service.log.push(body ? `${line} ${JSON.stringify(body)}` : line)
    if (service.hold?.test(line)) await new Promise((resolve) => { service.release = resolve })
    if (service.fail?.test(line)) throw new TypeError('Failed to fetch')
    const [status, json] = answer(method, path, body)
    return new Response(status === 204 ? null : JSON.stringify(json), { status })
  }))
  service.sent = (match) => service.log.filter((x) => match.test(x))
  return service
}
