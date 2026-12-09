import { ANSI_104 } from '../components/keyboard/layouts/ansi-104'
import { ISO_105 } from '../components/keyboard/layouts/iso-105'
import type {
  KeyboardLayout,
  LayoutSelection,
  PhysicalLayout,
} from '../types/keyboard.types'

export const KEYBOARD_LAYOUTS: Readonly<
  Record<PhysicalLayout, KeyboardLayout>
> = { 'ansi-104': ANSI_104, 'iso-105': ISO_105 }

// What Auto shows; NOT a detection result (geometry cannot be detected).
export const DEFAULT_LAYOUT: PhysicalLayout = 'ansi-104'

export const LAYOUT_OPTIONS: readonly {
  value: LayoutSelection
  label: string
}[] = [
  { value: 'auto', label: 'Auto' },
  { value: 'ansi-104', label: 'ANSI 104' },
  { value: 'iso-105', label: 'ISO 105' },
]

export const FUNCTION_ROW_GAP_U = 0.5

// UI Events "Writing System Keys": the only codes getLayoutMap() covers.
export const WRITING_SYSTEM_CODES: ReadonlySet<string> = new Set([
  'Backquote',
  'Backslash',
  'BracketLeft',
  'BracketRight',
  'Comma',
  'Equal',
  'IntlBackslash',
  'IntlRo',
  'IntlYen',
  'Minus',
  'Period',
  'Quote',
  'Semicolon',
  'Slash',
  ...[...'0123456789'].map((d) => `Digit${d}`),
  ...[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map((c) => `Key${c}`),
])
