import { describe, expect, it } from 'vitest'
import { KEYBOARD_LAYOUTS } from '../../../config/keyboard.config'
import { getLayoutGeometry } from '../../../utils/keyboard-mapping'
import { ANSI_104 } from './ansi-104'
import { ISO_105 } from './iso-105'

const GROUPS = ['function', 'alphanumeric', 'navigation', 'arrows', 'numpad']
const WIDTHS = [1, 1.25, 1.5, 1.75, 2, 2.25, 2.75, 6.25]
const ansiCodes = ANSI_104.keys.map((k) => k.code)

describe.each([
  [ANSI_104, 104],
  [ISO_105, 105],
])('layout $id', (layout, count) => {
  const { keys } = layout
  const g = getLayoutGeometry(layout)

  it('has the expected key count', () => {
    expect(keys.length).toBe(layout.totalKeys)
    expect(keys.length).toBe(count)
    expect(KEYBOARD_LAYOUTS[layout.id]).toBe(layout)
  })

  it('has unique ids and codes, id === code', () => {
    expect(new Set(keys.map((k) => k.code)).size).toBe(count)
    expect(keys.every((k) => k.id === k.code)).toBe(true)
  })

  it('has valid row, width, height, group', () => {
    for (let r = 0; r <= 5; r++) {
      expect(keys.some((k) => k.row === r)).toBe(true)
    }
    for (const k of keys) {
      expect(Number.isInteger(k.row) && k.row >= 0 && k.row <= 5).toBe(true)
      expect(WIDTHS).toContain(k.width ?? 1)
      expect(GROUPS).toContain(k.group)
    }
    const tall = keys.filter((k) => k.height === 2).map((k) => k.code)
    expect(tall.sort()).toEqual(
      layout.id === 'iso-105'
        ? ['Enter', 'NumpadAdd', 'NumpadEnter']
        : ['NumpadAdd', 'NumpadEnter'],
    )
    expect(keys.every((k) => [undefined, 2].includes(k.height))).toBe(true)
  })

  it('has correct locations', () => {
    const loc = (code: string) => keys.find((k) => k.code === code)?.location
    for (const m of ['Shift', 'Control', 'Alt', 'Meta']) {
      expect(loc(`${m}Left`)).toBe(1)
      expect(loc(`${m}Right`)).toBe(2)
    }
    for (const k of keys) {
      if (k.code.startsWith('Numpad')) expect(k.location).toBe(3)
    }
    expect(loc('NumLock')).toBeUndefined()
  })

  it('has no overlapping rects and stays within 22.5 x 6.5', () => {
    const rects = [...g.keys.entries()]
    expect(g.width).toBe(22.5)
    expect(g.height).toBe(6.5)
    for (const [, r] of rects) {
      expect(r.x + r.width).toBeLessThanOrEqual(22.5)
      expect(r.y + r.height).toBeLessThanOrEqual(6.5)
    }
    for (let i = 0; i < rects.length; i++) {
      for (let j = i + 1; j < rects.length; j++) {
        const [a, b] = [rects[i][1], rects[j][1]]
        const overlap =
          a.x < b.x + b.width &&
          b.x < a.x + a.width &&
          a.y < b.y + b.height &&
          b.y < a.y + a.height
        expect(overlap, `${rects[i][0]} vs ${rects[j][0]}`).toBe(false)
      }
    }
  })

  it('ends every alphanumeric row and F12 at 15u; clusters start right', () => {
    for (let r = 1; r <= 5; r++) {
      const ends = keys
        // ISO Enter is defined on row 2 but also occupies row 3.
        .filter(
          (k) =>
            k.group === 'alphanumeric' &&
            (k.row === r || (k.row === r - 1 && k.height === 2)),
        )
        .map((k) => {
          const x = g.keys.get(k.id)!
          return x.x + x.width
        })
      expect(Math.max(...ends), `row ${r}`).toBe(15)
    }
    const f12 = g.keys.get('F12')!
    expect(f12.x + f12.width).toBe(15)
    expect(g.keys.get('Insert')!.x).toBe(15.25)
    expect(g.keys.get('NumLock')!.x).toBe(18.5)
  })

  it('matches the label snapshot', () => {
    expect(
      Object.fromEntries(keys.map((k) => [k.code, k.label])),
    ).toMatchSnapshot()
  })
})

describe('layout differences', () => {
  it('ISO codes = ANSI codes + IntlBackslash; ANSI has no Intl*', () => {
    expect([...ISO_105.keys.map((k) => k.code)].sort()).toEqual(
      [...ansiCodes, 'IntlBackslash'].sort(),
    )
    expect(ansiCodes.some((c) => c.startsWith('Intl'))).toBe(false)
  })

  it('ISO Enter is an L shape at 13.75 x 1.25 x 2', () => {
    const e = getLayoutGeometry(ISO_105).keys.get('Enter')
    expect(e).toMatchObject({
      x: 13.75,
      width: 1.25,
      height: 2,
      shape: 'iso-enter',
    })
  })

  it('ANSI Enter is a 2.25u rect', () => {
    const e = getLayoutGeometry(ANSI_104).keys.get('Enter')
    expect(e).toMatchObject({ width: 2.25, height: 1, shape: 'rect' })
  })
})
