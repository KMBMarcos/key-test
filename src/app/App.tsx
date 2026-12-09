import Keyboard from '../components/keyboard/Keyboard'
import KeyboardLegend from '../components/keyboard/KeyboardLegend'
import LayoutSelector from '../components/controls/LayoutSelector'
import ResetButton from '../components/controls/ResetButton'
import InputSource from '../components/device/InputSource'
import Statistics from '../components/diagnostics/Statistics'
import InputMonitor from '../components/diagnostics/InputMonitor'
import AppHeader from '../components/layout/AppHeader'
import HelpPanel from '../components/layout/HelpPanel'
import MainLayout from '../components/layout/MainLayout'
import { useCaptureStatus } from '../hooks/useCaptureStatus'
import { useKeyboard } from '../hooks/useKeyboard'
import { useKeyboardLayout } from '../hooks/useKeyboardLayout'
import './app.css'

export default function App() {
  const kb = useKeyboard()
  const kl = useKeyboardLayout(kb.keys)
  const capturing = useCaptureStatus()
  return (
    <MainLayout header={<AppHeader capturing={capturing} />}>
      <div className="app__intro">
        <p className="panel-title">Diagnóstico de teclado</p>
        <h1 className="app__title">Prueba de teclas.</h1>
        <p className="app__tagline">
          Presiona cada tecla: se ilumina mientras la sostienes y queda marcada
          como probada al soltarla. Los eventos no salen del navegador.
        </p>
      </div>
      <section className="app__setup" aria-label="Entrada y layout">
        <InputSource hasLayoutMap={kl.hasLayoutMap} />
        <LayoutSelector
          selection={kl.selection}
          onChange={kl.setSelection}
          suggestIso={kl.suggestIso}
        />
      </section>
      <Statistics layout={kl.layout} pressed={kb.pressed} tested={kb.tested} />
      <Keyboard
        layout={kl.layout}
        labels={kl.labels}
        pressed={kb.pressed}
        tested={kb.tested}
      />
      <KeyboardLegend />
      <InputMonitor events={kb.events} />
      <div className="app__actions">
        <ResetButton onReset={kb.reset} />
      </div>
      <HelpPanel />
    </MainLayout>
  )
}
