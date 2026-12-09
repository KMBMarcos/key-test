import { useId } from 'react'
import type { KeyboardLayout } from '../../types/keyboard.types'
import { computeKeyboardStats } from '../../utils/keyboard-stats'
import '../../styles/dashboard.css'

interface StatisticsProps {
  layout: KeyboardLayout
  pressed: ReadonlySet<string>
  tested: ReadonlySet<string>
}

export default function Statistics({
  layout,
  pressed,
  tested,
}: StatisticsProps) {
  const titleId = useId()
  const s = computeKeyboardStats(layout, { pressed, tested })
  const items: [string, string | number][] = [
    ['Teclas del layout', s.totalKeys],
    ['Probadas', s.testedKeys],
    ['Presionadas', s.pressedKeys],
    ['Cobertura', `${s.coverage.toFixed(1)}%`],
  ]
  return (
    <section className="stats" aria-labelledby={titleId}>
      <h2 id={titleId} className="panel-title">
        Sesión
      </h2>
      <dl className="stats__list">
        {items.map(([label, value]) => (
          <div key={label} className="stats__item">
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
