import { describe, expect, it } from 'vitest'
import {
  createKeyboardSession,
  keyboardSessionReducer,
} from '../utils/keyboard-session'
import { subscribeToKeyboard } from './keyboard.service'

// Real listeners -> real reducer, with fake window/document targets.
function setup() {
  const win = new EventTarget()
  const doc = new EventTarget()
  let state = createKeyboardSession()
  subscribeToKeyboard(
    {
      onInput: (event) =>
        (state = keyboardSessionReducer(state, { type: 'input', event })),
      onReleaseAll: () =>
        (state = keyboardSessionReducer(state, { type: 'releaseAll' })),
    },
    win,
    doc,
  )
  let t = 0
  const key = (type: string, code: string, extra = {}) => {
    const e = new Event(type)
    const props = {
      code,
      key: code,
      location: 0,
      repeat: false,
      isComposing: false,
      keyCode: 1,
      ...extra,
      type,
      timeStamp: ++t,
    }
    for (const [k, value] of Object.entries(props)) {
      Object.defineProperty(e, k, { value })
    }
    win.dispatchEvent(e)
  }
  return { win, doc, key, get: () => state }
}

describe('keyboard service + session integration', () => {
  it('keydown -> pressed, keyup -> tested; repeats never double-count', () => {
    const { key, get } = setup()
    key('keydown', 'KeyA')
    expect(get().pressed.has('KeyA')).toBe(true)
    expect(get().tested.has('KeyA')).toBe(false)
    key('keydown', 'KeyA', { repeat: true })
    key('keyup', 'KeyA')
    expect(get().pressed.size).toBe(0)
    expect([...get().tested]).toEqual(['KeyA'])
  })
  it('blur and visibilitychange release without marking tested', () => {
    const { key, win, doc, get } = setup()
    key('keydown', 'KeyA')
    win.dispatchEvent(new Event('blur'))
    expect(get().pressed.size).toBe(0)
    expect(get().tested.size).toBe(0)
    key('keydown', 'KeyB')
    doc.dispatchEvent(new Event('visibilitychange'))
    expect(get().pressed.size).toBe(0)
    expect(get().tested.size).toBe(0)
  })
  it('Meta keyup releases other held keys without testing them; IME ignored', () => {
    const { key, get } = setup()
    key('keydown', 'MetaLeft', { location: 1 })
    key('keydown', 'KeyA')
    key('keydown', 'KeyB', { isComposing: true })
    key('keyup', 'MetaLeft', { location: 1 })
    expect(get().pressed.has('KeyA')).toBe(false)
    expect(get().tested.has('KeyA')).toBe(false)
    expect(get().tested.has('MetaLeft')).toBe(true)
    expect(get().keys).not.toHaveProperty('KeyB')
  })
})
