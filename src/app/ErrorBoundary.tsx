import { Component, type ReactNode } from 'react'
import './app.css'
import '../styles/controls.css'

interface ErrorBoundaryProps {
  children: ReactNode
}

export default class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  { failed: boolean }
> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main className="app-error" role="alert">
        <p className="app-header__brand">KEY//TEST</p>
        <p>
          Se produjo un error inesperado y la prueba se detuvo. Recarga la
          página para empezar de nuevo.
        </p>
        <button
          type="button"
          className="control-button"
          onClick={() => location.reload()}
        >
          Recargar
        </button>
      </main>
    )
  }
}
