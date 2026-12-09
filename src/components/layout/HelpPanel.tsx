import Disclosure from './Disclosure'

export default function HelpPanel() {
  return (
    <Disclosure title="Ayuda">
      <ul>
        <li>
          Presiona y suelta cada tecla. Una tecla cuenta como probada solo
          cuando se detecta su liberación.
        </li>
        <li>
          Fuente: Browser Input. El navegador no permite saber qué teclado
          físico generó cada pulsación. WebHID (opcional, Chrome/Edge) solo
          muestra información de los dispositivos que autorices y no se usa para
          detectar teclas.
        </li>
        <li>
          Si una tecla no responde, no significa necesariamente que esté dañada:
          el sistema operativo o el navegador pueden interceptarla (por ejemplo
          Impr Pant, Fn, teclas multimedia o atajos del sistema).
        </li>
        <li>
          Tab mueve el foco entre los controles; si pulsas Enter o Espacio
          después, puedes activar el control enfocado.
        </li>
        <li>
          Si la ventana pierde el foco, las teclas presionadas se liberan en
          pantalla sin marcarse como probadas.
        </li>
        <li>
          Los eventos se procesan solo en este navegador; no se envían ni se
          guardan.
        </li>
      </ul>
    </Disclosure>
  )
}
