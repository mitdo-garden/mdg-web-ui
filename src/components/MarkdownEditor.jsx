import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import MDEditor, { commands } from '@uiw/react-md-editor'
import { usePhone } from '../phone.js'
import { useDarkMode } from '../theme.js'
import { markdownPreviewOptions } from './MermaidCode.jsx'

export default function MarkdownEditor({
  value,
  onChange,
  onBlur,
  ariaLabel,
  preview,
  height = 520,
}) {
  const { dark } = useDarkMode()
  const [full, setFull] = useState(false)
  const phone = usePhone()
  // Two columns do not fit on a phone: read what is there, write when it is empty.
  const [chosen, setMode] = useState(preview)
  const [wasEmpty] = useState(!value?.trim())
  const mode = phone && (!chosen || chosen === 'live') ? (wasEmpty ? 'edit' : 'preview') : chosen || 'live'

  // The editor runs no command while it only shows the preview, so the view
  // buttons are read here instead of in their commands.
  const keepView = (e) => {
    const name = e.target.closest('.w-md-editor-toolbar button')?.dataset.name
    if (['edit', 'live', 'preview'].includes(name)) setMode(name)
  }

  // The dialog backdrop uses backdrop-filter and overflow clipping, which
  // traps the editor's own fullscreen mode and splits the panes around the form.
  // Fullscreen moves the editor to document.body, which remounts it, so the
  // chosen view (edit, live, preview) has to live in this state.
  const extraCommands = useMemo(() => [
    ...(phone ? [
      { ...commands.codeEdit, icon: <span className="md-view">Write</span> },
      { ...commands.codePreview, icon: <span className="md-view">Read</span> },
    ] : [
      commands.codeEdit,
      commands.codeLive,
      commands.codePreview,
    ]),
    commands.divider,
    {
      ...commands.fullscreen,
      name: 'fullmarkdown',
      // The toolbar disables every command except preview/fullscreen while
      // preview-only is on. Keep "fullscreen" in the name so this button stays on.
      keyCommand: 'md-fullscreen',
      buttonProps: {
        'aria-label': full ? 'Close full markdown' : 'Full markdown',
        title: full ? 'Close full markdown' : 'Full markdown',
      },
      execute: () => setFull((on) => !on),
    },
  ], [full, phone])

  useEffect(() => {
    if (!full) return undefined
    const onKey = (e) => {
      if (e.key !== 'Escape') return
      e.preventDefault()
      e.stopPropagation()
      setFull(false)
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [full])

  const editor = (
    <div className={`md-wrap md-${mode}${full ? ' md-fullscreen' : ''}`} data-color-mode={dark ? 'dark' : 'light'} aria-label={ariaLabel} onClickCapture={keepView}>
      <MDEditor
        value={value}
        onChange={(v) => onChange(v ?? '')}
        preview={mode}
        height={full ? '100%' : height}
        visibleDragbar={false}
        previewOptions={markdownPreviewOptions}
        extraCommands={extraCommands}
        textareaProps={onBlur ? { onBlur } : undefined}
      />
    </div>
  )

  return full ? createPortal(editor, document.body) : editor
}
