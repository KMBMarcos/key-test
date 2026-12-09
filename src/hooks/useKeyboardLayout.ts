import { useEffect, useMemo, useState } from 'react'
import { KEYBOARD_LAYOUTS } from '../config/keyboard.config'
import { subscribeToLayoutMap } from '../services/keyboard-layout.service'
import type { KeyboardLayout, LayoutSelection } from '../types/keyboard.types'
import {
  resolveLabels,
  resolveLayoutId,
  shouldSuggestIso,
} from '../utils/keyboard-mapping'

export interface UseKeyboardLayoutResult {
  selection: LayoutSelection
  setSelection: (s: LayoutSelection) => void
  layout: KeyboardLayout
  labels: Readonly<Record<string, string>>
  hasLayoutMap: boolean
  suggestIso: boolean
}

// Use once at app level. Selection is not persisted.
export function useKeyboardLayout(
  observed: Readonly<Record<string, unknown>>,
): UseKeyboardLayoutResult {
  const [selection, setSelection] = useState<LayoutSelection>('auto')
  const [map, setMap] = useState<ReadonlyMap<string, string> | null>(null)
  useEffect(() => subscribeToLayoutMap(setMap), [])
  const layout = KEYBOARD_LAYOUTS[resolveLayoutId(selection)]
  const labels = useMemo(() => resolveLabels(layout, map), [layout, map])
  return {
    selection,
    setSelection,
    layout,
    labels,
    hasLayoutMap: map !== null,
    suggestIso: shouldSuggestIso(layout, observed),
  }
}
