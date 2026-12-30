import { useState } from 'react'
import { Paperclip, PenLine } from 'lucide-react'
import { fieldName, shownTabs } from '../customs.js'
import { CONTENT, isInk } from '../fields.js'
import PartSlot from '../parts.jsx'
import { HandwritingView } from './Handwriting.jsx'
import MarkdownPreview from './MarkdownPreview.jsx'
import { SeasonBand } from './SeasonFrame.jsx'

export const EXAMPLE = 'An example in your own words.'
export const isRich = (field) => field.type === 'markdown' || field.type === CONTENT

export const FilesBox = () => <div className="custom-box muted"><Paperclip size={15} aria-hidden /> Images, video, sound and files</div>

export const PadBox = () => <div className="custom-box is-tall muted"><PenLine size={15} aria-hidden /> Write or draw with a finger, pen or mouse</div>

export function TabNote({ tab }) {
  return <p className="muted">{tab === 'review' ? 'How confident are you, from 1 to 5.' : 'Channels, frequency and time.'}</p>
}

/** The popup as a tempo with this customization shows it, only to look at. A field shows its `value`. */
export default function CustomPreview({ custom, name, actions, showTags = true }) {
  const tabs = shownTabs(custom)
  const [chosen, setTab] = useState(null)
  const tab = tabs.some(([id]) => id === chosen) ? chosen : tabs[0][0]

  return (
    <>
      <SeasonBand>
        <div className="tempo-peek-head">
          <div className="tempo-peek-titles">
            <div className="speak-line">
              <h2>{name}</h2>
              <PartSlot slot="name" custom={custom} text={name} />
            </div>
          </div>
          {actions}
        </div>
        <div className="tabs" role="tablist" aria-label="Preview tabs">
          {tabs.map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={tab === id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>{label}</button>
          ))}
        </div>
      </SeasonBand>
      <div className="tempo-peek-body">
        {tab === 'content' ? (
          <div className="stack">
            {showTags && (
              <section>
                <h2>Tags</h2>
                <div className="tag-row">{custom.tags.map((tag) => <span key={tag}>{tag}</span>)}</div>
              </section>
            )}
            {custom.fields.map((field, i) => (
              <section key={field.id || i}>
                <h2>{fieldName(field)}</h2>
                {field.type === 'attachments' ? <FilesBox /> : isInk(field.value) ? <HandwritingView value={field.value} label={fieldName(field)} /> : field.type === 'drawing' ? <PadBox /> : (
                  <div className={`custom-box ${isRich(field) ? 'is-tall' : ''}`}>
                    {isRich(field) ? <MarkdownPreview source={field.value} /> : field.value}
                  </div>
                )}
              </section>
            ))}
          </div>
        ) : tab === 'examples' ? (
          <div className="ex">
            <span className="ex-n" aria-hidden>1</span>
            <p className="ex-text is-static">{EXAMPLE}</p>
            <PartSlot slot="example" custom={custom} text={EXAMPLE} index={0} />
          </div>
        ) : <TabNote tab={tab} />}
      </div>
    </>
  )
}
