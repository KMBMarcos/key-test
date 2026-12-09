import { useId } from 'react'
import '../../styles/dashboard.css'

const ITEMS = [
  ['idle', 'Sin probar'],
  ['pressed', 'Presionada'],
  ['tested', 'Probada (se detectó la liberación)'],
] as const

export default function KeyboardLegend() {
  const titleId = useId()
  return (
    <section className="legend" aria-labelledby={titleId}>
      <h2 id={titleId} className="panel-title">
        Leyenda
      </h2>
      <ul className="legend__list">
        {ITEMS.map(([state, text]) => (
          <li key={state}>
            <span
              className="keyboard-key keyboard-key--sample"
              data-state={state}
              aria-hidden="true"
            />
            {text}
          </li>
        ))}
      </ul>
    </section>
  )
}
