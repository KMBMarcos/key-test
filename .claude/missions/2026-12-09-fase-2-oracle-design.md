# ORACLE design — Fase 2 (extract of ORACLE report; COMMANDER rulings at the end override)

## Key facts
- Fase 1 engine unchanged: `pressed`/`tested` are `ReadonlySet<code>`, `keys` is `Record<code, KeyboardKeyState>`. Per-key status = pure lookup by `code`.
- Spec §8 key type cannot express horizontal position → add ONE optional field `x`.
- `code` already separates L/R and numpad keys; `location` on definitions is informational only; lookup by `code` only.
- `unavailable`: in Fase 2 every layout key can be drawn, so the matrix never shows `unavailable`; keep the CSS for it. Observed codes absent from the layout (IntlBackslash under ANSI, IntlRo, F13, media) matter only to Fase 3 stats/monitor + the IntlBackslash hint.
- Auto: geometry cannot be detected. Auto shows provisional ANSI 104 + visible "choose manually" notice; never switches on its own. An observed IntlBackslash is a SUGGESTION only (could come from a second keyboard).

## 1. Data model (FORGE, `src/types/keyboard.types.ts`) — extend
```ts
export interface KeyboardKeyDefinition {
  id: string; code: string; label: string; row: number
  /** Left edge in u from the keyboard's left edge. Omitted = starts where the previous key in the same row (array order) ended. */
  x?: number
  width?: number   // u, default 1
  height?: number  // rows, default 1
  location?: number; group?: string
}
export type PhysicalLayout = 'ansi-104' | 'iso-105'
export type LayoutSelection = 'auto' | PhysicalLayout
export interface KeyboardLayout { id: PhysicalLayout; name: string; totalKeys: number; keys: KeyboardKeyDefinition[] }
export interface KeyGeometry { x: number; y: number; width: number; height: number; shape: 'rect' | 'iso-enter' }
export interface LayoutGeometry { width: number; height: number; keys: ReadonlyMap<string /*id*/, KeyGeometry> }
```
(Keep existing Fase 1 types; `KeyboardKeyDefinition` already exists — add `x?`; add the new types.)
Conventions: `id = code`. `row` integer 0–5 (0 = function row; 1–5 = number row … bottom row). `y = row === 0 ? 0 : row + FUNCTION_ROW_GAP_U` (0.5). Total width 22.5u (main 0–15, 0.25u gap, navigation 15.25–18.25, 0.25u gap, numpad 18.5–22.5), total height 6.5u. `group` ∈ 'function' | 'alphanumeric' | 'navigation' | 'arrows' | 'numpad' (PrintScreen/ScrollLock/Pause = 'function'). `location`: left Shift/Ctrl/Alt/Meta = 1, right twins = 2, every `Numpad*` = 3, NumLock none, all others none. Tall keys NumpadAdd and NumpadEnter `height: 2`, defined on their upper row. ISO Enter: one definition `row: 2, x: 13.75, width: 1.25, height: 2` (width = bottom part); `getLayoutGeometry` gives it `shape: 'iso-enter'` when `code === 'Enter' && height === 2`; CSS draws the 0.25u top-left extension (L shape); its bounding rect does not overlap ISO Backslash (12.75–13.75).
Renderer: absolute positioning via CSS custom properties `--x --y --w --h` (unitless; CSS multiplies by `--key-unit`), container `--kb-w --kb-h`.

