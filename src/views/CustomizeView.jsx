import { useNavigate, useParams } from 'react-router-dom'
import { ChevronRight, Plus } from 'lucide-react'
import { customName, fieldName, loadCustoms, shownTabs, useCustoms, useCustomsFailed } from '../customs.js'
import { PARTS } from '../parts.jsx'
import { paths } from '../paths.js'
import CustomizePopup, { hasDraft } from '../components/CustomizePopup.jsx'

function summary(custom) {
  const parts = PARTS.filter((p) => custom.parts.includes(p.id)).map((p) => p.label)
  return [
    ['Tabs', shownTabs(custom).map(([, label]) => label)],
    ['Content', custom.fields.map(fieldName)],
    ['Extra', parts],
  ].filter(([, names]) => names.length)
}

/** Choose what a tempo shows for each set of tags: the list, with a popup to create or update one. */
export default function CustomizeView() {
  const { id } = useParams()
  const navigate = useNavigate()
  const customs = useCustoms()
  const failed = useCustomsFailed()
  const saved = customs.find((c) => c.id === id)

  return (
    <div className="customs">
      <div className="head">
        <h1>Tempo customize</h1>
        <div className="sp" />
        <button type="button" className="primary" disabled={failed} onClick={() => navigate(paths.customizeOne('new'))}><Plus size={15} aria-hidden /> {hasDraft('new') ? 'Continue the new one' : 'Create'}</button>
      </div>
      <p className="customs-intro">Choose what a tempo shows, by its tags. Other tempos keep the standard popup.</p>
      {failed ? (
        <section className="card"><p className="muted">Your customizations did not load. <button type="button" onClick={loadCustoms}>Try again</button></p></section>
      ) : customs.length ? (
        <ul className="custom-list">
          {customs.map((c) => (
            <li key={c.id}>
              <button type="button" className="card" aria-label={`Update ${customName(c)}`} onClick={() => navigate(paths.customizeOne(c.id))}>
                <span className="custom-list-main">
                  <b>{customName(c)}</b>
                  <span className="tag-row">{c.tags.map((tag) => <span key={tag}>{tag}</span>)}</span>
                  {summary(c).map(([label, names]) => <span key={label} className="sm muted">{label}: {names.join(', ')}</span>)}
                  {hasDraft(c.id) && <span className="sm custom-warn">Changes not saved yet</span>}
                </span>
                <ChevronRight size={20} aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      ) : <section className="card"><p className="muted">Nothing here yet. Every tempo uses the standard popup.</p></section>}
      {!failed && (saved || id === 'new') && <CustomizePopup key={id} id={id} saved={saved} onClose={() => navigate(paths.customize)} />}
    </div>
  )
}
