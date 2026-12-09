import { describe, expect, it, vi } from 'vitest'
import { subscribeToLayoutMap } from './keyboard-layout.service'

class FakeKeyboard extends EventTarget {
  getLayoutMap = vi.fn()
}

const flush = () => new Promise((r) => setTimeout(r, 0))

describe('subscribeToLayoutMap', () => {
  it('is a no-op when unsupported', async () => {
    const onChange = vi.fn()
    subscribeToLayoutMap(onChange, undefined)()
    await flush()
    expect(onChange).not.toHaveBeenCalled()
  })

  it('delivers a Map asynchronously', async () => {
    const kb = new FakeKeyboard()
    kb.getLayoutMap.mockResolvedValue([['KeyA', 'q']])
    const onChange = vi.fn()
    subscribeToLayoutMap(onChange, kb)
    expect(onChange).not.toHaveBeenCalled()
    await flush()
    expect(onChange).toHaveBeenCalledWith(new Map([['KeyA', 'q']]))
  })

  it('delivers null on rejection, sync throw and empty map', async () => {
    const cases = [
      () => Promise.reject(new DOMException('no', 'SecurityError')),
      () => {
        throw new Error('boom')
      },
      () => Promise.resolve([]),
    ]
    for (const impl of cases) {
      const kb = new FakeKeyboard()
      kb.getLayoutMap.mockImplementation(impl)
      const onChange = vi.fn()
      subscribeToLayoutMap(onChange, kb)
      await flush()
      expect(onChange).toHaveBeenCalledExactlyOnceWith(null)
    }
  })

  it('re-fetches on layoutchange', async () => {
    const kb = new FakeKeyboard()
    kb.getLayoutMap.mockResolvedValueOnce([['KeyA', 'a']])
    kb.getLayoutMap.mockResolvedValueOnce([['KeyA', 'q']])
    const onChange = vi.fn()
    subscribeToLayoutMap(onChange, kb)
    await flush()
    kb.dispatchEvent(new Event('layoutchange'))
    await flush()
    expect(kb.getLayoutMap).toHaveBeenCalledTimes(2)
    expect(onChange).toHaveBeenLastCalledWith(new Map([['KeyA', 'q']]))
  })

  it('stops after unsubscribe', async () => {
    const kb = new FakeKeyboard()
    kb.getLayoutMap.mockResolvedValue([['KeyA', 'a']])
    const onChange = vi.fn()
    const off = subscribeToLayoutMap(onChange, kb)
    off()
    await flush()
    kb.dispatchEvent(new Event('layoutchange'))
    await flush()
    expect(onChange).not.toHaveBeenCalled()
    expect(kb.getLayoutMap).toHaveBeenCalledTimes(1)
  })

  describe('keyboard without EventTarget methods (real Chromium)', () => {
    it('does not throw and still delivers the Map', async () => {
      const kb = { getLayoutMap: vi.fn().mockResolvedValue([['KeyA', 'q']]) }
      const onChange = vi.fn()
      expect(() => subscribeToLayoutMap(onChange, kb)).not.toThrow()
      await flush()
      expect(onChange).toHaveBeenCalledExactlyOnceWith(new Map([['KeyA', 'q']]))
    })

    it('unsubscribe does not throw', () => {
      const kb = { getLayoutMap: vi.fn().mockResolvedValue([['KeyA', 'q']]) }
      const off = subscribeToLayoutMap(vi.fn(), kb)
      expect(() => off()).not.toThrow()
    })

    it('ignores a late response after unsubscribe', async () => {
      let resolve!: (v: [string, string][]) => void
      const kb = {
        getLayoutMap: vi.fn().mockReturnValue(
          new Promise((r) => {
            resolve = r
          }),
        ),
      }
      const onChange = vi.fn()
      subscribeToLayoutMap(onChange, kb)()
      resolve([['KeyA', 'q']])
      await flush()
      expect(onChange).not.toHaveBeenCalled()
    })
  })

  it('ignores an older response that resolves after a newer one', async () => {
    const kb = new FakeKeyboard()
    let resolveOld!: (v: [string, string][]) => void
    kb.getLayoutMap.mockReturnValueOnce(
      new Promise((r) => {
        resolveOld = r
      }),
    )
    kb.getLayoutMap.mockResolvedValueOnce([['KeyA', 'new']])
    const onChange = vi.fn()
    subscribeToLayoutMap(onChange, kb)
    kb.dispatchEvent(new Event('layoutchange'))
    await flush()
    resolveOld([['KeyA', 'old']])
    await flush()
    expect(onChange).toHaveBeenCalledExactlyOnceWith(new Map([['KeyA', 'new']]))
  })
})
