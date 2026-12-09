import { describe, expect, it } from 'vitest'
import type {
  HidAction,
  HidDeviceInfo,
  HidReportStats,
  HidState,
} from '../types/device.types'
import {
  accumulateReport,
  createHidState,
  getDeviceStatus,
  hidReducer,
} from './hid-session'

const info = (id: string, name = id): HidDeviceInfo => ({
  id,
  vendorId: 1,
  productId: 2,
  productName: name,
  collections: [],
  hasKeyboardCollection: false,
  declaresInputReports: true,
})
const stats = (count = 1): HidReportStats => ({
  count,
  lastAt: 1,
  lastReportId: 0,
  lastLength: 1,
  lastBytes: '01',
})
const run = (actions: HidAction[], from = createHidState()) =>
  actions.reduce(hidReducer, from)
const first = (s: HidState) => s.devices[0]

describe('hidReducer', () => {
  it('enumerated merges without duplicates and keeps existing state', () => {
    let s = run([{ type: 'enumerated', devices: [info('a')] }])
    s = run(
      [
        { type: 'opened', id: 'a' },
        { type: 'enumerated', devices: [info('a'), info('b'), info('b')] },
      ],
      s,
    )
    expect(s.devices.map((d) => d.id)).toEqual(['a', 'b'])
    expect(s.devices[0].opened).toBe(true)
    const same = hidReducer(s, { type: 'enumerated', devices: [info('a')] })
    expect(same).toBe(s)
  })

  it('request flow', () => {
    let s = run([{ type: 'requestStarted' }])
    expect(s.requesting).toBe(true)
    s = hidReducer(s, { type: 'requestFinished', devices: [] })
    expect(s.requesting).toBe(false)
    expect(s.notice?.kind).toBe('cancelled')
    s = hidReducer(s, { type: 'requestFinished', devices: [info('a')] })
    expect(s.notice?.kind).toBe('granted')
    s = hidReducer(s, { type: 'requestFinished', devices: [info('a')] })
    expect(s.notice?.kind).toBe('already-granted')
    expect(s.devices).toHaveLength(1)
  })

  it('failed without id sets notice and clears requesting', () => {
    const s = run([
      { type: 'requestStarted' },
      { type: 'failed', error: 'blocked' },
    ])
    expect(s.requesting).toBe(false)
    expect(s.notice).toEqual({ kind: 'blocked' })
  })

  it('pending, opened, closed', () => {
    let s = run([{ type: 'enumerated', devices: [info('a', 'Dev')] }])
    s = hidReducer(s, { type: 'pending', id: 'a', op: 'open' })
    expect(getDeviceStatus(first(s))).toBe('opening')
    s = hidReducer(s, { type: 'opened', id: 'a' })
    expect(getDeviceStatus(first(s))).toBe('open')
    expect(first(s).reports).toBeNull()
    expect(s.notice).toEqual({ kind: 'opened', deviceName: 'Dev' })
    s = hidReducer(s, { type: 'pending', id: 'a', op: 'close' })
    expect(getDeviceStatus(first(s))).toBe('closing')
    s = hidReducer(s, { type: 'closed', id: 'a' })
    expect(getDeviceStatus(first(s))).toBe('closed')
    expect(s.notice?.kind).toBe('closed')
  })

  it('opened clears error and resets reports', () => {
    let s = run([
      { type: 'enumerated', devices: [info('a')] },
      { type: 'failed', error: 'open-failed', id: 'a' },
    ])
    expect(getDeviceStatus(first(s))).toBe('error')
    expect(first(s).pending).toBeNull()
    s = run(
      [
        { type: 'opened', id: 'a' },
        { type: 'reports', id: 'a', stats: stats() },
        { type: 'closed', id: 'a' },
        { type: 'opened', id: 'a' },
      ],
      s,
    )
    expect(first(s).error).toBeNull()
    expect(first(s).reports).toBeNull()
  })

  it('failed close keeps the device open and reports accumulating', () => {
    let s = run([
      { type: 'enumerated', devices: [info('a', 'Dev')] },
      { type: 'opened', id: 'a' },
      { type: 'reports', id: 'a', stats: stats() },
      { type: 'pending', id: 'a', op: 'close' },
    ])
    s = hidReducer(s, {
      type: 'failed',
      error: 'open-failed',
      id: 'a',
      op: 'close',
    })
    expect(first(s).opened).toBe(true)
    expect(first(s).pending).toBeNull()
    expect(first(s).error).toBeNull()
    expect(getDeviceStatus(first(s))).toBe('receiving')
    expect(s.notice).toEqual({ kind: 'close-failed', deviceName: 'Dev' })
    const more = { ...stats(), count: 5 }
    s = hidReducer(s, { type: 'reports', id: 'a', stats: more })
    expect(first(s).reports?.count).toBe(5)
    // opened without reports yet stays 'open', never 'error'
    const o = run([
      { type: 'enumerated', devices: [info('b')] },
      { type: 'opened', id: 'b' },
      { type: 'failed', error: 'unknown', id: 'b', op: 'close' },
    ])
    expect(getDeviceStatus(first(o))).toBe('open')
  })

  it('reports: ignored unless opened, receiving when opened', () => {
    const s = run([{ type: 'enumerated', devices: [info('a')] }])
    expect(hidReducer(s, { type: 'reports', id: 'a', stats: stats() })).toBe(s)
    const o = hidReducer(s, { type: 'opened', id: 'a' })
    const r = hidReducer(o, { type: 'reports', id: 'a', stats: stats() })
    expect(getDeviceStatus(first(r))).toBe('receiving')
  })

  it('disconnected removes entry with notice; unknown id is a no-op', () => {
    const s = run([{ type: 'enumerated', devices: [info('a', 'Dev')] }])
    const d = hidReducer(s, { type: 'disconnected', id: 'a' })
    expect(d.devices).toHaveLength(0)
    expect(d.notice).toEqual({ kind: 'disconnected', deviceName: 'Dev' })
    expect(hidReducer(s, { type: 'disconnected', id: 'zz' })).toBe(s)
  })

  it('detached closes everything', () => {
    const s = run([
      { type: 'enumerated', devices: [info('a'), info('b')] },
      { type: 'opened', id: 'a' },
      { type: 'pending', id: 'b', op: 'open' },
      { type: 'detached' },
    ])
    expect(s.devices.every((d) => !d.opened && d.pending === null)).toBe(true)
  })

  it('unknown ids are no-ops', () => {
    const s = run([{ type: 'enumerated', devices: [info('a')] }])
    for (const a of [
      { type: 'opened', id: 'zz' },
      { type: 'closed', id: 'zz' },
      { type: 'pending', id: 'zz', op: 'open' },
      { type: 'failed', error: 'unknown', id: 'zz' },
      { type: 'reports', id: 'zz', stats: stats() },
    ] as HidAction[]) {
      expect(hidReducer(s, a)).toBe(s)
    }
  })

  it('invariant: receiving only with opened and count > 0', () => {
    const actions: HidAction[] = [
      { type: 'opened', id: 'a' },
      { type: 'closed', id: 'a' },
      { type: 'pending', id: 'a', op: 'open' },
      { type: 'pending', id: 'a', op: 'close' },
      { type: 'failed', error: 'busy', id: 'a' },
      { type: 'reports', id: 'a', stats: stats(0) },
      { type: 'reports', id: 'a', stats: stats(3) },
      { type: 'detached' },
      { type: 'enumerated', devices: [info('a')] },
    ]
    let s = run([{ type: 'enumerated', devices: [info('a')] }])
    // Deterministic pseudo-random walk over the action set.
    let seed = 7
    for (let i = 0; i < 500; i++) {
      seed = (seed * 1103515245 + 12345) % 2147483648
      s = hidReducer(s, actions[seed % actions.length])
      for (const d of s.devices) {
        if (getDeviceStatus(d) === 'receiving') {
          expect(d.opened).toBe(true)
          expect(d.reports?.count ?? 0).toBeGreaterThan(0)
        }
      }
    }
  })
})

describe('accumulateReport', () => {
  it('increments and captures last report data', () => {
    const data = new DataView(new Uint8Array([1, 2, 3]).buffer)
    const a = accumulateReport(null, { reportId: 5, data, timeStamp: 10 })
    const b = accumulateReport(a, { reportId: 6, data, timeStamp: 20 })
    expect(a.count).toBe(1)
    expect(b).toEqual({
      count: 2,
      lastAt: 20,
      lastReportId: 6,
      lastLength: 3,
      lastBytes: '01 02 03',
    })
  })
})
