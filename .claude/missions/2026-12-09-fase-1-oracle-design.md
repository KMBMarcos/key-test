# ORACLE design — Fase 1 capture engine (extract of ORACLE report; COMMANDER rulings at the end)

## Repo facts
React 19, TS 6, Vite 8. Prettier: no semicolons, single quotes. ESLint: globals.browser, react-hooks, react-refresh. `src/hooks`, `src/services`, `src/types`, `src/utils` hold only `.gitkeep`. App.tsx is a static placeholder. No test runner.
Standard `code` values are already location-specific (ShiftLeft/ShiftRight, Enter/NumpadEnter, Digit1/Numpad1) so state keyed by `code` separates L/R duplicates; `location` is informational.

## 1. Types — `src/types/keyboard.types.ts`
Spec §8 types verbatim (Prettier style) plus additions:

```ts
export type KeyStatus = 'idle' | 'pressed' | 'tested' | 'unavailable'

export interface KeyboardKeyDefinition { /* verbatim from docs/fases/fase-1 §8 "Tecla" */ }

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

// Additions (engine state)
export interface KeyboardSessionState {
  keys: Readonly<Record<string, KeyboardKeyState>> // by code; only codes seen this session
  pressed: ReadonlySet<string>
  tested: ReadonlySet<string>
  events: readonly KeyboardInputEvent[] // newest first, length <= MAX_RECENT_EVENTS
}

export type KeyboardSessionAction =
  | { type: 'input'; event: KeyboardInputEvent }
  | { type: 'releaseAll' } // blur / visibilitychange
  | { type: 'reset' }

export interface UseKeyboardResult extends KeyboardSessionState {
  reset: () => void
}
```
Invariant (asserted in tests): for every code in `keys`, `keys[code].status === (pressed.has(code) ? 'pressed' : tested.has(code) ? 'tested' : 'idle')`; `pressed` and `tested` contain only codes in `keys`. Engine never produces `unavailable`.

## 2. Pure core — `src/utils/keyboard-session.ts` (no React, no DOM)
```ts
export const MAX_RECENT_EVENTS = 50
const MODIFIER_CODES = new Set(['ShiftLeft','ShiftRight','ControlLeft','ControlRight','AltLeft','AltRight','MetaLeft','MetaRight'])
export function createKeyboardSession(): KeyboardSessionState // { keys: {}, pressed: new Set(), tested: new Set(), events: [] }
export function keyboardSessionReducer(state, action): KeyboardSessionState
function releaseWithoutTesting(state, codes: Iterable<string>): KeyboardSessionState
```
`releaseWithoutTesting` copies `pressed` and `keys`; for each code removes it from `pressed` and sets `keys[c] = { ...keys[c], status: state.tested.has(c) ? 'tested' : 'idle' }`; NEVER adds to `tested`.
Every `input` action first computes `events = [event, ...state.events].slice(0, MAX_RECENT_EVENTS)` (includes repeats).

Transition table:
| # | Action / condition | pressed | tested | keys[code] | Notes |
|---|---|---|---|---|---|
| T1 | keydown, repeat=false, code not pressed | add | unchanged | `{code,key,location,status:'pressed',lastPressedAt:timestamp}` | normal press |
| T2 | keydown, repeat=true, code already pressed | unchanged | unchanged | unchanged | only `events` changes; never counts |
| T3 | keydown, repeat=true, code NOT pressed | add | unchanged | same as T1 | held before focus / after blur clear; re-lights |
| T4 | keydown, repeat=false, code already pressed | stays | unchanged | same as T1 (refresh key/location/lastPressedAt) | previous keyup lost; no count |
| T5 | keyup, code pressed | delete | add | `{code,key,location,status:'tested',lastPressedAt: prev?.lastPressedAt}` | tested |
| T6 | keyup, code NOT pressed (orphan) | unchanged | add | same as T5 | orphan keyup counts as tested (e.g. Windows PrintScreen) |
| T7 | keyup of MetaLeft/MetaRight (after T5/T6) | also `releaseWithoutTesting` for every other pressed code NOT in MODIFIER_CODES | unchanged | prior status (idle/tested) | macOS: no keyup for keys released while Cmd held |
| T8 | `releaseAll` | `releaseWithoutTesting(state, state.pressed)` | unchanged | back to prior status (tested if previously tested else idle) | a key whose keyup was never seen does NOT become tested. If `pressed.size === 0` return the SAME `state` reference |
| T9 | `reset` | empty | empty | `{}` | `events` also empty; returns `createKeyboardSession()` |

