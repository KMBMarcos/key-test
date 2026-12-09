import { describe, expect, it } from 'vitest'
import type { HidDeviceEntry, HidNoticeKind } from '../types/device.types'
import {
  describeUsage,
  deviceDisplayName,
  formatHexId,
  formatHidNotice,
  formatReportBytes,
  summarizeHid,
} from './hid-format'

const view = (bytes: number[]) => new DataView(new Uint8Array(bytes).buffer)
const entry = (opened: boolean): HidDeviceEntry => ({
  id: 'x',
  vendorId: 1,
  productId: 2,
  productName: 'P',
  collections: [],
  hasKeyboardCollection: false,
  declaresInputReports: false,
  opened,
  pending: null,
  error: null,
  reports: null,
})

describe('hid-format', () => {
  it('formatHexId', () => {
    expect(formatHexId(0x46d)).toBe('0x046D')
    expect(formatHexId(0xc52b)).toBe('0xC52B')
    expect(formatHexId(0)).toBe('0x0000')
  })

  it('formatReportBytes exact, truncated and empty', () => {
    expect(formatReportBytes(view([1, 0, 4, 0]))).toBe('01 00 04 00')
    expect(formatReportBytes(view([]))).toBe('')
    const long = Array.from({ length: 17 }, (_, i) => i)
    const out = formatReportBytes(view(long))
    expect(out.endsWith(' …')).toBe(true)
    expect(out.split(' ').length).toBe(17)
    expect(formatReportBytes(view(long.slice(0, 16)))).not.toContain('…')
  })

  it('describeUsage', () => {
    expect(describeUsage(0x01, 0x02)).toBe('Ratón')
    expect(describeUsage(0x01, 0x06)).toBe('Teclado')
    expect(describeUsage(0x01, 0x07)).toBe('Keypad')
    expect(describeUsage(0x01, 0x04)).toBe('Joystick')
    expect(describeUsage(0x01, 0x05)).toBe('Gamepad')
    expect(describeUsage(0x0c, 0x01)).toBe('Control de consumo (multimedia)')
    expect(describeUsage(0xff00, 0x01)).toBe('Definida por el fabricante')
    expect(describeUsage(0x20, 0x01)).toBe('')
  })

  it('deviceDisplayName', () => {
    expect(deviceDisplayName({ productName: ' Mouse ' })).toBe('Mouse')
    expect(deviceDisplayName({ productName: '  ' })).toBe(
      'Sin nombre de producto',
    )
  })

  it('formatHidNotice covers every kind', () => {
    const kinds: HidNoticeKind[] = [
      'blocked',
      'open-failed',
      'close-failed',
      'busy',
      'unknown',
      'granted',
      'already-granted',
      'cancelled',
      'opened',
      'closed',
      'disconnected',
    ]
    for (const kind of kinds) {
      expect(formatHidNotice({ kind }).length).toBeGreaterThan(0)
    }
    for (const kind of [
      'opened',
      'closed',
      'open-failed',
      'close-failed',
      'busy',
      'disconnected',
    ] as const) {
      expect(formatHidNotice({ kind, deviceName: 'Zed' })).toContain('Zed')
    }
  })

  it('close-failed copy and name fallback', () => {
    expect(formatHidNotice({ kind: 'close-failed', deviceName: 'Zed' })).toBe(
      'Zed: no se pudo cerrar. Inténtalo de nuevo.',
    )
    expect(formatHidNotice({ kind: 'close-failed' })).toContain(
      'El dispositivo',
    )
    expect(formatHidNotice({ kind: 'open-failed' })).toContain('abrir')
  })

  it('summarizeHid branches', () => {
    expect(summarizeHid('unsupported', [])).toBe(
      'No disponible en este navegador',
    )
    expect(summarizeHid('insecure', [])).toBe('Requiere HTTPS o localhost')
    expect(summarizeHid('supported', [])).toBe(
      'Disponible · sin interfaces autorizadas',
    )
    expect(summarizeHid('supported', [entry(false)])).toBe(
      'Disponible · 1 interfaz autorizada',
    )
    expect(summarizeHid('supported', [entry(true), entry(false)])).toBe(
      'Disponible · 2 interfaces autorizadas · 1 abierta',
    )
    expect(summarizeHid('supported', [entry(true), entry(true)])).toBe(
      'Disponible · 2 interfaces autorizadas · 2 abiertas',
    )
  })
})
