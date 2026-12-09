import type {
  KeyboardKeyDefinition,
  KeyboardLayout,
} from '../../../types/keyboard.types'

type Opts = Partial<KeyboardKeyDefinition>

const k = (
  row: number,
  group: string,
  code: string,
  label: string,
  o: Opts = {},
): KeyboardKeyDefinition => ({ id: code, code, label, row, group, ...o })

const letters = (row: number, chars: string) =>
  [...chars].map((c) => k(row, 'alphanumeric', `Key${c}`, c))

const side = (location: number): Opts => ({ location })
const np = (code: string, label: string, o: Opts = {}) =>
  k(0, 'numpad', code, label, { location: 3, ...o })
const numpad = (row: number, x: number, ...items: [string, string, Opts?][]) =>
  items.map(([c, l, o], i) =>
    np(c, l, { row, ...(i === 0 ? { x } : {}), ...o }),
  )

const keys: KeyboardKeyDefinition[] = [
  k(0, 'function', 'Escape', 'Esc', { x: 0 }),
  k(0, 'function', 'F1', 'F1', { x: 2 }),
  k(0, 'function', 'F2', 'F2'),
  k(0, 'function', 'F3', 'F3'),
  k(0, 'function', 'F4', 'F4'),
  k(0, 'function', 'F5', 'F5', { x: 6.5 }),
  k(0, 'function', 'F6', 'F6'),
  k(0, 'function', 'F7', 'F7'),
  k(0, 'function', 'F8', 'F8'),
  k(0, 'function', 'F9', 'F9', { x: 11 }),
  k(0, 'function', 'F10', 'F10'),
  k(0, 'function', 'F11', 'F11'),
  k(0, 'function', 'F12', 'F12'),
  k(0, 'function', 'PrintScreen', 'PrtSc', { x: 15.25 }),
  k(0, 'function', 'ScrollLock', 'ScrLk'),
  k(0, 'function', 'Pause', 'Pause'),

  k(1, 'alphanumeric', 'Backquote', '`', { x: 0 }),
  ...[...'1234567890'].map((d) => k(1, 'alphanumeric', `Digit${d}`, d)),
  k(1, 'alphanumeric', 'Minus', '-'),
  k(1, 'alphanumeric', 'Equal', '='),
  k(1, 'alphanumeric', 'Backspace', 'Backspace', { width: 2 }),
  k(1, 'navigation', 'Insert', 'Ins', { x: 15.25 }),
  k(1, 'navigation', 'Home', 'Home'),
  k(1, 'navigation', 'PageUp', 'PgUp'),
  k(1, 'numpad', 'NumLock', 'Num', { x: 18.5 }),
  np('NumpadDivide', '/', { row: 1 }),
  np('NumpadMultiply', '*', { row: 1 }),
  np('NumpadSubtract', '-', { row: 1 }),

  k(2, 'alphanumeric', 'Tab', 'Tab', { x: 0, width: 1.5 }),
  ...letters(2, 'QWERTYUIOP'),
  k(2, 'alphanumeric', 'BracketLeft', '['),
  k(2, 'alphanumeric', 'BracketRight', ']'),
  k(2, 'alphanumeric', 'Enter', 'Enter', { x: 13.75, width: 1.25, height: 2 }),
  k(2, 'navigation', 'Delete', 'Del', { x: 15.25 }),
  k(2, 'navigation', 'End', 'End'),
  k(2, 'navigation', 'PageDown', 'PgDn'),
  ...numpad(
    2,
    18.5,
    ['Numpad7', '7'],
    ['Numpad8', '8'],
    ['Numpad9', '9'],
    ['NumpadAdd', '+', { height: 2 }],
  ),

  k(3, 'alphanumeric', 'CapsLock', 'Caps', { x: 0, width: 1.75 }),
  ...letters(3, 'ASDFGHJKL'),
  k(3, 'alphanumeric', 'Semicolon', ';'),
  k(3, 'alphanumeric', 'Quote', "'"),
  k(3, 'alphanumeric', 'Backslash', '\\'),
  ...numpad(3, 18.5, ['Numpad4', '4'], ['Numpad5', '5'], ['Numpad6', '6']),

  k(4, 'alphanumeric', 'ShiftLeft', 'Shift', { x: 0, width: 1.25, ...side(1) }),
  k(4, 'alphanumeric', 'IntlBackslash', '\\'),
  ...letters(4, 'ZXCVBNM'),
  k(4, 'alphanumeric', 'Comma', ','),
  k(4, 'alphanumeric', 'Period', '.'),
  k(4, 'alphanumeric', 'Slash', '/'),
  k(4, 'alphanumeric', 'ShiftRight', 'Shift', { width: 2.75, ...side(2) }),
  k(4, 'arrows', 'ArrowUp', '↑', { x: 16.25 }),
  ...numpad(
    4,
    18.5,
    ['Numpad1', '1'],
    ['Numpad2', '2'],
    ['Numpad3', '3'],
    ['NumpadEnter', 'Enter', { height: 2 }],
  ),

  k(5, 'alphanumeric', 'ControlLeft', 'Ctrl', {
    x: 0,
    width: 1.25,
    ...side(1),
  }),
  k(5, 'alphanumeric', 'MetaLeft', 'Meta', { width: 1.25, ...side(1) }),
  k(5, 'alphanumeric', 'AltLeft', 'Alt', { width: 1.25, ...side(1) }),
  k(5, 'alphanumeric', 'Space', 'Space', { width: 6.25 }),
  k(5, 'alphanumeric', 'AltRight', 'Alt', { width: 1.25, ...side(2) }),
  k(5, 'alphanumeric', 'MetaRight', 'Meta', { width: 1.25, ...side(2) }),
  k(5, 'alphanumeric', 'ContextMenu', 'Menu', { width: 1.25 }),
  k(5, 'alphanumeric', 'ControlRight', 'Ctrl', { width: 1.25, ...side(2) }),
  k(5, 'arrows', 'ArrowLeft', '←', { x: 15.25 }),
  k(5, 'arrows', 'ArrowDown', '↓'),
  k(5, 'arrows', 'ArrowRight', '→'),
  ...numpad(5, 18.5, ['Numpad0', '0', { width: 2 }], ['NumpadDecimal', '.']),
]

export const ISO_105: KeyboardLayout = {
  id: 'iso-105',
  name: 'ISO 105',
  totalKeys: keys.length,
  keys,
}
