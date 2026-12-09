import {
  DEFAULT_LAYOUT,
  FUNCTION_ROW_GAP_U,
  WRITING_SYSTEM_CODES,
} from '../config/keyboard.config'
import type {
  KeyboardKeyDefinition,
  KeyboardLayout,
  KeyboardSessionState,
  KeyGeometry,
  KeyStatus,
  LayoutGeometry,
  LayoutSelection,
  PhysicalLayout,
} from '../types/keyboard.types'

const indexCache = new WeakMap<
  KeyboardLayout,
  Map<string, KeyboardKeyDefinition>
>()

export function findKeyByCode(
  layout: KeyboardLayout,
  code: string,
): KeyboardKeyDefinition | undefined {
  let index = indexCache.get(layout)
  if (!index) {
    index = new Map(layout.keys.map((key) => [key.code, key]))
    indexCache.set(layout, index)
  }
  return index.get(code)
}

export function getKeyStatus(
  code: string,
  s: Pick<KeyboardSessionState, 'pressed' | 'tested'>,
): KeyStatus {
  if (s.pressed.has(code)) return 'pressed'
  return s.tested.has(code) ? 'tested' : 'idle'
}

export function getLayoutGeometry(layout: KeyboardLayout): LayoutGeometry {
  const cursor: number[] = []
  const keys = new Map<string, KeyGeometry>()
  let width = 0
  let height = 0
  for (const def of layout.keys) {
    const x = def.x ?? cursor[def.row] ?? 0
    const w = def.width ?? 1
    const h = def.height ?? 1
    const y = def.row === 0 ? 0 : def.row + FUNCTION_ROW_GAP_U
    cursor[def.row] = x + w
    width = Math.max(width, x + w)
    height = Math.max(height, y + h)
    keys.set(def.id, {
      x,
      y,
      width: w,
      height: h,
      shape: def.code === 'Enter' && h === 2 ? 'iso-enter' : 'rect',
    })
  }
  return { width, height, keys }
}

export function resolveLayoutId(selection: LayoutSelection): PhysicalLayout {
  return selection === 'auto' ? DEFAULT_LAYOUT : selection
}

// A pressed IntlBackslash is a suggestion only (could be another keyboard).
export function shouldSuggestIso(
  layout: KeyboardLayout,
  observed: Readonly<Record<string, unknown>>,
): boolean {
  return !findKeyByCode(layout, 'IntlBackslash') && 'IntlBackslash' in observed
}

export function formatLayoutMapLabel(value: string): string | null {
  if (value === '') return null
  const upper = value.toLocaleUpperCase()
  return upper.length === 1 ? upper : value
}

export function resolveLabels(
  layout: KeyboardLayout,
  layoutMap: ReadonlyMap<string, string> | null,
): Readonly<Record<string, string>> {
  const labels: Record<string, string> = {}
  for (const def of layout.keys) {
    const mapped =
      layoutMap && WRITING_SYSTEM_CODES.has(def.code)
        ? formatLayoutMapLabel(layoutMap.get(def.code) ?? '')
        : null
    labels[def.code] = mapped ?? def.label
  }
  return labels
}