## 2. Key tables
Segments listed in order; `x` given only where a segment starts, cursor fills the rest; width 1, height 1 unless stated.
`ansi-104.ts` exports `ANSI_104: KeyboardLayout = { id: 'ansi-104', name: 'ANSI 104', totalKeys: keys.length, keys }`.
| Row | Segment (group) | Keys `code "label" [w/h/loc]` |
|---|---|---|
| 0 | function | `Escape "Esc"` x0 |
| 0 | function | `F1 "F1"` x2, `F2`, `F3`, `F4` |
| 0 | function | `F5` x6.5, `F6`, `F7`, `F8` |
| 0 | function | `F9` x11, `F10`, `F11`, `F12` |
| 0 | function | `PrintScreen "PrtSc"` x15.25, `ScrollLock "ScrLk"`, `Pause "Pause"` |
| 1 | alphanumeric | `Backquote "`"` x0, `Digit1 "1"` … `Digit9 "9"`, `Digit0 "0"`, `Minus "-"`, `Equal "="`, `Backspace "Backspace"` w2 |
| 1 | navigation | `Insert "Ins"` x15.25, `Home "Home"`, `PageUp "PgUp"` |
| 1 | numpad | `NumLock "Num"` x18.5 (no loc), `NumpadDivide "/"` loc3, `NumpadMultiply "*"` loc3, `NumpadSubtract "-"` loc3 |
| 2 | alphanumeric | `Tab "Tab"` x0 w1.5, `KeyQ "Q"` … `KeyP "P"` (QWERTYUIOP), `BracketLeft "["`, `BracketRight "]"`, `Backslash "\"` w1.5 |
| 2 | navigation | `Delete "Del"` x15.25, `End "End"`, `PageDown "PgDn"` |
| 2 | numpad | `Numpad7 "7"` x18.5, `Numpad8 "8"`, `Numpad9 "9"`, `NumpadAdd "+"` h2; all loc3 |
| 3 | alphanumeric | `CapsLock "Caps"` x0 w1.75, `KeyA "A"` … `KeyL "L"` (ASDFGHJKL), `Semicolon ";"`, `Quote "'"`, `Enter "Enter"` w2.25 |
| 3 | numpad | `Numpad4 "4"` x18.5, `Numpad5 "5"`, `Numpad6 "6"`; loc3 |
| 4 | alphanumeric | `ShiftLeft "Shift"` x0 w2.25 loc1, `KeyZ "Z"` … `KeyM "M"` (ZXCVBNM), `Comma ","`, `Period "."`, `Slash "/"`, `ShiftRight "Shift"` w2.75 loc2 |
| 4 | arrows | `ArrowUp "↑"` x16.25 |
| 4 | numpad | `Numpad1 "1"` x18.5, `Numpad2 "2"`, `Numpad3 "3"`, `NumpadEnter "Enter"` h2; all loc3 |
| 5 | alphanumeric | `ControlLeft "Ctrl"` x0 w1.25 loc1, `MetaLeft "Meta"` w1.25 loc1, `AltLeft "Alt"` w1.25 loc1, `Space "Space"` w6.25, `AltRight "Alt"` w1.25 loc2, `MetaRight "Meta"` w1.25 loc2, `ContextMenu "Menu"` w1.25, `ControlRight "Ctrl"` w1.25 loc2 |
| 5 | arrows | `ArrowLeft "←"` x15.25, `ArrowDown "↓"`, `ArrowRight "→"` |
| 5 | numpad | `Numpad0 "0"` x18.5 w2, `NumpadDecimal "."`; loc3 |
Counts per row 16, 21, 21, 16, 17, 13 = **104**. Every alphanumeric row ends at exactly 15u, and so does F12.

`iso-105.ts`: FULL independent table (spec risk table: "configuraciones independientes"), identical to ANSI except:
- Row 2: `Tab` … `BracketRight` end at 13.5; then `Enter "Enter"` x13.75 w1.25 h2. No Backslash in row 2.
- Row 3: `CapsLock` w1.75 … `Quote`, then `Backslash "\"` w1 (cursor → 12.75, ends 13.75). No Enter in row 3.
- Row 4: `ShiftLeft "Shift"` w1.25 loc1, then `IntlBackslash "\"` w1 (alphanumeric), then `KeyZ` … `ShiftRight` w2.75.
- `name: 'ISO 105'`. Counts per row 16, 21, 21, 16, 18, 13 = **105**. (Backslash position = medium confidence.)

