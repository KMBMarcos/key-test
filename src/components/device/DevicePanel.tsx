import { useId } from 'react'
import { Usb } from 'lucide-react'
import type { UseHidResult } from '../../hooks/useHID'
import { getDeviceStatus } from '../../utils/hid-session'
import {
  describeUsage,
  deviceDisplayName,
  formatHexId,
  formatHidNotice,
} from '../../utils/hid-format'
import DeviceStatus from './DeviceStatus'
import '../../styles/controls.css'
import '../../styles/dashboard.css'

const EXPLANATION = [
  'WebHID es opcional y no se usa para detectar teclas: la prueba sigue usando Browser Input.',
  'Al pulsar el botón, el navegador abre su propio selector. La página solo verá el dispositivo que tú elijas; nada se solicita al cargar la página.',
  'Con el permiso se puede consultar su ID de fabricante y de producto, su nombre, sus colecciones HID y comprobar si envía reportes. Nada sale del navegador.',
  'Chrome y Edge protegen las colecciones de teclado y ratón: lo normal es que un teclado no envíe reportes de teclas a la página, o que no aparezca en el selector.',
  'Un mismo dispositivo físico puede aparecer varias veces, una por cada interfaz HID.',
  'Puedes retirar el permiso en la configuración del sitio del navegador.',
]

export default function DevicePanel({
  support,
  devices,
  requesting,
  notice,
  request,
  open,
  close,
}: UseHidResult) {
  const explId = useId()
  if (support !== 'supported') {
    return (
      <p className="device-panel__note">
        {support === 'insecure'
          ? 'WebHID solo funciona en un contexto seguro (HTTPS o localhost). La prueba de teclas sigue funcionando con Browser Input.'
          : 'WebHID no está disponible en este navegador (funciona en Chrome y Edge de escritorio). La prueba de teclas no lo necesita: sigue funcionando con Browser Input.'}
      </p>
    )
  }
  return (
    <div className="device-panel">
      <ul id={explId} className="device-panel__explain">
        {EXPLANATION.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
      <div>
        <button
          type="button"
          className="control-button control-button--primary device-panel__request"
          aria-describedby={explId}
          disabled={requesting}
          onClick={(e) => {
            // Must stay synchronous: requestDevice needs the click's transient user activation.
            request()
            e.currentTarget.blur()
          }}
        >
          <Usb size={16} strokeWidth={1.5} aria-hidden="true" />
          {requesting ? 'Esperando selección…' : 'Solicitar dispositivo WebHID'}
        </button>
      </div>
      <p role="status" className="device-panel__notice">
        {notice ? formatHidNotice(notice) : ''}
      </p>
      <ul className="device-list" aria-label="Interfaces HID autorizadas">
        {devices.length === 0 && (
          <li className="device-list__empty">
            Ninguna interfaz autorizada todavía.
          </li>
        )}
        {devices.map((d) => {
          const status = getDeviceStatus(d)
          const name = deviceDisplayName(d)
          const r = d.reports
          return (
            <li key={d.id} className="device-list__item" data-status={status}>
              <div className="device-list__head">
                <span className="device-list__name">{name}</span>
                <DeviceStatus status={status} />
                <button
                  type="button"
                  className="control-button"
                  aria-label={`${d.opened ? 'Cerrar' : 'Abrir'} ${name}`}
                  disabled={d.pending !== null}
                  onClick={(e) => {
                    if (d.opened) close(d.id)
                    else open(d.id)
                    e.currentTarget.blur()
                  }}
                >
                  {d.opened ? 'Cerrar' : 'Abrir'}
                </button>
              </div>
              <dl className="device-list__meta">
                <dt>Fabricante</dt>
                <dd>No informado por WebHID</dd>
                <dt>Vendor ID</dt>
                <dd>{formatHexId(d.vendorId)}</dd>
                <dt>Product ID</dt>
                <dd>{formatHexId(d.productId)}</dd>
                <dt>Colecciones</dt>
                <dd>
                  {d.collections.length === 0
                    ? 'Ninguna declarada'
                    : d.collections
                        .map((c) =>
                          [
                            `${formatHexId(c.usagePage)}:${formatHexId(c.usage)}`,
                            describeUsage(c.usagePage, c.usage),
                          ]
                            .filter(Boolean)
                            .join(' '),
                        )
                        .join(', ')}
                </dd>
              </dl>
              {d.hasKeyboardCollection && (
                <p className="device-list__note">
                  Incluye una colección de teclado: el navegador normalmente la
                  protege y no entrega sus reportes a la página.
                </p>
              )}
              {!d.declaresInputReports && (
                <p className="device-list__note">
                  No declara reportes de entrada.
                </p>
              )}
              {d.opened &&
                (r && r.count > 0 ? (
                  <div>
                    <dl className="device-list__meta">
                      <dt>Reportes</dt>
                      <dd className="device-list__count">{r.count}</dd>
                      <dt>Último ID</dt>
                      <dd>{`0x${r.lastReportId.toString(16).toUpperCase().padStart(2, '0')}`}</dd>
                      <dt>Bytes</dt>
                      <dd>{r.lastLength}</dd>
                      <dt>Datos</dt>
                      <dd className="device-list__hex">{r.lastBytes}</dd>
                    </dl>
                    <p className="device-list__note">
                      Datos crudos: no se interpretan como teclas.
                    </p>
                  </div>
                ) : (
                  <p className="device-list__note">Sin reportes recibidos.</p>
                ))}
            </li>
          )
        })}
      </ul>
      <p className="device-list__note">
        Selección de dispositivo de entrada: no disponible. La fuente de teclas
        sigue siendo Browser Input.
      </p>
    </div>
  )
}
