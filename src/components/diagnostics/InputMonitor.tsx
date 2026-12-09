import { BROWSER_INPUT_LABEL } from '../../services/keyboard.service'
import type { KeyboardInputEvent } from '../../types/keyboard.types'
import {
  formatEventKey,
  formatEventTime,
  formatLocation,
} from '../../utils/event-format'
import Disclosure from '../layout/Disclosure'
import '../../styles/dashboard.css'

const MONITOR_ROWS = 10

interface InputMonitorProps {
  events: readonly KeyboardInputEvent[]
}

export default function InputMonitor({ events }: InputMonitorProps) {
  const last = events[0]
  return (
    <Disclosure title="Monitor de eventos">
      {!last ? (
        <p>Sin eventos todavía. Presiona una tecla.</p>
      ) : (
        <>
          <dl className="monitor__detail">
            <dt>EVENT</dt>
            <dd>{last.type}</dd>
            <dt>CODE</dt>
            <dd>{last.code}</dd>
            <dt>KEY</dt>
            <dd>{formatEventKey(last.key)}</dd>
            <dt>LOCATION</dt>
            <dd>{formatLocation(last.location)}</dd>
            <dt>REPEAT</dt>
            <dd>{String(last.repeat)}</dd>
            <dt>TIMESTAMP</dt>
            <dd>{formatEventTime(last.timestamp)} s</dd>
            <dt>SOURCE</dt>
            <dd>{BROWSER_INPUT_LABEL}</dd>
          </dl>
          <div className="monitor__scroll">
            <table>
              <caption className="visually-hidden">
                Últimos eventos, el más reciente primero
              </caption>
              <thead>
                <tr>
                  <th scope="col">EVENT</th>
                  <th scope="col">CODE</th>
                  <th scope="col">KEY</th>
                  <th scope="col">LOCATION</th>
                  <th scope="col">REPEAT</th>
                  <th scope="col">
                    <abbr title="Segundos desde la carga de la página">
                      T (s)
                    </abbr>
                  </th>
                </tr>
              </thead>
              <tbody>
                {events.slice(0, MONITOR_ROWS).map((e, i) => (
                  // Index keys: events have no id and the list is append-only at the head.
                  <tr key={i} data-repeat={e.repeat}>
                    <td>{e.type}</td>
                    <td>{e.code}</td>
                    <td>{formatEventKey(e.key)}</td>
                    <td>{formatLocation(e.location)}</td>
                    <td>{String(e.repeat)}</td>
                    <td>{formatEventTime(e.timestamp)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </Disclosure>
  )
}
