import { describe, expect, it } from 'vitest'
import { ANSI_104 } from '../components/keyboard/layouts/ansi-104'
import { ISO_105 } from '../components/keyboard/layouts/iso-105'
import type { KeyboardInputEvent } from '../types/keyboard.types'
import {
  findKeyByCode,
  formatLayoutMapLabel,
  getKeyStatus,
  resolveLabels,
  resolveLayoutId,
  shouldSuggestIso,
} from './keyboard-mapping'
import {
  createKeyboardSession,
  keyboardSessionReducer,
} from './keyboard-session'

const ev = (type: 'keydown' | 'keyup', code: string): KeyboardInputEvent => ({
  type,
  code,
  key: code,
  location: 0,
  repeat: false,
  timestamp: 1,
  source: 'browser',
})

describe('findKeyByCode', () => {
  it('distinguishes sided and numpad keys', () => {
    expect(findKeyByCode(ANSI_104, 'ShiftLeft')?.location).toBe(1)
    expect(findKeyByCode(ANSI_104, 'ShiftRight')?.location).toBe(2)
    expect(findKeyByCode(ANSI_104, 'Digit1')).not.toBe(
      findKeyByCode(ANSI_104, 'Numpad1'),
    )
    expect(findKeyByCode(ANSI_104, 'Enter')).not.toBe(
      findKeyByCode(ANSI_104, 'NumpadEnter'),
    )
  })
  it('handles IntlBackslash, unknown codes and caching', () => {
    expect(findKeyByCode(ANSI_104, 'IntlBackslash')).toBeUndefined()
    expect(findKeyByCode(ISO_105, 'IntlBackslash')).toBeDefined()
    expect(findKeyByCode(ISO_105, 'F13')).toBeUndefined()
    expect(findKeyByCode(ANSI_104, 'KeyA')).toBe(
      findKeyByCode(ANSI_104, 'KeyA'),
    )
  })
})

describe('getKeyStatus', () => {
  const s = { pressed: new Set(['A']), tested: new Set(['A', 'B']) }
  it('prioritizes pressed over tested over idle', () => {
    expect(getKeyStatus('A', s)).toBe('pressed')
    expect(getKeyStatus('B', s)).toBe('tested')
    expect(getKeyStatus('C', s)).toBe('idle')
  })
  it('works with the session reducer', () => {
    let st = createKeyboardSession()
    st = keyboardSessionReducer(st, {
      type: 'input',
      event: ev('keydown', 'ShiftLeft'),
    })
    expect(getKeyStatus('ShiftLeft', st)).toBe('pressed')
    expect(getKeyStatus('ShiftRight', st)).toBe('idle')
    st = keyboardSessionReducer(st, {
      type: 'input',
      event: ev('keyup', 'ShiftLeft'),
    })
    expect(getKeyStatus('ShiftLeft', st)).toBe('tested')
  })
  it('never returns unavailable for layout keys', () => {
    const st = createKeyboardSession()
    for (const k of ISO_105.keys) {
      expect(getKeyStatus(k.code, st)).not.toBe('unavailable')
    }
  })
})

describe('resolveLayoutId', () => {
  it('maps auto to ansi-104 and passes explicit ids', () => {
    expect(resolveLayoutId('auto')).toBe('ansi-104')
    expect(resolveLayoutId('iso-105')).toBe('iso-105')
    expect(resolveLayoutId('ansi-104')).toBe('ansi-104')
  })
})

describe('shouldSuggestIso', () => {
  it('suggests only when ANSI and IntlBackslash was observed', () => {
    expect(shouldSuggestIso(ANSI_104, { IntlBackslash: 1 })).toBe(true)
    expect(shouldSuggestIso(ANSI_104, { KeyA: 1 })).toBe(false)
    expect(shouldSuggestIso(ISO_105, { IntlBackslash: 1 })).toBe(false)
  })
})

describe('formatLayoutMapLabel', () => {
  it('uppercases single characters only', () => {
    expect(formatLayoutMapLabel('a')).toBe('A')
    expect(formatLayoutMapLabel('ñ')).toBe('Ñ')
    expect(formatLayoutMapLabel('ß')).toBe('ß')
    expect(formatLayoutMapLabel('´')).toBe('´')
    expect(formatLayoutMapLabel('')).toBeNull()
  })
})

describe('resolveLabels', () => {
  it('uses static labels without a map', () => {
    expect(resolveLabels(ANSI_104, null).KeyA).toBe('A')
  })
  it('maps writing-system keys only, with fallback', () => {
    const map = new Map([
      ['KeyA', 'q'],
      ['Enter', 'x'],
      ['Space', 'y'],
    ])
    const l = resolveLabels(ANSI_104, map)
    expect(l.KeyA).toBe('Q')
    expect(l.Enter).toBe('Enter')
    expect(l.Space).toBe('Space')
    expect(l.KeyB).toBe('B')
  })
})
