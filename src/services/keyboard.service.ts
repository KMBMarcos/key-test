import type { KeyboardInputEvent } from '../types/keyboard.types'

export const BROWSER_INPUT_LABEL = 'Browser Input'

type KeyboardEventLike = Pick<
  KeyboardEvent,
  | 'type'
  | 'code'
  | 'key'
  | 'location'
  | 'repeat'
  | 'timeStamp'
  | 'isComposing'
  | 'keyCode'
>

export function normalizeKeyboardEvent(
  e: KeyboardEventLike,
): KeyboardInputEvent | null {
  if (e.type !== 'keydown' && e.type !== 'keyup') return null
  // keyCode 229 (deprecated) is the only reliable IME-keydown signal.
  if (e.isComposing || e.keyCode === 229 || e.code === '') return null
  return {
    type: e.type,
    code: e.code,
    key: e.key,
    location: e.location,
    repeat: e.repeat,
    timestamp: e.timeStamp,
    source: 'browser',
  }
}

export interface KeyboardSubscriber {
  onInput: (event: KeyboardInputEvent) => void
  onReleaseAll: () => void
}

// Events are captured from any target, including editable ones (no inputs
// exist yet; revisit in Fase 3 if text fields are added, see privacy §13).
// Never calls preventDefault/stopPropagation: browser shortcuts must work.
export function subscribeToKeyboard(
  subscriber: KeyboardSubscriber,
  win: EventTarget = window,
  doc: EventTarget = document,
): () => void {
  const opts = { capture: true, passive: true }
  const onKey = (e: Event) => {
    const n = normalizeKeyboardEvent(e as KeyboardEvent)
    if (n) subscriber.onInput(n)
  }
  const onRelease = () => subscriber.onReleaseAll()

  win.addEventListener('keydown', onKey, opts)
  win.addEventListener('keyup', onKey, opts)
  win.addEventListener('blur', onRelease)
  doc.addEventListener('visibilitychange', onRelease)
  return () => {
    win.removeEventListener('keydown', onKey, opts)
    win.removeEventListener('keyup', onKey, opts)
    win.removeEventListener('blur', onRelease)
    doc.removeEventListener('visibilitychange', onRelease)
  }
}
