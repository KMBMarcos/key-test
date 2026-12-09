// lib.dom has no navigator.keyboard.
// Chromium's Keyboard is not an EventTarget: the event methods may be absent.
interface KeyboardLike extends Partial<EventTarget> {
  getLayoutMap(): Promise<Iterable<[string, string]>>
}

type LayoutMap = ReadonlyMap<string, string> | null

// Chromium only (secure context). Elsewhere: no-op, onChange never called.
// onChange is always async (never synchronous inside an effect).
export function subscribeToLayoutMap(
  onChange: (map: LayoutMap) => void,
  keyboard: KeyboardLike | undefined = (
    navigator as Navigator & { keyboard?: KeyboardLike }
  ).keyboard,
): () => void {
  if (typeof keyboard?.getLayoutMap !== 'function') return () => {}
  let cancelled = false
  let latest = 0

  const load = () => {
    const id = ++latest
    const emit = (map: LayoutMap) => {
      if (!cancelled && id === latest) onChange(map)
    }
    let request: Promise<Iterable<[string, string]>>
    try {
      request = keyboard.getLayoutMap()
    } catch {
      request = Promise.reject(new Error('getLayoutMap failed'))
    }
    request
      .then((result) => new Map(result))
      .then(
        (map) => emit(map.size ? map : null),
        () => emit(null),
      )
  }

  if (typeof keyboard.addEventListener === 'function') {
    keyboard.addEventListener('layoutchange', load)
  }
  load()
  return () => {
    cancelled = true
    if (typeof keyboard.removeEventListener === 'function') {
      keyboard.removeEventListener('layoutchange', load)
    }
  }
}
