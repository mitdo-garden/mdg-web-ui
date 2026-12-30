import { renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import {
  deleteCustom, loadCustoms, loadWithFields, openCustoms, receiveFieldValues, saveCustom, saveFieldText, sendFieldValues,
  useCustomFor, useCustoms, useCustomsFailed, useFieldValues, useKnownFields, useSaveProblem,
} from './customs.js'
import { saveTags } from './garden.js'
import { getTempo } from './tempoApi.js'
import { custom, field, startService } from './test/service.js'

const read = (hook, ...args) => renderHook(() => hook(...args)).result.current
const A = custom('A', 'a', field('a1', 'Meaning'), field('a2', 'IPA'))
const B = custom('B', 'b', field('b1', 'meaning'))
const open = async (options) => {
  const service = startService({ customs: [A, B], ...options })
  await openCustoms('me')
  return service
}

describe('customizations', () => {
  it('case 32: says when they did not load, and loads them on reconnect', async () => {
    const service = startService({ customs: [A] })
    service.fail = /customs/
    await openCustoms('me')
    expect(read(useCustomsFailed)).toBe(true)
    service.fail = null
    window.dispatchEvent(new Event('online'))
    await waitFor(() => expect(read(useCustomsFailed)).toBe(false))
    expect(read(useCustoms).map((c) => c.id)).toEqual(['A'])
  })
  it('case 25 and 26: remembers fields that are gone, from the service and from a change here', async () => {
    const service = await open({ pastFields: [field('p1', 'Old')] })
    expect(read(useKnownFields).map((f) => f.id)).toEqual(['a1', 'a2', 'b1', 'p1'])
    await saveCustom({ ...A, fields: [{ ...A.fields[1], type: 'date' }] })
    const [saved] = service.customs
    expect(saved.fields[0]).toMatchObject({ name: 'Meaning', type: 'date' })
    expect(saved.fields[0].id).not.toBe('a1')
    expect(read(useKnownFields).map((f) => f.id)).toEqual([saved.fields[0].id, 'b1', 'p1', 'a1', 'a2'])
  })
  it('a failed save changes nothing here', async () => {
    const service = await open()
    service.fail = /PUT/
    await expect(saveCustom({ ...A, name: 'New' })).rejects.toThrow()
    expect(read(useCustoms)[0].name).toBe('A')
  })
  it('one that is saved on a tempo cannot be deleted, another can, and its fields stay known', async () => {
    await open({ tempos: [{ id: 't', name: 'run', tags: ['a'], customId: 'A' }, { id: 'u', name: 'walk', tags: ['b'] }] })
    await expect(deleteCustom('A')).rejects.toMatchObject({ code: 'in_use', message: '1 tempo uses it: “run”.' })
    expect(read(useCustoms)).toHaveLength(2)
    await deleteCustom('B')
    expect(read(useCustoms).map((c) => c.id)).toEqual(['A'])
    expect(read(useKnownFields).map((f) => f.id)).toContain('b1')
  })
  it('the chosen one is used while it fits', async () => {
    await open()
    const tags = ['a', 'b']
    expect(read(useCustomFor, tags, 'B').id).toBe('B')
    expect(read(useCustomFor, tags, '').id).toBe('A')
    expect(read(useCustomFor, ['x'], 'B').id).toBe(null)
  })
})

describe('texts of a tempo', () => {
  const T = { id: 't', name: 'run', tags: ['a', 'b'], fieldValues: { a1: 'x' } }
  it('case 9: an edit in the other customization moves the text, on the service too', async () => {
    const service = await open({ tempos: [T] })
    await loadWithFields('t', getTempo)
    saveFieldText('t', B.fields[1], 'y')
    await sendFieldValues('t')
    expect(service.tempos.get('t').fieldValues).toEqual({ b1: 'y' })
    expect(service.sent(/fields/)).toEqual(['PATCH /tempos/t/fields {"values":{"b1":"y","a1":""}}'])
  })
  it('a text that is not saved stays in this browser and is sent on the next visit', async () => {
    const service = await open({ tempos: [T] })
    receiveFieldValues(service.tempos.get('t'))
    service.fail = /fields/
    saveFieldText('t', B.fields[1], 'y')
    await sendFieldValues('t')
    expect(read(useSaveProblem, 't')).toBe('No connection to the garden.')
    service.fail = null
    await openCustoms('me')
    await sendFieldValues('t')
    expect(service.tempos.get('t').fieldValues).toEqual({ b1: 'y' })
    expect(read(useSaveProblem, 't')).toBe(undefined)
    expect(Object.keys(localStorage)).toEqual([])
  })
  it('another user does not see it', async () => {
    const service = await open({ tempos: [T] })
    receiveFieldValues(service.tempos.get('t'))
    await openCustoms('you')
    expect(read(useFieldValues, 't')).toEqual({})
    await loadCustoms()
  })
})

describe('saving tags', () => {
  const tempo = { id: 't', tags: ['a'], customId: 'A' }
  const start = () => ({ service: startService({ tempos: [{ ...tempo, name: 'run' }] }), dispatch: vi.fn() })
  const last = (dispatch) => dispatch.mock.lastCall[0]

  it('saves the tags with the choice, in one request', async () => {
    const { service, dispatch } = start()
    expect(await saveTags(dispatch, tempo, { tags: ['a', 'b'], customId: 'B' })).toBe('')
    expect(service.sent(/PUT/)).toEqual(['PUT /tempos/t/tags {"tags":["a","b"],"customId":"B"}'])
    expect(last(dispatch)).toEqual({ type: 'update', id: 't', patch: { tags: ['a', 'b'], customId: 'B' } })
  })
  it('case 7: of quick changes the last one wins', async () => {
    const { service, dispatch } = start()
    service.hold = /PUT/
    const saves = [['a', 'b'], ['a', 'b', 'c'], ['c']].map((tags) => saveTags(dispatch, tempo, { tags, customId: '' }))
    await vi.waitFor(() => expect(service.sent(/PUT/)).toHaveLength(1))
    service.hold = null
    service.release()
    expect(await Promise.all(saves)).toEqual(['', '', ''])
    expect(service.sent(/PUT/)).toHaveLength(2)
    expect(service.tempos.get('t').tags).toEqual(['c'])
    expect(last(dispatch).patch.tags).toEqual(['c'])
  })
  it('case 8: when it fails, the last saved tags and choice come back, with the reason', async () => {
    const { service, dispatch } = start()
    service.fail = /PUT/
    expect(await saveTags(dispatch, tempo, { tags: [], customId: '' })).toBe('No connection to the garden.')
    expect(last(dispatch).patch).toEqual({ tags: ['a'], customId: 'A' })
    service.fail = null
    expect(await saveTags(dispatch, tempo, { tags: ['b'], customId: 'B' })).toBe('')
    expect(service.tempos.get('t')).toMatchObject({ tags: ['b'], customId: 'B' })
  })
})
