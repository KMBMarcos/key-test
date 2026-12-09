import type {
  KeyboardLayout,
  KeyboardSessionState,
  KeyboardStats,
} from '../types/keyboard.types'

export function computeKeyboardStats(
  layout: KeyboardLayout,
  s: Pick<KeyboardSessionState, 'pressed' | 'tested'>,
): KeyboardStats {
  let testedKeys = 0
  let pressedKeys = 0
  for (const { code } of layout.keys) {
    if (s.tested.has(code)) testedKeys++
    if (s.pressed.has(code)) pressedKeys++
  }
  const totalKeys = layout.totalKeys
  // Truncated to 0.1 with integer math so 100 only when every key is tested (29/50*100 = 57.999…).
  const coverage =
    totalKeys === 0 ? 0 : Math.floor((testedKeys * 1000) / totalKeys) / 10
  return { totalKeys, testedKeys, pressedKeys, coverage }
}