Same `code` different `key` (a/A): one entry, latest `key`/`location` overwrite. Composition/empty `code` filtered in the service (never reach the reducer).

## 3. Blur / visibility
Service calls `onReleaseAll` on `window` `blur` and on EVERY `document` `visibilitychange` (hidden and visible) → T8.

## 4. Service — `src/services/keyboard.service.ts`
```ts
export const BROWSER_INPUT_LABEL = 'Browser Input'
type KeyboardEventLike = Pick<KeyboardEvent, 'type'|'code'|'key'|'location'|'repeat'|'timeStamp'|'isComposing'|'keyCode'>
export function normalizeKeyboardEvent(e: KeyboardEventLike): KeyboardInputEvent | null
// null if: (type !== 'keydown' && type !== 'keyup') || e.isComposing || e.keyCode === 229 || e.code === ''
// else { type, code, key, location, repeat, timestamp: e.timeStamp, source: 'browser' }
export interface KeyboardSubscriber { onInput: (event: KeyboardInputEvent) => void; onReleaseAll: () => void }
export function subscribeToKeyboard(subscriber, win: EventTarget = window, doc: EventTarget = document): () => void
```
- `win`: `keydown`/`keyup` with `{ capture: true, passive: true }`, handler `(e) => { const n = normalizeKeyboardEvent(e as KeyboardEvent); if (n) subscriber.onInput(n) }`; `win` `blur` and `doc` `visibilitychange` call `onReleaseAll`. Returned fn removes all four listeners with the same capture flag.
- NEVER call `preventDefault()` or `stopPropagation()`.
- Timestamp = `event.timeStamp` (monotonic, deterministic in tests, same timeline as future HIDInputReportEvent).
- `keyCode === 229` is deprecated but the only IME-keydown signal: one-line comment.
- `source` always `'browser'`; never assign `'hid'`.
- SSR/test-safe: default params only evaluated on call; hook calls only in useEffect; tests pass `new EventTarget()` fakes (node env).

## 5. Hook — `src/hooks/useKeyboard.ts`
```ts
export function useKeyboard(): UseKeyboardResult {
  const [state, dispatch] = useReducer(keyboardSessionReducer, undefined, createKeyboardSession)
  useEffect(() => subscribeToKeyboard({
    onInput: (event) => dispatch({ type: 'input', event }),
    onReleaseAll: () => dispatch({ type: 'releaseAll' }),
  }), [])
  const reset = useCallback(() => dispatch({ type: 'reset' }), [])
  return { ...state, reset }
}
```
Empty deps (dispatch stable); StrictMode-safe via cleanup; return object not memoized; no source label returned (Fase 3 imports BROWSER_INPUT_LABEL). Use once at app level.

