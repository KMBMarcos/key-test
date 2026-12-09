import { useId } from 'react'
import { LAYOUT_OPTIONS } from '../../config/keyboard.config'
import type { LayoutSelection } from '../../types/keyboard.types'
import '../../styles/controls.css'

interface LayoutSelectorProps {
  selection: LayoutSelection
  onChange: (s: LayoutSelection) => void
  suggestIso: boolean
}

const KEEP_SESSION =
  'Cambiar de layout conserva la sesión y recalcula las estadísticas.'

export default function LayoutSelector({
  selection,
  onChange,
  suggestIso,
}: LayoutSelectorProps) {
  const labelId = useId()
  const noteId = useId()
  // Always rendered with a reserved height so changing text never shifts the keyboard.
  const note = suggestIso
    ? 'Se recibió IntlBackslash (entre Shift izquierdo y Z), habitual en teclados ISO. Si tu teclado la tiene, selecciona ISO 105.'
    : selection === 'auto'
      ? `Auto muestra ANSI 104 de forma provisional: el navegador no informa la geometría física. ${KEEP_SESSION}`
      : KEEP_SESSION
  return (
    <div className="layout-selector">
      {/* Buttons, not select/radio: those change value on arrow/letter keys while typing on the keyboard under test. */}
      <div
        className="layout-selector__group"
        role="group"
        aria-labelledby={labelId}
        aria-describedby={noteId}
      >
        <span id={labelId} className="panel-title">
          LAYOUT
        </span>
        {LAYOUT_OPTIONS.map((o) => (
          <button
            key={o.value}
            type="button"
            className="control-button"
            aria-pressed={selection === o.value}
            onClick={(e) => {
              onChange(o.value)
              e.currentTarget.blur()
            }}
          >
            {o.label}
          </button>
        ))}
      </div>
      <p id={noteId} role="status" className="layout-selector__note">
        {note}
      </p>
    </div>
  )
}
