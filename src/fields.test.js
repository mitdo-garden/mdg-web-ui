import { describe, expect, it } from 'vitest'
import { bringsChoice, choiceFor, fieldKey, fieldProblem, fittingCustoms, hiddenTexts, textOf, usedCustom } from './fields.js'

const field = (name, type = 'text') => ({ name, type, value: '' })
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
  it('new tags bring a choice when several fit and there was none to make, or the used one is out', () => {
    const brings = (tags, customId, next) => bringsChoice(all, { tags: tags.split(' '), customId }, next.split(' '))
    expect(brings('english', 'en', 'english verbs')).toBe(true)
    expect(brings('go', '', 'english verbs')).toBe(true)
    expect(brings('english verbs', 'verb', 'english verbs vocabulary')).toBe(false) // chosen already
    expect(brings('english verbs vocabulary', 'verb', 'english vocabulary')).toBe(true)
    expect(brings('english verbs', 'verb', 'english')).toBe(false)
  })
  it('case 4 and 5: none fits, and with the tag back it is there again', () => {
    expect(choice('verbs english', 'verb', 'verbs')).toBe('')
    expect(choice('verbs', '', 'verbs english')).toBe('verb')
  })
})

describe('a field is known by its name', () => {
  const a = custom('A', 'a', field('Meaning'), field('IPA'), field('My  Note'), field('Content', 'content'))
  const b = custom('B', 'b', field(' meaning  '), field('IPA', 'drawing'), field('Source'))
  const [meaning, drawn, source] = b.fields

  it('case 9 and 11: the same in every customization, without regard to capitals and spaces', () => {
    expect(fieldKey(meaning)).toBe('meaning')
    expect(fieldKey(a.fields[0])).toBe('meaning')
    expect([textOf(meaning, { meaning: 'x' }), textOf(a.fields[0], { meaning: 'x' })]).toEqual(['x', 'x'])
  })
  it('case 13: without a text it is empty', () => expect(textOf(source, { meaning: 'x' })).toBe(''))
  it('case 12: text without a field is named, as in the customization that has it', () => {
    expect(hiddenTexts(b.fields, { meaning: 'x', 'my note': 'y', source: 'z', old: 'o', gone: '' }, [a, b])).toEqual(['“My  Note”', '“old”'])
    expect(hiddenTexts(b.fields, { meaning: 'x' }, [a, b])).toEqual([])
  })
  it('case 15: the built-in fields are never mixed up with one of the same name', () => {
    expect(fieldKey(field('Content'))).toBe('content')
    expect(fieldKey(field('content', 'content'))).not.toBe('content')
    expect(textOf(field('Content', 'content'), { content: 'x' })).toBe('')
  })
  it('handwriting is never shown as text, nor text as handwriting', () => {
    expect(textOf(meaning, { meaning: INK })).toBe('')
    expect(textOf(drawn, { ipa: 'text' })).toBe('')
    expect(textOf(drawn, { ipa: INK })).toBe(INK)
  })
  it('case 16 and 17: every field needs a name of its own, whatever its type', () => {
    expect(fieldProblem([field('Note'), field('note ', 'date')])).toBe('Two fields are named “note”. Rename or remove one.')
    expect(fieldProblem([field('Content', 'content'), field('content')])).toMatch(/Two fields/)
    expect(fieldProblem([field('Note'), field('  ')])).toBe('Give every field a name.')
    expect(fieldProblem([field('Note'), field('Note 2')])).toBe('')
  })
})
