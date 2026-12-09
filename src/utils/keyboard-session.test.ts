import { describe, expect, it } from 'vitest'
import type {
  KeyboardInputEvent,
  KeyboardSessionAction,
  KeyboardSessionState,
} from '../types/keyboard.types'
import {
  MAX_RECENT_EVENTS,
  createKeyboardSession,
  keyboardSessionReducer,
} from './keyboard-session'

let t = 0
const ev = (
  type: 'keydown' | 'keyup',
  code: string,
  extra: Partial<KeyboardInputEvent> = {},
): KeyboardSessionAction => ({
  type: 'input',
  event: {
    type,
    code,
    key: code,
    location: 0,
    repeat: false,
    timestamp: ++t,
    source: 'browser',
    ...extra,
  },
})
const down = (c: string, x?: Partial<KeyboardInputEvent>) => ev('keydown', c, x)
const up = (c: string, x?: Partial<KeyboardInputEvent>) => ev('keyup', c, x)

function assertInvariant(s: KeyboardSessionState) {
  for (const [code, k] of Object.entries(s.keys)) {
    expect(k.status).toBe(
      s.pressed.has(code) ? 'pressed' : s.tested.has(code) ? 'tested' : 'idle',
    )
  }
  for (const c of [...s.pressed, ...s.tested]) expect(s.keys).toHaveProperty(c)
}

function run(...actions: KeyboardSessionAction[]) {
  let s = createKeyboardSession()
  for (const a of actions) {
    s = keyboardSessionReducer(s, a)
    assertInvariant(s)
  }
  return s
}

describe('keyboardSessionReducer', () => {
  it('R1 keydown -> pressed, not tested', () => {
    const s = run(down('KeyA'))
    expect(s.pressed.has('KeyA')).toBe(true)
    expect(s.tested.has('KeyA')).toBe(false)
    expect(s.keys.KeyA.status).toBe('pressed')
  })

  it('R2 down+up -> tested, not pressed', () => {
    const s = run(down('KeyA'), up('KeyA'))
    expect(s.pressed.has('KeyA')).toBe(false)
    expect(s.tested.has('KeyA')).toBe(true)
    expect(s.keys.KeyA.status).toBe('tested')
  })

  it('R3 keydown alone is not tested', () => {
    expect(run(down('KeyA')).tested.size).toBe(0)
  })

  it('R4 repeats change only events and never count', () => {
    const base = run(down('KeyA'))
    const s = run(
      down('KeyA'),
      ...Array.from({ length: 5 }, () => down('KeyA', { repeat: true })),
      up('KeyA'),
    )
    expect(s.tested.size).toBe(1)
    const r = keyboardSessionReducer(base, down('KeyA', { repeat: true }))
    expect(r.keys).toBe(base.keys)
    expect(r.pressed).toBe(base.pressed)
    expect(r.events.length).toBe(2)
  })

  it('R5 repeat without prior keydown -> pressed', () => {
    expect(run(down('KeyA', { repeat: true })).pressed.has('KeyA')).toBe(true)
  })

  it('R6 double non-repeat keydown counts once', () => {
    const s = run(down('KeyA'), down('KeyA'), up('KeyA'))
    expect(s.tested.size).toBe(1)
    expect(s.pressed.size).toBe(0)
  })

  it('R7 left/right duplicates are independent', () => {
    for (const [a, b, la, lb] of [
      ['ShiftLeft', 'ShiftRight', 1, 2],
      ['Enter', 'NumpadEnter', 0, 3],
    ] as const) {
      const s = run(down(a, { location: la }), up(a, { location: la }))
      expect(s.keys[a].status).toBe('tested')
      expect(s.keys[a].location).toBe(la)
      expect(s.keys[b]).toBeUndefined()
      const s2 = run(down(b, { location: lb }))
      expect(s2.keys[b].location).toBe(lb)
      expect(s2.keys[a]).toBeUndefined()
    }
  })

  it('R8 orphan keyup -> tested', () => {
    const s = run(up('PrintScreen'))
    expect(s.tested.has('PrintScreen')).toBe(true)
    expect(s.keys.PrintScreen.status).toBe('tested')
  })

  it('R9 releaseAll never marks tested', () => {
    let s = run(down('KeyA'), down('KeyB'), up('KeyB'), down('KeyB'))
    s = keyboardSessionReducer(s, { type: 'releaseAll' })
    assertInvariant(s)
    expect(s.keys.KeyA.status).toBe('idle')
    expect(s.tested.has('KeyA')).toBe(false)
    expect(s.keys.KeyB.status).toBe('tested')
    expect(s.pressed.size).toBe(0)
    expect(keyboardSessionReducer(s, { type: 'releaseAll' })).toBe(s)
  })

  it('R10 Meta keyup releases non-modifier keys only', () => {
    const s = run(
      down('KeyA'),
      down('ShiftLeft'),
      down('MetaLeft'),
      up('MetaLeft'),
    )
    expect(s.keys.KeyA.status).toBe('idle')
    expect(s.tested.has('KeyA')).toBe(false)
    expect(s.keys.ShiftLeft.status).toBe('pressed')
    expect(s.keys.MetaLeft.status).toBe('tested')
  })

  it('R11 reset -> empty session', () => {
    const s = run(down('KeyA'), up('KeyA'), { type: 'reset' })
    expect(s).toEqual(createKeyboardSession())
  })

  it('R12 events buffer is bounded, newest first', () => {
    const s = run(
      ...Array.from({ length: 60 }, (_, i) =>
        down('KeyA', { repeat: i > 0, key: String(i) }),
      ),
    )
    expect(s.events.length).toBe(MAX_RECENT_EVENTS)
    expect(s.events[0].key).toBe('59')
  })

  it('R13 same code, different key -> one entry, latest key', () => {
    const s = run(
      down('KeyA', { key: 'a' }),
      up('KeyA', { key: 'a' }),
      down('KeyA', { key: 'A' }),
    )
    expect(Object.keys(s.keys)).toEqual(['KeyA'])
    expect(s.keys.KeyA.key).toBe('A')
  })
})
