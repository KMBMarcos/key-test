// lib.dom has no WebHID. Event methods are optional on purpose (Fase 2 navigator.keyboard lesson).
type MaybeEventTarget = Partial<
  Pick<EventTarget, 'addEventListener' | 'removeEventListener'>
>

export interface HidReportInfoLike {
  reportId: number
}
export interface HidCollectionLike {
  usagePage: number
  usage: number
  inputReports?: readonly HidReportInfoLike[]
}
export interface HidDeviceLike extends MaybeEventTarget {
  readonly opened: boolean
  readonly vendorId: number
  readonly productId: number
  readonly productName: string
  readonly collections?: readonly HidCollectionLike[]
  open(): Promise<void>
  close(): Promise<void>
}
export interface HidLike extends MaybeEventTarget {
  getDevices(): Promise<HidDeviceLike[]>
  requestDevice(options: {
    filters: readonly object[]
  }): Promise<HidDeviceLike[]>
}
export interface HidConnectionEventLike extends Event {
  readonly device: HidDeviceLike
}
export interface HidInputReportEventLike extends Event {
  readonly device: HidDeviceLike
  readonly reportId: number
  readonly data: DataView
}

export type HidSupport = 'supported' | 'unsupported' | 'insecure'
export type HidErrorKind = 'blocked' | 'open-failed' | 'busy' | 'unknown'
export type HidNoticeKind =
  | HidErrorKind
  | 'granted'
  | 'already-granted'
  | 'cancelled'
  | 'opened'
  | 'closed'
  | 'close-failed'
  | 'disconnected'
export interface HidNotice {
  kind: HidNoticeKind
  deviceName?: string
}

export interface HidCollectionSummary {
  usagePage: number
  usage: number
  inputReportIds: readonly number[]
}
// Immutable snapshot, built once per HIDDevice object.
export interface HidDeviceInfo {
  // Session-local 'hid-1', 'hid-2'... (no serial exists).
  id: string
  vendorId: number
  productId: number
  productName: string
  collections: readonly HidCollectionSummary[]
  hasKeyboardCollection: boolean
  declaresInputReports: boolean
}
export interface HidReportStats {
  count: number
  lastAt: number
  lastReportId: number
  lastLength: number
  lastBytes: string
}
export interface HidDeviceEntry extends HidDeviceInfo {
  opened: boolean
  pending: 'open' | 'close' | null
  error: HidErrorKind | null
  reports: HidReportStats | null
}
export type HidDeviceStatus =
  'closed' | 'opening' | 'open' | 'receiving' | 'closing' | 'error'
export interface HidState {
  devices: readonly HidDeviceEntry[]
  requesting: boolean
  notice: HidNotice | null
}
export type HidAction =
  | { type: 'enumerated'; devices: HidDeviceInfo[] }
  | { type: 'requestStarted' }
  | { type: 'requestFinished'; devices: HidDeviceInfo[] }
  | { type: 'failed'; error: HidErrorKind; id?: string; op?: 'open' | 'close' }
  | { type: 'disconnected'; id: string }
  | { type: 'pending'; id: string; op: 'open' | 'close' }
  | { type: 'opened'; id: string }
  | { type: 'closed'; id: string }
  | { type: 'reports'; id: string; stats: HidReportStats }
  | { type: 'detached' }