## 3. `src/config/keyboard.config.ts`
```ts
export const KEYBOARD_LAYOUTS: Readonly<Record<PhysicalLayout, KeyboardLayout>> = { 'ansi-104': ANSI_104, 'iso-105': ISO_105 }
export const DEFAULT_LAYOUT: PhysicalLayout = 'ansi-104'   // what Auto shows; NOT a detection result
export const LAYOUT_OPTIONS: readonly { value: LayoutSelection; label: string }[] =
  [{ value: 'auto', label: 'Auto' }, { value: 'ansi-104', label: 'ANSI 104' }, { value: 'iso-105', label: 'ISO 105' }]
export const FUNCTION_ROW_GAP_U = 0.5
export const WRITING_SYSTEM_CODES: ReadonlySet<string> // Backquote, Backslash, BracketLeft, BracketRight, Comma, Digit0-9, Equal, IntlBackslash, IntlRo, IntlYen, KeyA-Z, Minus, Period, Quote, Semicolon, Slash
```
Pixel unit sizes live in CSS, not here.

## 4. `src/utils/keyboard-mapping.ts` (pure)
```ts
findKeyByCode(layout, code): KeyboardKeyDefinition | undefined   // O(1): module WeakMap<KeyboardLayout, Map<code, def>>
getKeyStatus(code, s: Pick<KeyboardSessionState,'pressed'|'tested'>): KeyStatus   // pressed → 'pressed'; else tested → 'tested'; else 'idle'. Never 'unavailable' in Fase 2.
getLayoutGeometry(layout): LayoutGeometry   // per-row cursor; x = def.x ?? cursor[row]; y as §1; w = width ?? 1; h = height ?? 1; iso-enter shape rule; width/height = max extents (22.5 / 6.5)
resolveLayoutId(selection): PhysicalLayout   // 'auto' → DEFAULT_LAYOUT
shouldSuggestIso(layout, observed: Readonly<Record<string, unknown>>): boolean   // !findKeyByCode(layout,'IntlBackslash') && 'IntlBackslash' in observed
formatLayoutMapLabel(value: string): string | null   // '' → null; u = value.toLocaleUpperCase(); return u.length === 1 ? u : value  ('ß' stays, 'ñ' → 'Ñ')
resolveLabels(layout, layoutMap: ReadonlyMap<string,string> | null): Readonly<Record<string,string>>   // map label only if code ∈ WRITING_SYSTEM_CODES and formatLayoutMapLabel(...) non-null; else def.label
```
Skip `getUnmappedCodes` (Fase 3: `Object.keys(session.keys).filter(c => !findKeyByCode(layout, c))`). Fase 3 stats must count `tested ∩ layout codes`, not `tested.size`.

## 5. Service + hook (FORGE)
`src/services/keyboard-layout.service.ts` (global `layoutchange` listener → must live in a service):
```ts
interface KeyboardLike extends EventTarget { getLayoutMap(): Promise<Iterable<[string, string]>> }  // local type; lib.dom has no navigator.keyboard
export function subscribeToLayoutMap(
  onChange: (map: ReadonlyMap<string,string> | null) => void,
  keyboard: KeyboardLike | undefined = (navigator as Navigator & { keyboard?: KeyboardLike }).keyboard,
): () => void
```
- If `typeof keyboard?.getLayoutMap !== 'function'` → return a no-op, never call `onChange` (Firefox/Safari/non-HTTPS).
- Else run `load()`: increment request id; call `getLayoutMap()` in try; on resolve, if still latest and not cancelled → `onChange(m.size ? m : null)` with `m = new Map(result)`; on reject (SecurityError/any) or sync throw → `onChange(null)`.
- Add `layoutchange` listener that re-runs `load()`; cleanup sets cancelled and removes the listener.
- `onChange` never called synchronously (react-hooks v7 `set-state-in-effect` lint).
`src/hooks/useKeyboardLayout.ts`:
```ts
export interface UseKeyboardLayoutResult {
  selection: LayoutSelection; setSelection: (s: LayoutSelection) => void
  layout: KeyboardLayout; labels: Readonly<Record<string,string>>
  hasLayoutMap: boolean; suggestIso: boolean
}
export function useKeyboardLayout(observed: Readonly<Record<string, unknown>>): UseKeyboardLayoutResult
// useState<LayoutSelection>('auto'); useState<ReadonlyMap|null>(null); useEffect(() => subscribeToLayoutMap(setMap), [])
// layout = KEYBOARD_LAYOUTS[resolveLayoutId(selection)]; labels = useMemo(resolveLabels(layout, map)); suggestIso = shouldSuggestIso(layout, observed)
```
Not persisted; session never reset on a switch.

