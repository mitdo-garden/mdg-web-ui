/** Tempo customize on the screens: planting, the tempo popup, review, and the popup that changes a customization. */
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { useEffect } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { ConfirmProvider } from './components/ConfirmDialog.jsx'
import CreateTempoDialog from './components/CreateTempoDialog.jsx'
import CustomizePopup from './components/CustomizePopup.jsx'
import { FieldsView, filledFields } from './components/TempoFields.jsx'
import { openCustoms, useCustomFor, useCustoms, useFieldValues } from './customs.js'
import { StoreProvider, useStore } from './store.jsx'
import { loadGarden } from './tempoApi.js'
import { custom, field, startService } from './test/service.js'
import TempoPage from './views/TempoPage.jsx'

vi.mock('./components/MarkdownEditor.jsx', () => ({
  default: ({ value, onChange, onBlur, ariaLabel }) => <textarea aria-label={ariaLabel} value={value} onChange={(e) => onChange(e.target.value)} onBlur={onBlur} />,
}))

const Words = custom('Words', 'english vocabulary', field('Meaning'), field('IPA'))
const Verbs = { ...custom('Verbs', 'english verbs', field('meaning', 'text', 'to …'), field('Forms')), tabs: Words.tabs.map((t) => ({ ...t, on: t.id !== 'examples' })) }
const both = ['english', 'verbs', 'vocabulary']

let store
function Page({ needsTempo, children }) {
  store = useStore()
  return !needsTempo || store.state.tempos.length ? children : null
}
function Load() {
  const { dispatch } = useStore()
  useEffect(() => {
    dispatch({ type: 'hydrateTempo', tempo: { id: 't', name: 'run', tags: both, customId: loadedChoice, due: Date.now(), confidence: 3, media: [], examples: [], content: '' } })
  }, [dispatch])
  return null
}
let loadedChoice = ''
async function show(children, { tempo, customs = [Words, Verbs], fail } = {}) {
  const service = startService({ customs, tempos: tempo ? [{ id: 't', name: 'run', tags: both, ...tempo }] : [] })
  loadedChoice = tempo?.customId || ''
  service.fail = fail
  await openCustoms('me')
  await act(async () => {
    render(<MemoryRouter><StoreProvider><ConfirmProvider>{tempo && <Load />}<Page needsTempo={Boolean(tempo)}>{children}</Page></ConfirmProvider></StoreProvider></MemoryRouter>)
  })
  return service
}
const popup = (props) => <TempoPage id="t" onTab={() => {}} onBack={() => {}} {...props} />
const headings = () => [...document.querySelectorAll('.tempo-peek-body .stack h2')].filter((e) => !e.closest('.choose-custom')).map((e) => e.textContent)
const choices = () => screen.queryAllByRole('radio').map((e) => `${e.getAttribute('aria-label')}${e.getAttribute('aria-checked') === 'true' ? '*' : ''}`)
const click = (name, role = 'button') => act(async () => { fireEvent.click(screen.getByRole(role, { name })) })
const write = async (name, value) => {
  const input = await screen.findByLabelText(name)
  await act(async () => { fireEvent.change(input, { target: { value } }); fireEvent.blur(input) })
}
const addTag = async (tag) => {
  const input = screen.getByLabelText('New tag')
  await act(async () => { fireEvent.change(input, { target: { value: tag } }) })
  await act(async () => { fireEvent.submit(input.closest('form')) })
}
const asked = () => screen.queryByRole('dialog', { name: 'How should this tempo look?' })
const noChoice = () => { expect(asked()).toBeNull(); expect(screen.queryByRole('button', { name: 'Change the customization' })).toBeNull() }
const previewed = () => [...asked().querySelectorAll('.choose-preview .stack h2')].map((e) => e.textContent)
/** Answer the popup, which is there or is opened with "Change". */
const choose = async (name) => {
  if (!asked()) await click('Change the customization')
  await click(name, 'radio')
  await click('OK')
  expect(asked()).toBeNull()
}
const uses = (name) => expect(screen.getByText(`Customized by “${name}”`)).toBeTruthy()

