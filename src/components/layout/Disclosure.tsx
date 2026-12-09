import { useId, useState, type ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'
import '../../styles/dashboard.css'

interface DisclosureProps {
  title: string
  children: ReactNode
}

// Button, not <details>: a focused <summary> toggles on Space/Enter while typing on the keyboard under test.
export default function Disclosure({ title, children }: DisclosureProps) {
  const [open, setOpen] = useState(false)
  const titleId = useId()
  const panelId = useId()
  return (
    <section aria-labelledby={titleId}>
      <h2 id={titleId} className="panel-title">
        <button
          type="button"
          className="disclosure__toggle"
          aria-expanded={open}
          aria-controls={open ? panelId : undefined}
          onClick={(e) => {
            setOpen((o) => !o)
            e.currentTarget.blur()
          }}
        >
          {title}
          <ChevronDown size={16} strokeWidth={1.5} aria-hidden="true" />
        </button>
      </h2>
      {open && (
        <div id={panelId} className="disclosure__panel">
          {children}
        </div>
      )}
    </section>
  )
}
