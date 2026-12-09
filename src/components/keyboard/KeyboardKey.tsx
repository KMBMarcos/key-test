import type { CSSProperties } from 'react'
import type {
  KeyGeometry,
  KeyStatus,
  KeyboardKeyDefinition,
} from '../../types/keyboard.types'

const STATUS_TEXT: Record<KeyStatus, string> = {
  idle: 'sin probar',
  pressed: 'presionada',
  tested: 'probada',
  unavailable: 'no disponible',
}

interface KeyboardKeyProps {
  definition: KeyboardKeyDefinition
  geometry: KeyGeometry
  label: string
  status: KeyStatus
}

export default function KeyboardKey({
  definition,
  geometry,
  label,
  status,
}: KeyboardKeyProps) {
  return (
    <div
      className="keyboard-key"
      role="img"
      data-state={status}
      data-shape={geometry.shape === 'iso-enter' ? 'iso-enter' : undefined}
      aria-label={`${label} (${definition.code}): ${STATUS_TEXT[status]}`}
      style={
        {
          '--x': geometry.x,
          '--y': geometry.y,
          '--w': geometry.width,
          '--h': geometry.height,
        } as CSSProperties
      }
    >
      <span className="keyboard-key__label" aria-hidden="true">
        {label}
      </span>
    </div>
  )
}
