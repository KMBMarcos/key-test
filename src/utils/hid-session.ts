import type {
  HidAction,
  HidDeviceEntry,
  HidDeviceInfo,
  HidDeviceStatus,
  HidReportStats,
  HidState,
} from '../types/device.types'
import { formatReportBytes } from './hid-format'

export function createHidState(): HidState {
  return { devices: [], requesting: false, notice: null }
}

const toEntry = (info: HidDeviceInfo): HidDeviceEntry => ({
  ...info,
  opened: false,
  pending: null,
  error: null,
  reports: null,
})

// Existing entries are kept untouched; only unknown ids are appended.
function merge(
  state: HidState,
  infos: HidDeviceInfo[],
): { devices: readonly HidDeviceEntry[]; added: number } {
  const known = new Set(state.devices.map((d) => d.id))
  const fresh = infos.filter((i, n) => {
    if (known.has(i.id) || infos.findIndex((x) => x.id === i.id) !== n) {
      return false
    }
    return true
  })
  return {
    devices: fresh.length
      ? [...state.devices, ...fresh.map(toEntry)]
      : state.devices,
    added: fresh.length,
  }
}

function update(
  state: HidState,
  id: string,
  patch: (d: HidDeviceEntry) => Partial<HidDeviceEntry>,
  notice?: (d: HidDeviceEntry) => HidState['notice'],
): HidState {
  const entry = state.devices.find((d) => d.id === id)
  if (!entry) return state
  return {
    ...state,
    devices: state.devices.map((d) =>
      d === entry ? { ...d, ...patch(d) } : d,
    ),
    notice: notice ? notice(entry) : state.notice,
  }
}

export function hidReducer(state: HidState, action: HidAction): HidState {
  switch (action.type) {
    case 'enumerated': {
      const { devices } = merge(state, action.devices)
      return devices === state.devices ? state : { ...state, devices }
    }
    case 'requestStarted':
      return { ...state, requesting: true }
    case 'requestFinished': {
      const { devices, added } = merge(state, action.devices)
      const kind =
        action.devices.length === 0
          ? 'cancelled'
          : added === 0
            ? 'already-granted'
            : 'granted'
      return { devices, requesting: false, notice: { kind } }
    }
    case 'failed': {
      if (action.id === undefined) {
        return {
          ...state,
          requesting: false,
          notice: { kind: action.error },
        }
      }
      // A failed close leaves the device open: keep opened/reports, no error state.
      if (action.op === 'close') {
        return update(
          state,
          action.id,
          () => ({ pending: null }),
          (d) => ({
            kind: 'close-failed',
            deviceName: d.productName.trim() || undefined,
          }),
        )
      }
      return update(
        state,
        action.id,
        () => ({ error: action.error, pending: null }),
        (d) => ({
          kind: action.error,
          deviceName: d.productName.trim() || undefined,
        }),
      )
    }
    case 'disconnected': {
      const entry = state.devices.find((d) => d.id === action.id)
      if (!entry) return state
      return {
        ...state,
        devices: state.devices.filter((d) => d !== entry),
        notice: {
          kind: 'disconnected',
          deviceName: entry.productName.trim() || undefined,
        },
      }
    }
    case 'pending':
      return update(state, action.id, () => ({
        pending: action.op,
        error: null,
      }))
    case 'opened':
      return update(
        state,
        action.id,
        () => ({ opened: true, pending: null, error: null, reports: null }),
        (d) => ({
          kind: 'opened',
          deviceName: d.productName.trim() || undefined,
        }),
      )
    case 'closed':
      return update(
        state,
        action.id,
        () => ({ opened: false, pending: null, error: null, reports: null }),
        (d) => ({
          kind: 'closed',
          deviceName: d.productName.trim() || undefined,
        }),
      )
    case 'reports': {
      const entry = state.devices.find((d) => d.id === action.id)
      if (!entry?.opened) return state
      return update(state, action.id, () => ({ reports: action.stats }))
    }
    case 'detached':
      return {
        ...state,
        devices: state.devices.map((d) =>
          d.opened || d.pending ? { ...d, opened: false, pending: null } : d,
        ),
      }
  }
}

export function getDeviceStatus(entry: HidDeviceEntry): HidDeviceStatus {
  if (entry.pending === 'open') return 'opening'
  if (entry.pending === 'close') return 'closing'
  if (entry.opened && entry.reports && entry.reports.count > 0) {
    return 'receiving'
  }
  if (entry.opened) return 'open'
  if (entry.error) return 'error'
  return 'closed'
}

export function accumulateReport(
  prev: HidReportStats | null,
  e: { reportId: number; data: DataView; timeStamp: number },
): HidReportStats {
  return {
    count: (prev?.count ?? 0) + 1,
    lastAt: e.timeStamp,
    lastReportId: e.reportId,
    lastLength: e.data.byteLength,
    lastBytes: formatReportBytes(e.data),
  }
}
