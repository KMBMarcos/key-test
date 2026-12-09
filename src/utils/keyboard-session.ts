import type {
  KeyboardKeyState,
  KeyboardSessionAction,
  KeyboardSessionState,
} from '../types/keyboard.types'

export const MAX_RECENT_EVENTS = 50

const MODIFIER_CODES = new Set([
  'ShiftLeft',
  'ShiftRight',
  'ControlLeft',
  'ControlRight',
  'AltLeft',
  'AltRight',
  'MetaLeft',
  'MetaRight',
])

export function createKeyboardSession(): KeyboardSessionState {
  return { keys: {}, pressed: new Set(), tested: new Set(), events: [] }
}

// Never adds to `tested`: a keyup was not seen for these keys.
function releaseWithoutTesting(
  state: KeyboardSessionState,
  codes: Iterable<string>,
): KeyboardSessionState {
  const pressed = new Set(state.pressed)
  const keys = { ...state.keys }
  for (const c of codes) {
    pressed.delete(c)
    keys[c] = { ...keys[c], status: state.tested.has(c) ? 'tested' : 'idle' }
  }
  return { ...state, pressed, keys }
}

export function keyboardSessionReducer(
  state: KeyboardSessionState,
  action: KeyboardSessionAction,
): KeyboardSessionState {
  switch (action.type) {
    case 'reset':
      return createKeyboardSession()
    case 'releaseAll':
      return state.pressed.size === 0
        ? state
        : releaseWithoutTesting(state, [...state.pressed])
    case 'input': {
      const { event } = action
      const events = [event, ...state.events].slice(0, MAX_RECENT_EVENTS)
      const { code } = event
      const prev = state.keys[code]

      if (event.type === 'keydown') {
        if (event.repeat && state.pressed.has(code)) return { ...state, events }
        const pressed = new Set(state.pressed).add(code)
        const key: KeyboardKeyState = {
          code,
          key: event.key,
          location: event.location,
          status: 'pressed',
          lastPressedAt: event.timestamp,
        }
        return {
          ...state,
          events,
          pressed,
          keys: { ...state.keys, [code]: key },
        }
      }

      const pressed = new Set(state.pressed)
      pressed.delete(code)
      const tested = new Set(state.tested).add(code)
      const key: KeyboardKeyState = {
        code,
        key: event.key,
        location: event.location,
        status: 'tested',
        lastPressedAt: prev?.lastPressedAt,
      }
      let next: KeyboardSessionState = {
        ...state,
        events,
        pressed,
        tested,
        keys: { ...state.keys, [code]: key },
      }
      // macOS sends no keyup for keys released while Cmd is held.
      if (code === 'MetaLeft' || code === 'MetaRight') {
        const stuck = [...next.pressed].filter((c) => !MODIFIER_CODES.has(c))
        if (stuck.length > 0) next = releaseWithoutTesting(next, stuck)
      }
      return next
    }
  }
}
