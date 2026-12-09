import { describe, expect, it, vi } from 'vitest'
import type {
  HidCollectionLike,
  HidDeviceLike,
  HidLike,
} from '../types/device.types'
import {
  classifyHidError,
  closeDevice,
  describeDevice,
  getAuthorizedDevices,
  getHidSupport,
  openDevice,
  requestDevices,
  subscribeToHidConnections,
  subscribeToInputReports,
} from './hid.service'

class FakeHid extends EventTarget {
  getDevices = vi.fn()
  requestDevice = vi.fn()
}

class FakeDevice extends EventTarget {
  opened = false
  vendorId = 1
  productId = 2
  productName = 'Dev'
  open = vi.fn()
  close = vi.fn()
}

const err = (name: string) => Object.assign(new Error(name), { name })
const nav = (hid?: unknown) => ({ hid }) as unknown as Navigator
const dev = (o: Partial<HidDeviceLike> = {}): HidDeviceLike => ({
  opened: false,
  vendorId: 1,
  productId: 2,
  productName: 'Dev',
  open: vi.fn(),
  close: vi.fn(),
  ...o,
})
const withEvent = (type: string, props: object) => {
  const e = new Event(type)
  for (const [k, v] of Object.entries(props)) {
    Object.defineProperty(e, k, { value: v })
  }
  return e
}

describe('getHidSupport', () => {
  it('covers the support matrix', () => {
    expect(getHidSupport(nav(), true)).toBe('unsupported')
    expect(getHidSupport(nav(), false)).toBe('insecure')
    expect(getHidSupport(nav({ getDevices: () => {} }), true)).toBe(
      'unsupported',
    )
    expect(getHidSupport(nav(new FakeHid()), true)).toBe('supported')
    const getter = Object.defineProperty({}, 'hid', { get: () => undefined })
    expect(getHidSupport(getter as Navigator, true)).toBe('unsupported')
  })
})

describe('requestDevices', () => {
  it('calls requestDevice synchronously with exactly { filters: [] }', async () => {
    const hid = new FakeHid()
    const d = dev()
    hid.requestDevice.mockResolvedValue([d])
    const p = requestDevices(hid)
    expect(hid.requestDevice).toHaveBeenCalledTimes(1)
    const arg = hid.requestDevice.mock.calls[0][0]
    expect(arg).toEqual({ filters: [] })
    expect('exclusionFilters' in arg).toBe(false)
    expect(await p).toEqual([d])
  })

  it('passes [] through and classifies rejections', async () => {
    const hid = new FakeHid()
    hid.requestDevice.mockResolvedValueOnce([])
    expect(await requestDevices(hid)).toEqual([])
    hid.requestDevice.mockRejectedValueOnce(err('SecurityError'))
    const e = await requestDevices(hid).catch((x) => x)
    expect(classifyHidError(e)).toBe('blocked')
  })

  it('turns a synchronous throw into a rejection', async () => {
    const hid = new FakeHid()
    hid.requestDevice.mockImplementation(() => {
      throw err('NotAllowedError')
    })
    await expect(requestDevices(hid)).rejects.toThrow()
  })
})

describe('getAuthorizedDevices', () => {
  it('resolves, and rejects on rejection or sync throw', async () => {
    const hid = new FakeHid()
    hid.getDevices.mockResolvedValueOnce([])
    expect(await getAuthorizedDevices(hid)).toEqual([])
    hid.getDevices.mockRejectedValueOnce(err('SecurityError'))
    const e = await getAuthorizedDevices(hid).catch((x) => x)
    expect(classifyHidError(e)).toBe('blocked')
    hid.getDevices.mockImplementation(() => {
      throw new Error('boom')
    })
    await expect(getAuthorizedDevices(hid)).rejects.toThrow('boom')
  })
})

describe('openDevice', () => {
  it('skips an already opened device', async () => {
    const d = new FakeDevice()
    d.opened = true
    await openDevice(d)
    expect(d.open).not.toHaveBeenCalled()
  })

  it('opens', async () => {
    const d = new FakeDevice()
    d.open.mockResolvedValue(undefined)
    await openDevice(d)
    expect(d.open).toHaveBeenCalledTimes(1)
  })

  it('tolerates InvalidStateError only when already opened', async () => {
    const a = new FakeDevice()
    a.open.mockImplementation(async () => {
      a.opened = true
      throw err('InvalidStateError')
    })
    await expect(openDevice(a)).resolves.toBeUndefined()
    const b = new FakeDevice()
    b.open.mockRejectedValue(err('InvalidStateError'))
    await expect(openDevice(b)).rejects.toThrow()
  })

  it('rejects NetworkError, classified open-failed', async () => {
    const d = new FakeDevice()
    d.open.mockRejectedValue(err('NetworkError'))
    const e = await openDevice(d).catch((x) => x)
    expect(classifyHidError(e)).toBe('open-failed')
  })
})

