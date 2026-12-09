import { describe, expect, it, vi } from 'vitest'
import { normalizeKeyboardEvent, subscribeToKeyboard } from './keyboard.service'

const base = {
  type: 'keydown',
  code: 'KeyA',
  key: 'a',
  location: 0,
  repeat: false,
  timeStamp: 123,
  isComposing: false,
  keyCode: 65,
}

describe('normalizeKeyboardEvent', () => {
  it('N1 normalizes keydown', () => {
    expect(normalizeKeyboardEvent(base)).toEqual({
      type: 'keydown',
      code: 'KeyA',
      key: 'a',
      location: 0,
      repeat: false,
      timestamp: 123,
      source: 'browser',
    })
  })
  it('N2 keeps keyup type', () => {
    expect(normalizeKeyboardEvent({ ...base, type: 'keyup' })?.type).toBe(
      'keyup',
    )
  })
  it('N3 composing -> null', () => {
    expect(normalizeKeyboardEvent({ ...base, isComposing: true })).toBeNull()
  })
  it('N4 keyCode 229 -> null', () => {
    expect(normalizeKeyboardEvent({ ...base, keyCode: 229 })).toBeNull()
  })
  it('N5 empty code -> null', () => {
    expect(normalizeKeyboardEvent({ ...base, code: '' })).toBeNull()
  })
  it('N6 keypress -> null', () => {
    expect(normalizeKeyboardEvent({ ...base, type: 'keypress' })).toBeNull()
  })
  it('N7 preserves location', () => {
    expect(
      normalizeKeyboardEvent({ ...base, code: 'ShiftRight', location: 2 })
        ?.location,
    ).toBe(2)
    expect(
      normalizeKeyboardEvent({ ...base, code: 'NumpadEnter', location: 3 })
        ?.location,
    ).toBe(3)
  })
})

describe('subscribeToKeyboard', () => {
  const setup = () => {
    const win = new EventTarget()
    const doc = new EventTarget()
    const sub = { onInput: vi.fn(), onReleaseAll: vi.fn() }
    const off = subscribeToKeyboard(sub, win, doc)
    const fire = (type: string, extra = {}) => {
      const e = new Event(type, { cancelable: true })
      // type/timeStamp are read-only getters on Event, so shadow them.
      for (const [k, value] of Object.entries({ ...base, ...extra, type })) {
        Object.defineProperty(e, k, { value })
      }
      win.dispatchEvent(e)
      return e
    }
    return { win, doc, sub, off, fire }
  }

  it('S1/S2 forwards normalized keydown and keyup', () => {
    const { sub, fire } = setup()
    fire('keydown')
    fire('keyup')
    expect(sub.onInput).toHaveBeenCalledTimes(2)
    expect(sub.onInput.mock.calls[0][0]).toMatchObject({
      type: 'keydown',
      code: 'KeyA',
      source: 'browser',
    })
    expect(sub.onInput.mock.calls[1][0]).toMatchObject({ type: 'keyup' })
  })
  it('S3 composing events are ignored', () => {
    const { sub, fire } = setup()
    fire('keydown', { isComposing: true })
    expect(sub.onInput).not.toHaveBeenCalled()
  })
  it('S4 window blur releases all', () => {
    const { sub, win } = setup()
    win.dispatchEvent(new Event('blur'))
    expect(sub.onReleaseAll).toHaveBeenCalledTimes(1)
  })
  it('S5 visibilitychange releases all', () => {
    const { sub, doc } = setup()
    doc.dispatchEvent(new Event('visibilitychange'))
    expect(sub.onReleaseAll).toHaveBeenCalledTimes(1)
  })
  it('S6 unsubscribe removes all listeners', () => {
    const { sub, win, doc, off, fire } = setup()
    off()
    fire('keydown')
    fire('keyup')
    win.dispatchEvent(new Event('blur'))
    doc.dispatchEvent(new Event('visibilitychange'))
    expect(sub.onInput).not.toHaveBeenCalled()
    expect(sub.onReleaseAll).not.toHaveBeenCalled()
  })
  it('S7 never prevents default', () => {
    const { fire } = setup()
    expect(fire('keydown').defaultPrevented).toBe(false)
  })
})