## 6. Switch warning
Static helper text in LayoutSelector, linked by `aria-describedby`: "Cambiar de layout conserva la sesión; las estadísticas pueden recalcularse sobre el nuevo conjunto de teclas." No dialog.

## 7. Components / accessibility / CSS (AEGIS)
```ts
// Keyboard.tsx
interface KeyboardProps { layout: KeyboardLayout; labels: Readonly<Record<string,string>>; pressed: ReadonlySet<string>; tested: ReadonlySet<string> }
// geometry = useMemo(() => getLayoutGeometry(layout), [layout])
// <div className="keyboard-scroll" role="region" aria-label={`Teclado ${layout.name}`} tabIndex={0}>
//   <div className="keyboard" style={{'--kb-w': g.width, '--kb-h': g.height} as CSSProperties}> {keys.map(...)} </div></div>
// KeyboardKey.tsx
interface KeyboardKeyProps { definition: KeyboardKeyDefinition; geometry: KeyGeometry; label: string; status: KeyStatus }
// <div className="keyboard-key" role="img" data-state={status} data-shape={shape==='iso-enter' ? 'iso-enter' : undefined}
//   aria-label={`${label} (${code}): ${STATUS_TEXT[status]}`} style={{'--x','--y','--w','--h'} as CSSProperties}>
//   <span className="keyboard-key__label" aria-hidden="true">{label}</span></div>
// STATUS_TEXT = { idle:'sin probar', pressed:'presionada', tested:'probada', unavailable:'no disponible' }
// LayoutSelector.tsx
interface LayoutSelectorProps { selection: LayoutSelection; onChange: (s: LayoutSelection) => void; activeLayout: KeyboardLayout; hasLayoutMap: boolean; suggestIso: boolean }
```
Accessibility: keys have NO tabIndex/handlers/role=button; `role="img"` + aria-label (code in name distinguishes Shifts, numpad 7 vs digit 7); no live region on keys; scroll region `tabIndex=0` with visible focus ring (`--color-text`, not purple).
LayoutSelector = button group: `<div role="group" aria-labelledby={useId()}>` with a "LAYOUT" label + three `<button type="button" aria-pressed>` from `LAYOUT_OPTIONS`. Reason: native `<select>`/radio change value on arrow/letter keys while the user types on the keyboard under test. Selected button: thicker `--color-text` border + bold text (identifiable without purple).
Selector text (Spanish, small, muted): when `selection==='auto'`: "AUTO: el navegador no permite detectar la geometría física (ANSI/ISO). Se muestra ANSI 104; selecciona el layout manualmente si tu teclado es distinto." Always: "Activo: {activeLayout.name}". When `suggestIso`, inside `role="status"`: "Se recibió la tecla IntlBackslash (entre Shift izquierdo y Z), habitual en teclados ISO. Si tu teclado la tiene, selecciona ISO 105." Label source: `hasLayoutMap` ? "Leyendas: mapa de teclado informado por el navegador." : "Leyendas: estándar (US)." (Do not say "tu layout".) Plus the §6 switch warning.
`src/styles/keyboard.css` (tokens only for colours):
- `.keyboard-scroll`: `overflow-x: auto; max-width: 100%`; `:focus-visible` outline 2px `var(--color-text)`.
- `.keyboard`: `--key-unit: 40px; --key-gap: var(--space-1)`; `position: relative; width: calc(var(--kb-w) * var(--key-unit)); height: calc(var(--kb-h) * var(--key-unit)); margin-inline: auto`; `@media (max-width: 1023px) { --key-unit: 36px }` (never smaller; region scrolls).
- `.keyboard-key`: `position: absolute; left: calc(var(--x)*var(--key-unit) + var(--key-gap)/2)`, `top` same with `--y`, `width: calc(var(--w)*var(--key-unit) - var(--key-gap))`, `height` same with `--h`; flex centring; `font-family: var(--font-mono)`; `font-size: .6875rem` (`.625rem` under 1024px); `user-select: none`; `border-radius: var(--radius-sm)`; idle tokens; 80ms bg/border/colour transition. NO `overflow: hidden` on the key (would clip the ISO Enter `::before`); clip on `__label` instead (`overflow: hidden; white-space: nowrap`).
- States via `data-state` (DESIGN §13), styled once: tested = tested tokens + `::after` short bottom bar (`left/right: 30%; bottom: 3px; height: 2px; background: currentColor`) as persistent non-colour mark; pressed = pressed tokens + `box-shadow: inset 0 0 0 1px var(--key-pressed-text), var(--accent-glow)`; unavailable = `background: transparent; border: 1px dashed var(--color-key); color: var(--color-muted)`. No red anywhere.
- `[data-shape='iso-enter']::before`: `content: ''; position: absolute; top: -1px; left: calc(-0.25 * var(--key-unit) - 1px); width: calc(0.25 * var(--key-unit) + 2px); height: calc(var(--key-unit) - var(--key-gap)); background: inherit; border: inherit; border-right: 0`. Fallback if the seam looks bad: rectangular Enter.
- `@media (prefers-reduced-motion: reduce) { .keyboard-key { transition: none } }`.
`src/styles/controls.css` (new; reused by Fase 3 reset): buttons `--color-surface`, `--border-default`, text `--color-text`, `--radius-sm`, 120ms hover to `--color-key`, visible `:focus-visible`.
`src/app/App.tsx` exactly:
```tsx
const kb = useKeyboard()
const kl = useKeyboardLayout(kb.keys)
<main className="app"> existing h1 + tagline
  <LayoutSelector selection={kl.selection} onChange={kl.setSelection} activeLayout={kl.layout} hasLayoutMap={kl.hasLayoutMap} suggestIso={kl.suggestIso} />
  <Keyboard layout={kl.layout} labels={kl.labels} pressed={kb.pressed} tested={kb.tested} />
</main>
```
No stats/legend/monitor/reset/persistence. `Keyboard.tsx` imports `keyboard.css`; `LayoutSelector.tsx` imports `controls.css`.