describe('closeDevice', () => {
  it('does nothing when not opened', async () => {
    const d = new FakeDevice()
    await closeDevice(d)
    expect(d.close).not.toHaveBeenCalled()
  })

  it('closes, swallows InvalidStateError, rethrows others', async () => {
    const d = new FakeDevice()
    d.opened = true
    d.close.mockResolvedValueOnce(undefined)
    await closeDevice(d)
    expect(d.close).toHaveBeenCalledTimes(1)
    d.close.mockRejectedValueOnce(err('InvalidStateError'))
    await expect(closeDevice(d)).resolves.toBeUndefined()
    d.close.mockRejectedValueOnce(err('NetworkError'))
    await expect(closeDevice(d)).rejects.toThrow()
  })
})

describe('subscribeToHidConnections', () => {
  it('calls handlers until unsubscribed', () => {
    const hid = new FakeHid()
    const onConnect = vi.fn()
    const onDisconnect = vi.fn()
    const off = subscribeToHidConnections(hid, { onConnect, onDisconnect })
    const d = dev()
    hid.dispatchEvent(withEvent('connect', { device: d }))
    hid.dispatchEvent(withEvent('disconnect', { device: d }))
    expect(onConnect).toHaveBeenCalledWith(d)
    expect(onDisconnect).toHaveBeenCalledWith(d)
    off()
    hid.dispatchEvent(withEvent('connect', { device: d }))
    expect(onConnect).toHaveBeenCalledTimes(1)
  })

  it('does not throw on a plain object without event methods', () => {
    const hid: HidLike = { getDevices: vi.fn(), requestDevice: vi.fn() }
    let off = () => {}
    expect(() => {
      off = subscribeToHidConnections(hid, {
        onConnect: vi.fn(),
        onDisconnect: vi.fn(),
      })
    }).not.toThrow()
    expect(() => off()).not.toThrow()
  })
})

describe('subscribeToInputReports', () => {
  it('calls the handler until unsubscribed', () => {
    const d = new FakeDevice()
    const onReport = vi.fn()
    const off = subscribeToInputReports(d, onReport)
    const e = withEvent('inputreport', { reportId: 1 })
    d.dispatchEvent(e)
    expect(onReport).toHaveBeenCalledWith(e)
    off()
    d.dispatchEvent(withEvent('inputreport', { reportId: 2 }))
    expect(onReport).toHaveBeenCalledTimes(1)
  })

  it('does not throw on a plain-object device', () => {
    let off = () => {}
    expect(() => {
      off = subscribeToInputReports(dev(), vi.fn())
    }).not.toThrow()
    expect(() => off()).not.toThrow()
  })
})

describe('describeDevice', () => {
  const col = (
    usagePage: number,
    usage: number,
    ids?: number[],
  ): HidCollectionLike => ({
    usagePage,
    usage,
    inputReports: ids?.map((reportId) => ({ reportId })),
  })

  it('keeps id and empty productName', () => {
    const info = describeDevice(dev({ productName: '' }), 'hid-7')
    expect(info.id).toBe('hid-7')
    expect(info.productName).toBe('')
  })

  it('tolerates missing collections and inputReports', () => {
    const none = describeDevice(dev(), 'a')
    expect(none.collections).toEqual([])
    expect(none.declaresInputReports).toBe(false)
    const noReports = describeDevice(dev({ collections: [col(1, 2)] }), 'b')
    expect(noReports.collections[0].inputReportIds).toEqual([])
    expect(noReports.declaresInputReports).toBe(false)
  })

  it('detects keyboard collections', () => {
    const kb = (c: HidCollectionLike) =>
      describeDevice(dev({ collections: [c] }), 'x').hasKeyboardCollection
    expect(kb(col(0x01, 0x06))).toBe(true)
    expect(kb(col(0x01, 0x07))).toBe(true)
    expect(kb(col(0x07, 0x00))).toBe(true)
    expect(kb(col(0x0c, 0x01))).toBe(false)
    expect(kb(col(0xff00, 0x01))).toBe(false)
  })

  it('reports declared input reports', () => {
    const info = describeDevice(
      dev({ collections: [col(0xff00, 1, [0x11])] }),
      'x',
    )
    expect(info.declaresInputReports).toBe(true)
    expect(info.collections[0].inputReportIds).toEqual([0x11])
  })
})

describe('classifyHidError', () => {
  it('maps names', () => {
    expect(classifyHidError(err('SecurityError'))).toBe('blocked')
    expect(classifyHidError(err('NotAllowedError'))).toBe('blocked')
    expect(classifyHidError(err('NetworkError'))).toBe('open-failed')
    expect(classifyHidError(err('InvalidStateError'))).toBe('busy')
    expect(classifyHidError(err('AbortError'))).toBe('busy')
    expect(classifyHidError(err('Other'))).toBe('unknown')
    expect(classifyHidError('x')).toBe('unknown')
    expect(classifyHidError(null)).toBe('unknown')
    expect(classifyHidError(undefined)).toBe('unknown')
  })
})
