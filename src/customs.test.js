import { renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import {
  deleteCustom, loadCustoms, loadWithFields, newCustom, openCustoms, receiveFieldValues, saveCustom, saveFieldText, sendFieldValues,
  useCustomFor, useCustoms, useCustomsFailed, useFieldValues, useSaveProblem,
} from './customs.js'
import { textOf } from './fields.js'
import { saveTags } from './garden.js'
import { getTempo } from './tempoApi.js'
import { CONTENT, custom, field, startService } from './test/service.js'

const read = (hook, ...args) => renderHook(() => hook(...args)).result.current
const A = custom('A', 'a', field('Meaning'), field('IPA'))
const B = custom('B', 'b', field('meaning'))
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
  it('a new one is sent without an id, takes the one of the service, and has no field ids', async () => {
    const service = await open()
    await saveCustom({ ...newCustom(), tags: ['c'], fields: [{ ...field('Note'), id: 'row1' }] })
    expect(JSON.parse(service.sent(/POST/)[0].replace('POST /tempos/customs ', ''))).not.toHaveProperty('id')
    expect(service.customs[2].fields).toEqual([CONTENT, field('Note')])
    expect(read(useCustoms).map((c) => c.id)).toEqual(['A', 'B', 'id2'])
    await saveCustom({ ...read(useCustoms)[2], name: 'C' })
    expect(read(useCustoms).map((c) => c.name)).toEqual(['A', 'B', 'C'])
  })
  it('a failed save changes nothing here', async () => {
    const service = await open()
    service.fail = /PUT/
    await expect(saveCustom({ ...A, name: 'New' })).rejects.toThrow()
    expect(read(useCustoms)[0].name).toBe('A')
  })
  it('one that is saved on a tempo cannot be deleted, another can', async () => {
    await open({ tempos: [{ id: 't', name: 'run', tags: ['a'], customId: 'A' }, { id: 'u', name: 'walk', tags: ['b'] }] })
    await expect(deleteCustom('A')).rejects.toMatchObject({ code: 'in_use', message: '1 tempo uses it: “run”.' })
    expect(read(useCustoms)).toHaveLength(2)
    await deleteCustom('B')
    expect(read(useCustoms).map((c) => c.id)).toEqual(['A'])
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
  const T = { id: 't', name: 'run', tags: ['a', 'b'], fieldValues: { meaning: 'x' } }
  it('case 9: an edit in the other customization changes the same text', async () => {
    const service = await open({ tempos: [T] })
    await loadWithFields('t', getTempo)
    saveFieldText('t', B.fields[1], 'y')
    await sendFieldValues('t')
    expect(service.tempos.get('t').fieldValues).toEqual({ meaning: 'y' })
    expect(service.sent(/fields/)).toEqual(['PATCH /tempos/t/fields {"values":{"meaning":"y"}}'])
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
    expect(service.tempos.get('t').fieldValues).toEqual({ meaning: 'y' })
    expect(read(useSaveProblem, 't')).toBe(undefined)
    expect(Object.keys(localStorage)).toEqual([])
  })
  it('case 23, 25 and 26: a renamed or retyped field starts empty, and its text is back when it is changed back', async () => {
    await open({ tempos: [T] })
    receiveFieldValues({ ...T, fieldValues: { meaning: 'x' } })
    const shows = (f) => textOf(f, read(useFieldValues, 't'))
    await saveCustom({ ...A, fields: [field('Sense')] })
    expect(shows(field('Sense'))).toBe('')
    expect(shows(field('Meaning', 'drawing'))).toBe('')
    expect(shows(field('Meaning'))).toBe('x')
    saveFieldText('t', field('Meaning', 'drawing'), '{"ink":[]}')
    expect(shows(field('Meaning'))).toBe('') // written over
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
  it('sends only the customization when the tags are the same', async () => {
    const { service, dispatch } = start()
    service.customs = [custom('B', 'a')]
    expect(await saveTags(dispatch, tempo, { tags: ['a'], customId: 'B' })).toBe('')
    expect(service.sent(/PUT/)).toEqual(['PUT /tempos/t/custom {"customId":"B"}'])
    service.fail = /custom/
    expect(await saveTags(dispatch, { ...tempo, customId: 'B' }, { tags: ['a'], customId: 'A' })).toBe('No connection to the garden.')
    expect(last(dispatch).patch).toEqual({ tags: ['a'], customId: 'B' })
  })
  it('compares with the tags being saved when a choice follows a tag change', async () => {
    const { service, dispatch } = start()
    service.customs = [custom('B', 'a')]
    service.hold = /PUT/
    const saves = [saveTags(dispatch, tempo, { tags: ['a', 'b'], customId: 'A' }), saveTags(dispatch, tempo, { tags: ['a', 'b'], customId: 'B' })]
    await vi.waitFor(() => expect(service.sent(/PUT/)).toHaveLength(1))
    service.hold = null
    service.release()
    expect(await Promise.all(saves)).toEqual(['', ''])
    expect(service.sent(/PUT/)[1]).toBe('PUT /tempos/t/custom {"customId":"B"}')
    expect(service.tempos.get('t')).toMatchObject({ tags: ['a', 'b'], customId: 'B' })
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