## 6. Tests (Vitest, node env, explicit imports from 'vitest', shared `assertInvariant(state)` after every step)
`src/services/keyboard.service.test.ts`:
- N1 keydown-like `{code:'KeyA', key:'a', location:0, repeat:false, timeStamp:123, isComposing:false, keyCode:65}` → exact object, source 'browser', timestamp 123. N2 keyup keeps type. N3 isComposing→null. N4 keyCode 229→null. N5 code ''→null. N6 type 'keypress'→null. N7 ShiftRight location 2 and NumpadEnter location 3 preserved.
- S1/S2 with `win = new EventTarget()`, `doc = new EventTarget()`: dispatch `Object.assign(new Event('keydown', { cancelable: true }), { code, key, location, repeat, isComposing:false, keyCode })` → onInput gets normalized event; same for keyup. S3 composing event → no onInput. S4 `win` 'blur' → onReleaseAll. S5 `doc` 'visibilitychange' → onReleaseAll. S6 after unsubscribe none of the four events call anything. S7 cancelable keydown → `defaultPrevented === false`.
`src/utils/keyboard-session.test.ts` (build KeyboardInputEvent objects directly):
- R1 (T1) keydown → pressed, not tested. R2 (T5) down+up → tested, not pressed. R3 keydown alone not tested. R4 (T2) keydown + 5 repeats + keyup → tested.size 1, repeats change only `events`. R5 (T3) repeat with no prior keydown → pressed. R6 (T4) double non-repeat keydown → pressed, counts once after keyup. R7 ShiftLeft/ShiftRight independent (press one, release; other stays idle); same for Enter/NumpadEnter; location stored. R8 (T6) orphan keyup → tested. R9 (T8) never-tested pressed key → idle and not in tested; tested-then-pressed-again → tested; other tested keys untouched; releaseAll with nothing pressed returns same reference (`toBe`). R10 (T7) KeyA and ShiftLeft pressed, MetaLeft down then up → KeyA idle, ShiftLeft still pressed, MetaLeft tested. R11 (T9) reset → empty session incl. events. R12 60 events → events.length 50, newest first, repeats included. R13 KeyA key 'a' then 'A' → one entry, key 'A'.
Hook: no automated test in Fase 1 (would need DOM env + testing-library); covered by S1–S6 and R*.
Acceptance mapping: keydown S1,R1; keyup S2,R2; code identity R13,N1; L/R R7,N7; repeat R4,R6; focus loss S4,S5,R9,R10; no shortcut interception S7; reset R11.

## 7. Vitest setup
- Add `vitest` devDependency (latest version whose peer range includes vite ^8). Normal install; NO `--force`/`--legacy-peer-deps`. If no stable release supports Vite 8, STOP and report. No jsdom/happy-dom.
- No config: do not edit `vite.config.ts`; default env node; default include matches `src/**/*.test.ts`.
- Scripts: `"test": "vitest"`, `"test:run": "vitest run"`. Single file: `npm run test:run -- src/utils/keyboard-session.test.ts`; by name: `npm run test:run -- -t "releaseAll"`.
- No tsconfig/ESLint changes expected (tests in `src` are type-checked by `tsc -b`; adjust only if something fails).

## 8. Implementation order
1) package.json vitest + scripts, npm install. 2) `src/types/keyboard.types.ts`, delete `src/types/.gitkeep`. 3) `src/utils/keyboard-session.ts` + test, delete `src/utils/.gitkeep`. 4) `src/services/keyboard.service.ts` + test, delete `src/services/.gitkeep`. 5) `src/hooks/useKeyboard.ts`, delete `src/hooks/.gitkeep`. 6) CLAUDE.md: Project state → Fase 1 done, engine file locations; replace "no test runner" with `npm run test`, `npm run test:run`, single-file and `-t` commands; one line of engine rules (tested only on a seen keyup; blur/visibility clear returns keys to prior status; orphan keyup counts as tested; 50-event buffer). 7) README.md: add test commands to Comandos, update "Estado actual" to Fase 1, add Convenciones line: tests co-located as `*.test.ts`, node environment. 8) Do NOT touch App.tsx, main.tsx, vite.config.ts. 9) Verify: typecheck, lint, format:check, test:run.

## COMMANDER rulings on ORACLE gaps
G1 orphan keyup = tested: ACCEPTED. G2 never-released key cleared by blur shows idle (or prior tested): ACCEPTED. G3 Meta keyup releases non-modifier pressed keys (T7, R10): ACCEPTED. G4 empty `code` ignored: ACCEPTED. G5 KeyboardKeyDefinition: OVERRULED — include it verbatim in keyboard.types.ts (Fase 1 spec §8 lists it). G6 50-event buffer owned by engine: ACCEPTED. G7 clear on both visibilitychange directions: ACCEPTED. G8 reducer in `src/utils/keyboard-session.ts`: ACCEPTED. G9 label is a service constant: ACCEPTED. G10 no editable-target filtering (no inputs yet; Fase 3 must revisit if it adds text fields, privacy §13): ACCEPTED, add a one-line code comment noting it in keyboard.service.ts.
