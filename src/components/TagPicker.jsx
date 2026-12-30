import { useId, useState } from 'react'
import { useStore } from '../store.jsx'
import { buildTagChoices, normalizeTag, useTagLookup } from '../tagSuggest.js'
import TagSearchStatus from './TagSearchStatus.jsx'

/** Tags with a field that searches existing ones and can add a new one. */
export default function TagPicker({ tags, onAdd, onRemove }) {
  const { state } = useStore()
  const [draft, setDraft] = useState('')
  const [open, setOpen] = useState(false)
  const [hi, setHi] = useState(0)
  const menuId = useId()
  const lookup = useTagLookup(open, draft)
  const choices = buildTagChoices({
    query: draft,
    existing: tags,
    found: lookup.found,
    local: state.tempos.flatMap((t) => t.tags || []),
    settled: lookup.settled,
  })
  const index = Math.min(hi, Math.max(0, choices.length - 1))
  const menuOpen = open && (choices.length > 0 || lookup.loading)

  const commit = (raw) => {
    const next = normalizeTag(raw)
    setDraft('')
    setOpen(false)
    setHi(0)
    if (next && !tags.some((tag) => normalizeTag(tag) === next)) onAdd(next)
  }

  return (
    <div className="tag-row" aria-label="Tags">
      {tags.map((tag) => (
        <span key={tag}>
          {tag}
          <button type="button" className="tag-x" aria-label={`Remove ${tag}`} onClick={() => onRemove(tag)}>×</button>
        </span>
      ))}
      <form className="tag-add" onSubmit={(e) => { e.preventDefault(); commit((open && choices[index]?.label) || draft) }}>
        <input
          value={draft}
          onChange={(e) => { setDraft(e.target.value); setHi(0); setOpen(true) }}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setHi((n) => Math.min(choices.length - 1, n + 1)) }
            else if (e.key === 'ArrowUp') { e.preventDefault(); setHi((n) => Math.max(0, n - 1)) }
            else if (e.key === 'Escape' && open) { e.stopPropagation(); setOpen(false) }
          }}
          placeholder="Add a tag"
          aria-label="New tag"
          role="combobox"
          aria-expanded={menuOpen}
          aria-autocomplete="list"
          aria-controls={menuId}
        />
        {menuOpen && (
          <ul className="tag-menu" id={menuId} role="listbox" aria-busy={lookup.loading || undefined}>
            {lookup.loading && <TagSearchStatus />}
            {choices.map((choice, i) => (
              <li key={choice.create ? `new:${choice.label}` : choice.label} role="presentation">
                <button
                  type="button"
                  role="option"
                  aria-selected={i === index}
                  className={i === index ? 'on' : ''}
                  onMouseDown={(e) => { e.preventDefault(); commit(choice.label) }}
                  onMouseEnter={() => setHi(i)}
                >
                  {choice.create ? `Add “${choice.label}”` : choice.label}
                </button>
              </li>
            ))}
          </ul>
        )}
      </form>
    </div>
  )
}
