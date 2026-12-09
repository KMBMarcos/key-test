import { describe, expect, it } from 'vitest'
import { formatEventKey, formatEventTime, formatLocation } from './event-format'

describe('event-format', () => {
  it('formatLocation', () => {
    expect([0, 1, 2, 3].map(formatLocation)).toEqual([
      'STANDARD',
      'LEFT',
      'RIGHT',
      'NUMPAD',
    ])
    expect(formatLocation(7)).toBe('7')
  })

  it('formatEventKey', () => {
    expect(formatEventKey(' ')).toBe('" "')
    expect(formatEventKey('')).toBe('""')
    expect(formatEventKey('a')).toBe('a')
    expect(formatEventKey('Shift')).toBe('Shift')
  })

  it('formatEventTime', () => {
    expect(formatEventTime(12345.6789)).toBe('12.346')
    expect(formatEventTime(0)).toBe('0.000')
  })
})