describe('the popup of a tempo', () => {
  it('asks once which one to use, with a preview, and saves it with OK', async () => {
    const service = await show(popup(), { tempo: { content: 'to run', fieldValues: { meaning: 'to move fast', ipa: '/rʌn/' } } })
    expect(choices()).toEqual(['Words*', 'Verbs'])
    expect(previewed()).toEqual(['Content', 'Meaning', 'IPA'])
    const preview = within(screen.getByRole('group', { name: 'Preview' }))
    expect(preview.getByText('to move fast')).toBeTruthy()
    // It has to be answered.
    expect(within(asked()).queryByText('Cancel')).toBeNull()
    fireEvent.keyDown(window, { key: 'Escape' })
    fireEvent.pointerDown(asked().parentElement)
    expect(asked()).toBeTruthy()
    // Picking shows it, only OK saves it.
    await click('Verbs', 'radio')
    expect(previewed()).toEqual(['Content', 'meaning', 'Forms'])
    expect(service.sent(/PUT/)).toEqual([])
    await click('OK')
    expect(asked()).toBeNull()
    uses('Verbs')
    expect(headings()).toEqual(['Tags', 'Content', 'meaning', 'Forms'])
    // case 9 and 12
    expect(screen.getByLabelText('meaning').value).toBe('to move fast')
    expect(screen.getByText('Not shown here, but kept: “IPA”')).toBeTruthy()
    expect(service.tempos.get('t')).toMatchObject({ customId: 'Verbs', tags: both })
    expect(service.sent(/PUT/)).toEqual(['PUT /tempos/t/custom {"customId":"Verbs"}'])
    // case 28
    expect(screen.queryByRole('tab', { name: 'Examples' })).toBeNull()
    // The text is the same one from both sides.
    await write('meaning', 'to go fast')
    await choose('Words')
    expect(screen.getByLabelText('Meaning').value).toBe('to go fast')
    expect(screen.getByLabelText('IPA').value).toBe('/rʌn/')
    await waitFor(() => expect(service.tempos.get('t').fieldValues).toEqual({ meaning: 'to go fast', ipa: '/rʌn/' }))
  })
  it('does not ask when the choice is saved, and "Change" can be cancelled', async () => {
    const service = await show(popup(), { tempo: { customId: 'Verbs' } })
    await screen.findByLabelText('Forms')
    expect(asked()).toBeNull()
    uses('Verbs')
    await click('Change the customization')
    expect(choices()).toEqual(['Words', 'Verbs*'])
    await click('Words', 'radio')
    await click('Cancel')
    uses('Verbs')
    await click('Change the customization')
    fireEvent.keyDown(window, { key: 'Escape' })
    await waitFor(() => expect(asked()).toBeNull())
    await choose('Verbs')
    expect(service.sent(/PUT/)).toEqual([])
  })
  it('saves the only one that fits when it is opened, without asking', async () => {
    const service = await show(popup(), { tempo: { customId: 'gone', fieldValues: { meaning: 'x' } }, customs: [Words] })
    await waitFor(() => expect(service.tempos.get('t')).toMatchObject({ customId: 'Words', tags: both, fieldValues: { meaning: 'x' } }))
    noChoice()
    expect(service.sent(/PUT/)).toHaveLength(1)
  })
  it('asks when the saved one is gone and several fit', async () => {
    await show(popup(), { tempo: { customId: 'gone' } })
    expect(asked()).toBeTruthy()
  })
  it('sends nothing when it is saved already, nothing fits, or the customizations did not load', async () => {
    for (const options of [{ tempo: { customId: 'Verbs' } }, { tempo: {}, customs: [] }, { tempo: {}, fail: /customs/ }]) {
      const service = await show(popup(), options)
      await screen.findByLabelText('Content')
      expect(service.sent(/PUT/)).toEqual([])
      expect(asked()).toBeNull()
      cleanup()
    }
  })
  it('tries only once to save the only one when that fails, and says nothing', async () => {
    const service = await show(popup(), { tempo: {}, customs: [Words], fail: /PUT/ })
    await waitFor(() => expect(service.sent(/PUT/)).toHaveLength(1))
    await act(async () => { await new Promise((resolve) => { setTimeout(resolve, 50) }) })
    expect(service.sent(/PUT/)).toHaveLength(1)
    uses('Words')
    expect(screen.queryByText(/was not saved/)).toBeNull()
  })
  it('case 1 to 5: tags change what fits, and the tempo keeps what it has', async () => {
    const service = await show(popup(), { tempo: { customId: 'Verbs', fieldValues: { forms: 'ran, run' } } })
    await click('Remove vocabulary')
    noChoice()
    expect(screen.getByText('Customized by “Verbs”')).toBeTruthy()
    await addTag('vocabulary') // now there is a choice again
    expect(choices()).toEqual(['Words', 'Verbs*'])
    await click('OK')
    await click('Remove verbs')
    expect(screen.getByText('Customized by “Words”')).toBeTruthy()
    await click('Remove english')
    noChoice()
    expect(headings()).toEqual(['Tags', 'Content', 'Attachments'])
    expect(screen.getByText(/Not shown here, but kept: “Forms”/)).toBeTruthy()
    await waitFor(() => expect(service.tempos.get('t')).toMatchObject({ tags: ['vocabulary'], customId: '' }))
    await addTag('english')
    await waitFor(() => expect(service.tempos.get('t').customId).toBe('Words'))
  })
  it('case 6: text being written is saved when the choice changes', async () => {
    const service = await show(popup(), { tempo: { customId: 'Words' } })
    fireEvent.change(await screen.findByLabelText('Meaning'), { target: { value: 'half a' } })
    fireEvent.blur(screen.getByLabelText('Meaning')) // as a click elsewhere does
    await choose('Verbs')
    expect(screen.getByLabelText('meaning').value).toBe('half a')
    await waitFor(() => expect(Object.values(service.tempos.get('t').fieldValues)).toEqual(['half a']))
  })
  it('case 8: says that a change was not saved and goes back, without asking again', async () => {
    await show(popup(), { tempo: {}, fail: /PUT/ })
    await choose('Verbs')
    expect(await screen.findByText(/last change here was not saved. No connection/)).toBeTruthy()
    uses('Words')
    expect(asked()).toBeNull()
  })
  it('case 32: says that the customizations did not load', async () => {
    const service = await show(popup(), { tempo: { customId: 'Verbs' }, fail: /customs/ })
    expect(screen.getByText(/Your customizations did not load/)).toBeTruthy()
    await click('Remove vocabulary')
    expect(service.sent(/PUT/)).toEqual(['PUT /tempos/t/tags {"tags":["english","verbs"],"customId":"Verbs"}'])
    service.fail = null
    await click('Try again')
    expect(screen.getByText('Customized by “Verbs”')).toBeTruthy()
  })
  it('case 30: a copy has the choice and all texts, also those not shown', async () => {
    const service = await show(popup(), { tempo: { customId: 'Verbs', fieldValues: { meaning: 'fast', ipa: '/rʌn/' } } })
    await screen.findByLabelText('meaning')
    await click('Copy as new tempo')
    const copy = within(screen.getByRole('dialog', { name: 'Plant a tempo' }))
    expect(asked()).toBeNull()
    expect(copy.getByText('Customized by “Verbs”')).toBeTruthy()
    while (copy.queryByText('Next')) await act(async () => { fireEvent.click(copy.getByText('Next')) })
    await act(async () => { fireEvent.click(copy.getByText('Plant tempo')) })
    await waitFor(() => expect(service.tempos.get('new')).toMatchObject({ customId: 'Verbs', tags: both }))
    expect(service.tempos.get('new').fieldValues).toEqual({ meaning: 'fast', ipa: '/rʌn/' })
  })
})