## 8. Tests (Vitest, node env)
`src/components/keyboard/layouts/layouts.test.ts` for both layouts: `keys.length === totalKeys`; ANSI 104, ISO 105; ids and codes unique, `id === code`; ISO codes = ANSI codes ∪ {IntlBackslash}; ANSI has no `Intl*`; `row` integer 0–5, every row non-empty; `width` ∈ {1, 1.25, 1.5, 1.75, 2, 2.25, 2.75, 6.25}; `height` ∈ {1, 2}, height 2 only on NumpadAdd, NumpadEnter, and ISO Enter; `group` ∈ the five groups; `location`: L/R pairs 1/2, every `Numpad*` 3; snapshot of labels by code.
Geometry (`getLayoutGeometry`): no pairwise rectangle overlap; all rects within 22.5 × 6.5; every alphanumeric row's right edge is 15 and F12 ends at 15; navigation starts 15.25, numpad 18.5; ISO Enter `shape 'iso-enter'` at 13.75 × 1.25 × 2; ANSI Enter rect w2.25.
`src/utils/keyboard-mapping.test.ts`: `findKeyByCode` (ShiftLeft loc1/ShiftRight loc2; Digit1 ≠ Numpad1; Enter ≠ NumpadEnter; IntlBackslash undefined in ANSI, defined in ISO; 'F13' undefined; same object on repeat calls); `getKeyStatus` (idle/pressed/tested; pressed+tested → pressed; integration through `keyboardSessionReducer`: ShiftLeft keydown → ShiftLeft pressed, ShiftRight idle, keyup → tested; never `unavailable` across all layout keys); `resolveLayoutId` (auto → ansi-104; explicit pass through); `shouldSuggestIso` (ANSI+observed true; ANSI without false; ISO with false); `formatLayoutMapLabel` ('a'→'A', 'ñ'→'Ñ', 'ß'→'ß', '´'→'´', ''→null); `resolveLabels` (null map → static; KeyA 'q' → 'Q'; Enter/Space map entries ignored; code missing from map falls back).
`src/services/keyboard-layout.service.test.ts` with `class FakeKeyboard extends EventTarget { getLayoutMap = vi.fn() }`: undefined → no-op, onChange never called; resolve → Map; reject SecurityError → null; sync throw → null; empty map → null; `layoutchange` dispatch re-fetches; after unsubscribe no calls and listener removed; older promise resolving after a newer one is ignored.
No hook/component tests (node env).

