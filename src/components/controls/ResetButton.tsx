import { RotateCcw } from 'lucide-react'
import '../../styles/controls.css'

interface ResetButtonProps {
  onReset: () => void
}

export default function ResetButton({ onReset }: ResetButtonProps) {
  return (
    <button
      type="button"
      className="control-button"
      onClick={(e) => {
        onReset()
        e.currentTarget.blur()
      }}
    >
      <RotateCcw size={16} strokeWidth={1.5} aria-hidden="true" />
      Reiniciar sesión
    </button>
  )
}