describe('planting a tempo', () => {
  const plant = async () => {
    await act(async () => { fireEvent.change(screen.getByPlaceholderText('Name this tempo'), { target: { value: 'run' } }) })
    let steps = 0
    while (screen.queryByText('Next')) { await click('Next'); steps += 1 }
    await click('Plant tempo')
    return steps
  }
  it('asks as soon as two fit, and plants with the choice (case 18, 20, 21)', async () => {
    const onClose = vi.fn()
    const service = await show(<CreateTempoDialog onClose={onClose} />)
    await addTag('english')
    noChoice()
    await addTag('vocabulary')
    expect(screen.getByText('Customized by “Words”')).toBeTruthy()
    await write('Meaning', 'to move fast')
    await write('IPA', '/rʌn/')
    await addTag('verbs')
    expect(choices()).toEqual(['Words*', 'Verbs'])
    await choose('Verbs')
    uses('Verbs')
    expect(headings()).toEqual(['Tags', 'Content', 'meaning', 'Forms'])
    expect(screen.getByLabelText('meaning').value).toBe('to move fast')
    expect(screen.getByText(/Not shown here, but kept: “IPA”/)).toBeTruthy()
    expect(await plant()).toBe(2) // Review and Reminder; Verbs hides Examples
    await waitFor(() => expect(onClose).toHaveBeenCalled())
    expect(service.tempos.get('new')).toMatchObject({ tags: both, customId: 'Verbs' })
    expect(service.tempos.get('new').fieldValues).toEqual({ meaning: 'to move fast', ipa: '/rʌn/' })
    expect(store.state.tempos.find((t) => t.id === 'new').customId).toBe('Verbs')
  })
  it('case 19: a field nobody touched has the starting text of the chosen one, an emptied one stays empty', async () => {
    await show(<CreateTempoDialog onClose={() => {}} />)
    for (const tag of both) await addTag(tag)
    await click('OK')
    expect(screen.getByLabelText('meaning').value).toBe('to …') // verbs fit first, and it is kept
    await choose('Words')
    expect(screen.getByLabelText('Meaning').value).toBe('')
    await choose('Verbs')
    expect(screen.getByLabelText('meaning').value).toBe('to …')
    await write('meaning', '')
    await choose('Words')
    await choose('Verbs')
    expect(screen.getByLabelText('meaning').value).toBe('')
  })
  it('without a customization it is the standard popup', async () => {
    const service = await show(<CreateTempoDialog onClose={() => {}} />)
    await addTag('go')
    expect(headings()).toEqual(['Tags', 'Content', 'Attachments'])
    expect(await plant()).toBe(3)
    await waitFor(() => expect(service.tempos.get('new')).toMatchObject({ tags: ['go'], customId: '' }))
    expect(service.tempos.get('new').fieldValues).toEqual({})
  })
})