## 9. File split
FORGE (first): 1) `src/types/keyboard.types.ts` extend; 2) `src/components/keyboard/layouts/ansi-104.ts`; 3) `iso-105.ts`, delete `layouts/.gitkeep`; 4) `src/config/keyboard.config.ts`, delete `config/.gitkeep`; 5) `src/utils/keyboard-mapping.ts` + test; 6) `layouts.test.ts`; 7) `src/services/keyboard-layout.service.ts` + test; 8) `src/hooks/useKeyboardLayout.ts`. Gate: green typecheck, lint, test:run (and format:check).
AEGIS (second, consumes FORGE signatures): 1) `src/styles/keyboard.css`; 2) `src/styles/controls.css`; 3) `KeyboardKey.tsx`; 4) `Keyboard.tsx`; 5) `LayoutSelector.tsx` (delete `controls/.gitkeep`); 6) `src/app/App.tsx`; 7) docs: CLAUDE.md project state (Fase 2 done; new service; `x` field + cursor rule; Auto = provisional ANSI, no detection) and README.md (status line, `keyboard-layout.service` line, `controls.css`). Gate: green build, lint, format:check; manual browser checks (Chromium labels, Firefox static labels + notice, narrow window scroll, reduced motion) — see COMMANDER note below.

## COMMANDER rulings
Gaps 1–16: ALL ACCEPTED as ORACLE recommended (x field; 0.5u function-row gap + 0.25u cluster gaps; `unavailable` not applied to layout keys; Auto = provisional ANSI + notice, never auto-switch; IntlBackslash hint; static switch warning; button-group selector; label "Meta"; IntlBackslash static label `\`; AltRight label "Alt"; NumLock no `location`; label-source line; no Lucide; new controls.css; new layout service; Fase 3 coverage = tested ∩ layout codes).
ADDITIONS: (a) In `LayoutSelector`, after a button is clicked, blur it (`event.currentTarget.blur()`) so later test keystrokes (Space/Enter) cannot re-activate the control; (b) Playwright is NOT installed and must not be installed: AEGIS cannot do the manual browser checks — it must say so in its report (list them as not verified) instead of claiming them; verify with build/lint/format:check/tests only; (c) the §7 `Backspace` label may be abbreviated if it doesn't fit ("Bksp") — AEGIS/FORGE keep it "Backspace" in data (layout table is FORGE's); label fit is reported, not silently changed.
