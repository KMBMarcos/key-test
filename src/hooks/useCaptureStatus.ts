import { useSyncExternalStore } from 'react'

function subscribe(cb: () => void) {
  window.addEventListener('focus', cb)
  window.addEventListener('blur', cb)
  document.addEventListener('visibilitychange', cb)
  return () => {
    window.removeEventListener('focus', cb)
    window.removeEventListener('blur', cb)
    document.removeEventListener('visibilitychange', cb)
  }
}

const getSnapshot = () =>
  document.hasFocus() && document.visibilityState === 'visible'

// An unfocused page receives no key events, so this is the honest capture state.
export function useCaptureStatus(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot)
}
