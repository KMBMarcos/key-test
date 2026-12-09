import Disclosure from './Disclosure'

export default function HelpPanel() {
  return (
    <Disclosure title="Ayuda">
      <ul>
        <li>
          Fuente: Browser Input. El navegador no permite saber qué teclado
          físico generó cada pulsación.
        </li>
        <li>
          Una tecla sin respuesta no implica que esté dañada: el sistema o el
          navegador pueden interceptarla (Impr Pant, Fn, multimedia, atajos).
        </li>
        <li>
          Tras pulsar Tab, Enter o Espacio activan el control enfocado. Si la
          ventana pierde el foco, las teclas presionadas se sueltan sin marcarse
          como probadas.
        </li>
        <li>Los eventos no salen del navegador.</li>
      </ul>
    </Disclosure>
  )
}
