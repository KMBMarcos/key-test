import { useCallback, useEffect, useReducer } from 'react'
import { subscribeToKeyboard } from '../services/keyboard.service'
import type { UseKeyboardResult } from '../types/keyboard.types'
import {
  createKeyboardSession,
  keyboardSessionReducer,
} from '../utils/keyboard-session'

// Use once at app level.
export function useKeyboard(): UseKeyboardResult {
  const [state, dispatch] = useReducer(
    keyboardSessionReducer,
    undefined,
    createKeyboardSession,
  )
  useEffect(
    () =>
      subscribeToKeyboard({
        onInput: (event) => dispatch({ type: 'input', event }),
        onReleaseAll: () => dispatch({ type: 'releaseAll' }),
      }),
    [],
  )
  const reset = useCallback(() => dispatch({ type: 'reset' }), [])
  return { ...state, reset }
}
