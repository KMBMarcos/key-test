import { BROWSER_INPUT_LABEL } from '../../services/keyboard.service'
import '../../styles/dashboard.css'

interface InputSourceProps {
  hasLayoutMap: boolean
  webHid: string
}

export default function InputSource({
  hasLayoutMap,
  webHid,
}: InputSourceProps) {
  return (
    <dl className="input-source">
      <div>
        <dt>Fuente</dt>
        <dd className="input-source__mono">{BROWSER_INPUT_LABEL}</dd>
      </div>
      <div>
        <dt>Leyendas</dt>
        <dd>{hasLayoutMap ? 'Mapa del navegador' : 'Estándar (US)'}</dd>
      </div>
      <div>
        <dt>WebHID</dt>
        <dd>{webHid}</dd>
      </div>
    </dl>
  )
}
