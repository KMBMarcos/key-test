import type {
  HidConnectionEventLike,
  HidDeviceInfo,
  HidDeviceLike,
  HidErrorKind,
  HidInputReportEventLike,
  HidLike,
  HidSupport,
} from '../types/device.types'

// No side effects at import. Event methods are always guarded (Fase 2 crash lesson).

export function getHid(nav: Navigator = navigator): HidLike | undefined {
  const hid = (nav as Navigator & { hid?: HidLike }).hid
  return typeof hid?.getDevices === 'function' &&
    typeof hid.requestDevice === 'function'
    ? hid
    : undefined
}

export function getHidSupport(
  nav: Navigator = navigator,
  secure: boolean = globalThis.isSecureContext,
): HidSupport {
  if (getHid(nav)) return 'supported'
  return secure === false ? 'insecure' : 'unsupported'
}

const errorName = (e: unknown): string | undefined =>
  typeof e === 'object' && e !== null
    ? (e as { name?: string }).name
    : undefined

export function getAuthorizedDevices(hid: HidLike): Promise<HidDeviceLike[]> {
  try {
    return Promise.resolve(hid.getDevices())
  } catch (e) {
    return Promise.reject(e)
  }
}

// Must be called synchronously from the click handler (user activation).
// No exclusionFilters: an empty array is a TypeError.
export function requestDevices(hid: HidLike): Promise<HidDeviceLike[]> {
  try {
    return Promise.resolve(hid.requestDevice({ filters: [] }))
  } catch (e) {
    return Promise.reject(e)
  }
}

export async function openDevice(d: HidDeviceLike): Promise<void> {
  if (d.opened) return
  try {
    await d.open()
  } catch (e) {
    if (errorName(e) === 'InvalidStateError' && d.opened) return
    throw e
  }
}

export async function closeDevice(d: HidDeviceLike): Promise<void> {
  if (!d.opened) return
  try {
    await d.close()
  } catch (e) {
    if (errorName(e) === 'InvalidStateError') return
    throw e
  }
}

function listen(
  target: Partial<
    Pick<EventTarget, 'addEventListener' | 'removeEventListener'>
  >,
  type: string,
  handler: (e: Event) => void,
): () => void {
  if (typeof target.addEventListener === 'function') {
    target.addEventListener(type, handler)
  }
  return () => {
    if (typeof target.removeEventListener === 'function') {
      target.removeEventListener(type, handler)
    }
  }
}

export function subscribeToHidConnections(
  hid: HidLike,
  h: {
    onConnect(d: HidDeviceLike): void
    onDisconnect(d: HidDeviceLike): void
  },
): () => void {
  const offs = [
    listen(hid, 'connect', (e) =>
      h.onConnect((e as HidConnectionEventLike).device),
    ),
    listen(hid, 'disconnect', (e) =>
      h.onDisconnect((e as HidConnectionEventLike).device),
    ),
  ]
  return () => offs.forEach((off) => off())
}

export function subscribeToInputReports(
  d: HidDeviceLike,
  onReport: (e: HidInputReportEventLike) => void,
): () => void {
  return listen(d, 'inputreport', (e) => onReport(e as HidInputReportEventLike))
}

export function describeDevice(d: HidDeviceLike, id: string): HidDeviceInfo {
  const collections = (d.collections ?? []).map((c) => ({
    usagePage: c.usagePage,
    usage: c.usage,
    inputReportIds: (c.inputReports ?? []).map((r) => r.reportId),
  }))
  return {
    id,
    vendorId: d.vendorId,
    productId: d.productId,
    productName: d.productName ?? '',
    collections,
    hasKeyboardCollection: collections.some(
      (c) =>
        (c.usagePage === 0x01 && (c.usage === 0x06 || c.usage === 0x07)) ||
        c.usagePage === 0x07,
    ),
    declaresInputReports: collections.some((c) => c.inputReportIds.length > 0),
  }
}

export function classifyHidError(e: unknown): HidErrorKind {
  switch (errorName(e)) {
    case 'SecurityError':
    case 'NotAllowedError':
      return 'blocked'
    case 'NetworkError':
      return 'open-failed'
    case 'InvalidStateError':
    case 'AbortError':
      return 'busy'
    default:
      return 'unknown'
  }
}
