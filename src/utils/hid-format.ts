import type {
  HidDeviceInfo,
  HidNotice,
  HidSupport,
} from '../types/device.types'

export function formatHexId(n: number): string {
  return `0x${n.toString(16).toUpperCase().padStart(4, '0')}`
}

export function formatReportBytes(view: DataView, max = 16): string {
  const shown = Math.min(view.byteLength, max)
  const hex = Array.from({ length: shown }, (_, i) =>
    view.getUint8(i).toString(16).toUpperCase().padStart(2, '0'),
  ).join(' ')
  return view.byteLength > max ? `${hex} …` : hex
}

const USAGES: Record<string, string> = {
  '1:2': 'Ratón',
  '1:4': 'Joystick',
  '1:5': 'Gamepad',
  '1:6': 'Teclado',
  '1:7': 'Keypad',
  '12:1': 'Control de consumo (multimedia)',
}

export function describeUsage(page: number, usage: number): string {
  if (page >= 0xff00) return 'Definida por el fabricante'
  return USAGES[`${page}:${usage}`] ?? ''
}

export function deviceDisplayName(info: Pick<HidDeviceInfo, 'productName'>) {
  return info.productName.trim() || 'Sin nombre de producto'
}

export function formatHidNotice(notice: HidNotice): string {
  const n = notice.deviceName || 'El dispositivo'
  switch (notice.kind) {
    case 'granted':
      return 'Permiso concedido. Abre cada interfaz para ver si envía reportes.'
    case 'already-granted':
      return 'Ese dispositivo ya estaba autorizado.'
    case 'cancelled':
      return 'No se seleccionó ningún dispositivo.'
    case 'blocked':
      return 'El navegador bloqueó WebHID (política de permisos o falta de clic directo).'
    case 'opened':
      return `${n}: abierto. Esperando reportes.`
    case 'closed':
      return `${n}: cerrado.`
    case 'close-failed':
      return `${n}: no se pudo cerrar. Inténtalo de nuevo.`
    case 'open-failed':
      return `${n}: no se pudo abrir (puede estar en uso o bloqueado por el sistema).`
    case 'busy':
      return `${n}: ocupado; inténtalo de nuevo.`
    case 'disconnected':
      return `${n} se desconectó y se quitó de la lista.`
    case 'unknown':
      return 'Error inesperado de WebHID.'
  }
}

export function summarizeHid(support: HidSupport): string {
  return support === 'supported' ? 'Disponible' : 'No disponible'
}