it('case 29: review and walk read the same texts for the chosen customization', async () => {
  const Read = () => {
    const custom = useCustomFor(both, 'Verbs')
    return <FieldsView filled={filledFields(custom, 'text', useFieldValues('t'))} />
  }
  await show(<><Read />{popup()}</>, { tempo: { fieldValues: { meaning: 'fast', ipa: '/rʌn/' } } })
  await waitFor(() => expect([...document.querySelectorAll('.field-view')].map((e) => e.textContent.replace(/\s+/g, ''))).toEqual(['Contenttext', 'meaningfast']))
})

it('the list of the garden brings the choice', async () => {
  startService()
  fetch.mockImplementation(async () => new Response(JSON.stringify({ tempos: [{ id: 't', name: 'run', tags: both, customId: 'Verbs' }] })))
  const dispatch = vi.fn()
  await loadGarden(dispatch, { q: 'run' })
  expect(dispatch.mock.lastCall[0].tempos[0].customId).toBe('Verbs')
})

let seen
const Seen = () => { seen = useCustoms(); return null }
describe('changing a customization', () => {
  // Unsaved changes wait under the id, so each test has its own.
  const edit = (id, onClose = () => {}) => <CustomizePopup id={id} saved={{ ...Words, id }} onClose={onClose} />
  it('case 16 and 17: does not save two fields with the same name, nor one without', async () => {
    await show(edit('one'))
    const names = () => screen.getAllByLabelText('Field name')
    await act(async () => { fireEvent.change(names()[1], { target: { value: ' MEANING' } }) })
    expect(screen.getByText(/Two fields are named “MEANING”/)).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Update' }).disabled).toBe(true)
    await act(async () => { fireEvent.change(names()[1], { target: { value: '' } }) })
    expect(screen.getByText('Give every field a name.')).toBeTruthy()
    await act(async () => { fireEvent.change(names()[1], { target: { value: 'Sound' } }) })
    expect(screen.getByRole('button', { name: 'Update' }).disabled).toBe(false)
  })
  it('Content is always there: no other name, no way to remove it', async () => {
    const [content] = Words.fields
    const saved = { ...Words, id: 'three', fields: [{ ...content, name: ' ' }, ...Words.fields.slice(1)] }
    const without = { ...Words, id: 'four', fields: Words.fields.slice(1) }
    await show(<><Seen />{edit('five')}</>, { customs: [saved, without] })
    expect(seen.map((c) => c.fields.map((f) => f.name))).toEqual([['Content', 'Meaning', 'IPA'], ['Content', 'Meaning', 'IPA']])
    expect(screen.getAllByLabelText('Field name').map((e) => e.value)).toEqual(['Meaning', 'IPA'])
    expect(screen.queryByRole('button', { name: 'Remove Content' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Remove IPA' })).toBeTruthy()
  })
  it('the same tags as another one are fine', async () => {
    await show(edit('two'))
    await addTag('verbs')
    expect(screen.getByRole('button', { name: 'Update' }).disabled).toBe(false)
  })
  it('says why one in use is not deleted, and stays open', async () => {
    const onClose = vi.fn()
    const service = await show(edit('Words', onClose), { tempo: { customId: 'Words' } })
    await click('Delete')
    await act(async () => { fireEvent.click(screen.getAllByRole('button', { name: 'Delete' }).at(-1)) })
    expect(await screen.findByText('1 tempo uses it: “run”.')).toBeTruthy()
    expect(onClose).not.toHaveBeenCalled()
    expect(service.customs).toHaveLength(2)
  })
})
