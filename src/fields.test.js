import { describe, expect, it } from 'vitest'
import {
  changeText, choiceFor, fieldKey, fittingCustoms, hiddenTexts, knownFields, lostFields, placeOf, renewChangedFields,
  repeatedField, textOf, usedCustom,
} from './fields.js'

const field = (id, name = id, type = 'text') => ({ id, name, type, value: '' })
const custom = (id, tags, ...fields) => ({ id, name: id, tags: tags.split(' ').filter(Boolean), fields })
const INK = '{"ink":[]}'

const en = custom('en', 'english')
const voc = custom('voc', 'english vocabulary')
const verb = custom('verb', 'english verbs')
const all = [en, voc, verb]
const used = (tags, customId) => usedCustom(all, { tags: tags.split(' '), customId })?.id || ''

describe('the customization of a tempo', () => {
  it('needs all of its tags, in any order and with others', () => {
    expect(fittingCustoms(all, ['x', 'verbs', 'English ']).map((c) => c.id)).toEqual(['en', 'verb'])
    expect(fittingCustoms([custom('none', '')], ['x'])).toEqual([])
    expect(fittingCustoms(all, undefined)).toEqual([])
    expect(used('go')).toBe('')
  })
  it('knows the other spelling of vocabulary', () => expect(used('english vocabolary')).toBe('voc'))
  it('without a choice is the one with more tags, then the older one', () => {
    expect(used('english')).toBe('en')
    expect(used('english verbs')).toBe('verb')
    expect(used('english verbs vocabulary')).toBe('voc')
  })
  it('is the chosen one, but only while it fits', () => {
    expect(used('english verbs vocabulary', 'en')).toBe('en')
    expect(used('english verbs vocabulary', 'verb')).toBe('verb')
    expect(used('english vocabulary', 'verb')).toBe('voc')
    expect(used('english', 'gone')).toBe('en')
  })

  const choice = (tags, customId, next) => choiceFor(all, { tags: tags.split(' '), customId }, next.split(' '))
  it('case 1: a new tag that makes another one fit does not switch a tempo that has one', () => {
    expect(choice('english', '', 'english vocabulary')).toBe('en')
    expect(choice('english verbs', 'verb', 'english verbs vocabulary')).toBe('verb')
  })
  it('case 1: a tempo without one gets one', () => expect(choice('go', '', 'go english')).toBe('en'))
  it('case 3: without a tag it needs, another one that fits is used', () => expect(choice('english verbs vocabulary', 'verb', 'english vocabulary')).toBe('voc'))
  it('case 4 and 5: none fits, and with the tag back it is there again', () => {
    expect(choice('verbs english', 'verb', 'verbs')).toBe('')
    expect(choice('verbs', '', 'verbs english')).toBe('verb')
  })
})

describe('the same field in two customizations', () => {
  const a = custom('A', 'a', field('a1', 'Meaning'), field('a2', 'IPA'), field('a3', ''), field('a4', 'Note'), field('content', 'Meaning'))
  const b = custom('B', 'b', field('b1', ' meaning  '), field('b2', 'IPA', 'drawing'), field('b3', ''), field('b4', 'Source'))
  const known = knownFields([a, b])
  const [b1, b2, b3, b4] = b.fields

  it('case 9 and 11: name and type decide, not capitals or spaces', () => {
    expect(fieldKey(b1)).toBe(fieldKey(a.fields[0]))
    expect(textOf(b1, { a1: 'x' }, known)).toBe('x')
  })
  it('case 9: an edit moves the text, so both show the new one', () => {
    let values = { a1: 'x' }
    values = { ...values, ...changeText(b1, 'y', values, known) }
    expect(values).toEqual({ a1: '', b1: 'y' })
    expect(textOf(a.fields[0], values, known)).toBe('y')
    values = { ...values, ...changeText(a.fields[0], '', values, known) }
    expect([textOf(a.fields[0], values, known), textOf(b1, values, known)]).toEqual(['', ''])
  })
  it('case 10: another type is another field', () => {
    expect(textOf(b2, { a2: 'text' }, known)).toBe('')
    expect(changeText(b2, INK, { a2: 'text' }, known)).toEqual({ b2: INK })
  })
  it('case 12: text without a field is named', () => {
    expect(hiddenTexts(b.fields, { a2: 'x', a4: 'y', b4: 'z' }, known)).toEqual(['“IPA”', '“Note”'])
    expect(hiddenTexts([], { a2: 'x', b2: INK, a4: '' }, known)).toEqual(['“IPA”'])
    expect(hiddenTexts(b.fields, { a1: 'x' }, known)).toEqual([])
    expect(hiddenTexts(b.fields, { zz: 'x', a3: 'y' }, known)).toEqual(['a field without a name'])
  })
  it('case 13: a field only the new one has is empty', () => expect(textOf(b4, { a1: 'x' }, known)).toBe(''))
  it('case 14: with two different texts, its own shows and the other is named and kept', () => {
    const values = { a1: 'old', b1: 'new' }
    expect(textOf(b1, values, known)).toBe('new')
    expect(textOf(a.fields[0], values, known)).toBe('old')
    expect(hiddenTexts(b.fields, values, known)).toEqual(['another “Meaning”'])
    expect(changeText(b1, 'newer', values, known)).toEqual({ b1: 'newer' })
    expect(hiddenTexts(b.fields, { a1: 'same', b1: 'same' }, known)).toEqual([])
  })
  it('case 15: Content and Attachments match by themselves only', () => {
    expect(fieldKey(field('content', 'Meaning'))).toBe('')
    expect(known.some((f) => f.id === 'content')).toBe(false)
    expect(textOf(field('content', 'Meaning', 'text'), { a1: 'x' }, known)).toBe('')
  })
  it('case 16: fields without a name never match', () => {
    expect(fieldKey(b3)).toBe('')
    expect(textOf(b3, { a3: 'x' }, known)).toBe('')
  })
  it('handwriting is never shown as text, nor text as handwriting', () => {
    expect(textOf(b1, { b1: INK }, known)).toBe('')
    expect(textOf(b2, { b2: 'text' }, known)).toBe('')
  })
  it('case 18: on a new tempo a field emptied by hand counts', () => {
    const written = (text) => text != null
    expect(placeOf(b1, { a1: '' }, known, written)).toBe('a1')
    expect(placeOf(b1, { a1: '' }, known)).toBe(null)
    expect(placeOf(b2, { b2: '' }, known, written)).toBe('b2')
  })
})

