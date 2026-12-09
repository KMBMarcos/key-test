export type KeyStatus = 'idle' | 'pressed' | 'tested' | 'unavailable'

export interface KeyboardKeyDefinition {
  id: string
  code: string
  label: string
  row: number
  /** Left edge in u; omitted = where the previous key in the same row ended. */
  x?: number
  width?: number
  height?: number
  location?: number
  group?: string
}

export interface KeyboardKeyState {
  code: string
  key: string
  location: number
  status: KeyStatus
  lastPressedAt?: number
}

export interface KeyboardInputEvent {
  type: 'keydown' | 'keyup'
  code: string
  key: string
  location: number
  repeat: boolean
  timestamp: number
  source: 'browser' | 'hid'
}

export interface KeyboardSessionState {
  keys: Readonly<Record<string, KeyboardKeyState>>
  pressed: ReadonlySet<string>
  tested: ReadonlySet<string>
  events: readonly KeyboardInputEvent[]
}

export type KeyboardSessionAction =
  | { type: 'input'; event: KeyboardInputEvent }
  | { type: 'releaseAll' }
  | { type: 'reset' }

export interface UseKeyboardResult extends KeyboardSessionState {
  reset: () => void
}

export type PhysicalLayout = 'ansi-104' | 'iso-105'
export type LayoutSelection = 'auto' | PhysicalLayout

export interface KeyboardLayout {
  id: PhysicalLayout
  name: string
  totalKeys: number
  keys: KeyboardKeyDefinition[]
}

export interface KeyboardStats {
  totalKeys: number
  testedKeys: number
  pressedKeys: number
  coverage: number
}

export interface KeyGeometry {
  x: number
  y: number
  width: number
  height: number
  shape: 'rect' | 'iso-enter'
}

export interface LayoutGeometry {
  width: number
  height: number
  keys: ReadonlyMap<string, KeyGeometry>
}
