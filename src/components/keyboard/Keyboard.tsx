import { useMemo, type CSSProperties } from 'react'
import type { KeyboardLayout } from '../../types/keyboard.types'
import { getKeyStatus, getLayoutGeometry } from '../../utils/keyboard-mapping'
import KeyboardKey from './KeyboardKey'
import '../../styles/keyboard.css'

interface KeyboardProps {
  layout: KeyboardLayout
  labels: Readonly<Record<string, string>>
  pressed: ReadonlySet<string>
  tested: ReadonlySet<string>
}

export default function Keyboard({
  layout,
  labels,
  pressed,
  tested,
}: KeyboardProps) {
  const geometry = useMemo(() => getLayoutGeometry(layout), [layout])
  return (
    <div
      className="keyboard-scroll"
      role="region"
      aria-label={`Teclado ${layout.name}`}
      tabIndex={0}
    >
      <div
        className="keyboard"
        style={
          {
            '--kb-w': geometry.width,
            '--kb-h': geometry.height,
          } as CSSProperties
        }
      >
        {layout.keys.map((def) => {
          const g = geometry.keys.get(def.id)
          if (!g) return null
          return (
            <KeyboardKey
              key={def.id}
              definition={def}
              geometry={g}
              label={labels[def.code] ?? def.label}
              status={getKeyStatus(def.code, { pressed, tested })}
            />
          )
        })}
      </div>
    </div>
  )
}