describe('changing a customization', () => {
  const saved = custom('A', 'a', field('f1', 'Meaning'), field('f2', 'Ink', 'drawing'), field('content'))
  const ids = () => { let n = 0; return () => `new${++n}` }
  const typed = (type) => ({ ...saved, fields: [{ ...saved.fields[0], type }, saved.fields[1]] })

  it('case 17: two fields cannot have the same name and type', () => {
    expect(repeatedField(custom('A', 'a', field('1', 'Note'), field('2', 'note ')))?.id).toBe('2')
    expect(repeatedField(custom('A', 'a', field('1', 'Note'), field('2', 'Note', 'date')))).toBe(null)
    expect(repeatedField(custom('A', 'a', field('1', ''), field('2', '')))).toBe(null)
    expect(repeatedField(custom('A', 'a', field('content', 'Content', 'markdown'), field('2', 'Content', 'markdown')))?.id).toBe('2')
  })
  it('case 23: a renamed field keeps its id, so its texts', () => {
    const next = { ...saved, fields: [{ ...saved.fields[0], name: 'Sense' }] }
    expect(renewChangedFields(next, saved, ids()).fields[0].id).toBe('f1')
  })
  it('case 24: Text, Rich text and Link keep the text', () => {
    for (const type of ['markdown', 'link', 'text']) expect(renewChangedFields(typed(type), saved, ids()).fields[0].id).toBe('f1')
  })
  it('case 25: another type starts empty, and changed back the old text returns', () => {
    const drawn = renewChangedFields(typed('drawing'), saved, ids())
    expect(drawn.fields.map((f) => f.id)).toEqual(['new1', 'f2'])
    const past = lostFields(saved, drawn)
    expect(past).toEqual([{ id: 'f1', name: 'Meaning', type: 'text' }])
    expect(textOf(drawn.fields[0], { f1: 'x' }, knownFields([drawn], past))).toBe('')
    const back = renewChangedFields({ ...drawn, fields: [{ ...drawn.fields[0], type: 'text' }] }, drawn, () => 'new9')
    expect(textOf(back.fields[0], { f1: 'x', new1: INK }, knownFields([back], past))).toBe('x')
  })
  it('a new customization keeps the ids it has', () => expect(renewChangedFields(saved, undefined, ids())).toEqual(saved))
  it('case 26: a field that was removed and added again finds its text', () => {
    const without = { ...saved, fields: [] }
    const past = lostFields(saved, without)
    expect(past.map((f) => f.id)).toEqual(['f1', 'f2'])
    expect(hiddenTexts([], { f1: 'x' }, knownFields([without], past))).toEqual(['“Meaning”'])
    const again = { ...saved, fields: [field('f9', 'Meaning')] }
    expect(textOf(again.fields[0], { f1: 'x' }, knownFields([again], past))).toBe('x')
  })
  it('case 22: so does the same field of another customization, after its own was deleted', () => {
    expect(lostFields(saved)).toHaveLength(2)
    expect(lostFields(undefined, saved)).toEqual([])
  })
  it('a past field that is back is known once', () => expect(knownFields([saved], [field('f1', 'Old')]).map((f) => f.name)).toEqual(['Meaning', 'Ink']))
})
