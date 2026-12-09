import { describe, expect, it } from 'vitest'
import { ANSI_104 } from '../components/keyboard/layouts/ansi-104'
import { ISO_105 } from '../components/keyboard/layouts/iso-105'
import type { KeyboardLayout } from '../types/keyboard.types'
import { computeKeyboardStats } from './keyboard-stats'

const sets = (tested: string[] = [], pressed: string[] = []) => ({
  tested: new Set(tested),
  pressed: new Set(pressed),
})
const codes = (l: KeyboardLayout, n: number) =>
  l.keys.slice(0, n).map((k) => k.code)

describe('computeKeyboardStats', () => {
  it('empty session', () => {
    expect(computeKeyboardStats(ANSI_104, sets())).toEqual({
      totalKeys: 104,
      testedKeys: 0,
      pressedKeys: 0,
      coverage: 0,
    })
  })

  it('ISO total is 105', () => {
    expect(computeKeyboardStats(ISO_105, sets()).totalKeys).toBe(105)
  })

  it('52/104 -> 50', () => {
    expect(
      computeKeyboardStats(ANSI_104, sets(codes(ANSI_104, 52))).coverage,
    ).toBe(50)
  })

  it('all ANSI codes -> 100', () => {
    const s = computeKeyboardStats(ANSI_104, sets(codes(ANSI_104, 104)))
    expect(s.testedKeys).toBe(104)
    expect(s.coverage).toBe(100)
  })

  it('103/104 -> 99, not 100', () => {
    expect(
      computeKeyboardStats(ANSI_104, sets(codes(ANSI_104, 103))).coverage,
    ).toBe(99)
  })

  it('1/104 -> 0.9', () => {
    expect(
      computeKeyboardStats(ANSI_104, sets(codes(ANSI_104, 1))).coverage,
    ).toBe(0.9)
  })

  it('float trap: 29/50 -> exactly 58', () => {
    const layout: KeyboardLayout = {
      id: 'ansi-104',
      name: 'fake',
      totalKeys: 50,
      keys: Array.from({ length: 50 }, (_, i) => ({
        id: `k${i}`,
        code: `K${i}`,
        label: `${i}`,
        row: 0,
      })),
    }
    expect(computeKeyboardStats(layout, sets(codes(layout, 29))).coverage).toBe(
      58,
    )
  })

  it('pressed-only key is not tested', () => {
    const s = computeKeyboardStats(ANSI_104, sets([], ['KeyA']))
    expect(s.testedKeys).toBe(0)
    expect(s.pressedKeys).toBe(1)
  })

  it('key in both sets counts in both', () => {
    const s = computeKeyboardStats(ANSI_104, sets(['KeyA'], ['KeyA']))
    expect(s.testedKeys).toBe(1)
    expect(s.pressedKeys).toBe(1)
  })

  it('ignores out-of-layout codes', () => {
    const s = computeKeyboardStats(
      ANSI_104,
      sets(['MediaPlayPause', 'F13'], ['MediaPlayPause', 'F13']),
    )
    expect(s.testedKeys).toBe(0)
    expect(s.pressedKeys).toBe(0)
  })

  it('IntlBackslash counts only on ISO', () => {
    const state = sets(['IntlBackslash'])
    expect(computeKeyboardStats(ANSI_104, state).testedKeys).toBe(0)
    expect(computeKeyboardStats(ISO_105, state).testedKeys).toBe(1)
  })

  it('zero total -> coverage 0, not NaN', () => {
    const empty: KeyboardLayout = {
      id: 'ansi-104',
      name: 'empty',
      totalKeys: 0,
      keys: [],
    }
    expect(computeKeyboardStats(empty, sets()).coverage).toBe(0)
  })
})
