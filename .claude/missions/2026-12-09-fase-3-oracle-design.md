# ORACLE design — Fase 3 (extract of ORACLE report; COMMANDER rulings at the end override)

## Analysis (key points)
- Already done in Fases 1–2: engine exposes `pressed`, `tested`, `events` (newest first, ≤50), `reset`, blur/visibility release; `getKeyStatus` never returns `unavailable` (legend must not show it); "wire engine state to visual keyboard" done; press animation mostly done (80ms transition, inset ring + glow only while pressed, reduced motion handled). Remaining: new presentation, a few pure helpers, decluttering.
- Problems found: (A) CONTRAST: `--color-muted` #777 ≈ 4.42:1 on #0A0A0A, 4.22:1 on #111 → fails AA for small text (current selector notes use it); white on `--key-pressed-bg` #A855F7 ≈ 4.08:1 (11px labels). (B) Scroll keys (Space, arrows, PgUp/PgDn, Home/End) scroll the page when taller than viewport (engine never preventDefaults). (C) Tab moves focus during testing; next Enter/Space activates the focused control. (D) ISO Enter: `::before` should render the L-extension, but `::before` does not inherit `transition` (snaps) and the pressed inset ring doesn't cover the extension. (E) 13px layout shift from conditionally rendered `<p>` lines in LayoutSelector.

## 1. Stats (FORGE)
In `src/types/keyboard.types.ts` add: `export interface KeyboardStats { totalKeys: number; testedKeys: number; pressedKeys: number; coverage: number }`.
New `src/utils/keyboard-stats.ts`:
```ts
export function computeKeyboardStats(
  layout: KeyboardLayout,
  s: Pick<KeyboardSessionState, 'pressed' | 'tested'>,
): KeyboardStats {
  let testedKeys = 0, pressedKeys = 0
  for (const { code } of layout.keys) {
    if (s.tested.has(code)) testedKeys++
    if (s.pressed.has(code)) pressedKeys++
  }
  const totalKeys = layout.totalKeys
  // Truncated to 0.1 with integer math so 100 only when every key is tested (29/50*100 = 57.999…).
  const coverage = totalKeys === 0 ? 0 : Math.floor((testedKeys * 1000) / totalKeys) / 10
  return { totalKeys, testedKeys, pressedKeys, coverage }
}
```
Rules: totalKeys = `layout.totalKeys`; tested/pressed = layout codes ∩ engine sets; a key tested earlier and held again still counts as tested (count never decreases; coverage doesn't flicker); a held, previously-tested key is in both counts (intended); layout change recomputes every render from the same tested set (IntlBackslash tested on ANSI not counted; switch to ISO → +1; back → −1); codes outside the layout not in stats (monitor shows them; ISO hint exists); `KeyboardStats` has exactly the four spec fields; display `${coverage.toFixed(1)}%` (0.9%, 99.0%, 100.0%); no useMemo.

## 2. Monitor helpers (FORGE) — `src/utils/event-format.ts`
```ts
const LOCATION_LABELS = ['STANDARD', 'LEFT', 'RIGHT', 'NUMPAD'] as const
export function formatLocation(location: number): string   // LOCATION_LABELS[n] ?? String(n)
export function formatEventKey(key: string): string        // key.trim() === '' ? JSON.stringify(key) : key   (Space → '" "')
export function formatEventTime(timestamp: number): string // (timestamp / 1000).toFixed(3) — seconds on the performance timeline
```
Time = timestamp in seconds since page load (no ticking timer). Visible rows `MONITOR_ROWS = 10` (local constant in InputMonitor; engine keeps 50). Repeats shown as rows with REPEAT `true` and `data-repeat` (dimmed with `--color-secondary`, never muted).

## 3. Capture-status hook (FORGE) — `src/hooks/useCaptureStatus.ts`
```ts
const subscribe = (cb: () => void) => { window.addEventListener('focus', cb); window.addEventListener('blur', cb); document.addEventListener('visibilitychange', cb); return () => { /* remove all three */ } }
const getSnapshot = () => document.hasFocus() && document.visibilityState === 'visible'
export function useCaptureStatus(): boolean { return useSyncExternalStore(subscribe, getSnapshot) }
```
(Honest: an unfocused page receives no key events. No engine change.)

## 4. Components and props (AEGIS)
| File | Props / behaviour |
|---|---|
| `src/app/ErrorBoundary.tsx` | Class component, `{children: ReactNode}`, state `{failed}`, `static getDerivedStateFromError`. Fallback: `<main className="app-error" role="alert">` with brand, message "Se produjo un error inesperado y la prueba se detuvo. Recarga la página para empezar de nuevo.", and a `control-button` "Recargar" calling `location.reload()`. No stack trace shown. Imports `app.css` and `controls.css`. Wraps `<App/>` in `src/main.tsx` inside StrictMode. |
| `src/components/layout/MainLayout.tsx` | `{header: ReactNode; children: ReactNode}` → `<div className="app">{header}<main className="app__main">{children}</main></div>` |
| `src/components/layout/AppHeader.tsx` | `{capturing: boolean}` → `<header className="app-header">`, brand `<p className="app-header__brand">KEY//TEST</p>` (not a heading), `<p className="app-header__status" data-state={capturing?'active':'paused'}>` with an `aria-hidden` square dot + text "Capturando" or "En pausa · haz clic en la página para capturar". No live region. Dot uses `--color-accent` when active and a `--color-border` outline when paused; the text is the non-colour cue. |
| `src/components/layout/Disclosure.tsx` (new, shared) | `{title: string; children: ReactNode}`, `useState(false)`, `useId` ×2. `<section aria-labelledby>`, `<h2 className="panel-title"><button type="button" className="disclosure__toggle" aria-expanded aria-controls onClick={e=>{setOpen(o=>!o); e.currentTarget.blur()}}>{title}<ChevronDown aria-hidden …/></button></h2>`, `{open && <div id className="disclosure__panel">{children}</div>}`. Button not `<details>` (focused `<summary>` toggles on Space/Enter while typing). Always blur after click. |
| `src/components/diagnostics/InputMonitor.tsx` | `{events: readonly KeyboardInputEvent[]}` inside `<Disclosure title="Monitor de eventos">`. Empty: `<p>Sin eventos todavía. Presiona una tecla.</p>`. Otherwise (a) `<dl className="monitor__detail">` for `events[0]` with rows EVENT / CODE / KEY / LOCATION / REPEAT / TIMESTAMP (`… s`) / SOURCE (`BROWSER_INPUT_LABEL` from `keyboard.service`); (b) `<div className="monitor__scroll"><table>` with `<caption className="visually-hidden">Últimos eventos, el más reciente primero</caption>`, columns EVENT, CODE, KEY, LOCATION, REPEAT, `T (s)` (`<abbr title="Segundos desde la carga de la página">`), rows `events.slice(0,10)` (index keys). Mono font. No `aria-live`. |
| `src/components/layout/HelpPanel.tsx` | No props. `<Disclosure title="Ayuda"><ul>` with the help copy below. |
| `src/components/diagnostics/Statistics.tsx` | `{layout, pressed, tested}`; calls `computeKeyboardStats`. `<section className="stats" aria-labelledby>`, `<h2 className="panel-title">Sesión</h2>`, `<dl>` of four `div.stats__item` with dt/dd: "Teclas del layout", "Probadas", "Presionadas", "Cobertura". No live region. |
| `src/components/keyboard/KeyboardLegend.tsx` | No props. `<section className="legend" aria-labelledby>`, `<h2 className="panel-title">Leyenda</h2>`, `<ul>` of three items: idle "Sin probar", pressed "Presionada", tested "Probada (se detectó la liberación)". Each swatch `<span className="keyboard-key keyboard-key--sample" data-state=… aria-hidden="true"/>` (reuses the exact state CSS; no duplication). `unavailable` omitted. |
| `src/components/controls/ResetButton.tsx` | `{onReset: () => void}` → `<button type="button" className="control-button" onClick={e=>{onReset(); e.currentTarget.blur()}}><RotateCcw aria-hidden …/>Reiniciar sesión</button>`. No confirmation. Monitor/help open state and layout survive reset (live in other components). |
| `src/components/device/InputSource.tsx` | `{hasLayoutMap: boolean}` → `<dl className="input-source">`: "Fuente" with `BROWSER_INPUT_LABEL` (mono); "Leyendas" with "Mapa del navegador" or "Estándar (US)". No WebHID, no device list. |
| `src/components/controls/LayoutSelector.tsx` (edit) | Props become `{selection, onChange, suggestIso}` (drop `activeLayout`, `hasLayoutMap`). Remove "Activo:" line, label-source line, separate warning. Label `<span>` uses class `panel-title`; delete `.layout-selector__label`. One ALWAYS-rendered `<p id={noteId} role="status" className="layout-selector__note">` (group keeps `aria-describedby={noteId}`) with `min-height: calc(2 * 1.5 * 0.75rem)`, colour `--color-secondary`. Text by priority — suggestIso: "Se recibió IntlBackslash (entre Shift izquierdo y Z), habitual en teclados ISO. Si tu teclado la tiene, selecciona ISO 105." auto: "Auto muestra ANSI 104 de forma provisional: el navegador no informa la geometría física. Cambiar de layout conserva la sesión y recalcula las estadísticas." manual: "Cambiar de layout conserva la sesión y recalcula las estadísticas." |

Help copy (`HelpPanel`, bullets):
- Presiona y suelta cada tecla. Una tecla cuenta como probada solo cuando se detecta su liberación.
- Fuente: Browser Input. El navegador no permite saber qué teclado físico generó cada pulsación.
- Si una tecla no responde, no significa necesariamente que esté dañada: el sistema operativo o el navegador pueden interceptarla (por ejemplo Impr Pant, Fn, teclas multimedia o atajos del sistema).
- Tab mueve el foco entre los controles; si pulsas Enter o Espacio después, puedes activar el control enfocado.
- Si la ventana pierde el foco, las teclas presionadas se liberan en pantalla sin marcarse como probadas.
- Los eventos se procesan solo en este navegador; no se envían ni se guardan.

## 5. Composition (`App.tsx`), DESIGN §5 / PLAN §9 order
```
<MainLayout header={<AppHeader capturing={useCaptureStatus()} />}>
  <div className="app__intro"> <p className="panel-title">Diagnóstico de teclado</p>
    <h1 className="app__title">Prueba de teclas.</h1>
    <p className="app__tagline">Presiona cada tecla: se ilumina mientras la sostienes y queda marcada como probada al soltarla. Los eventos no salen del navegador.</p></div>
  <section className="app__setup" aria-label="Entrada y layout"> <InputSource/> <LayoutSelector/> </section>
  <Statistics layout pressed tested/>
  <Keyboard …unchanged/>            (already role=region aria-label "Teclado …", tabIndex 0)
  <KeyboardLegend/>
  <InputMonitor events={kb.events}/>
  <div className="app__actions"><ResetButton onReset={kb.reset}/></div>
  <HelpPanel/>
</MainLayout>
```
Landmarks: banner (header), main, labelled sections; exactly one h1; h2 panel titles. Focus order: layout buttons, keyboard region, monitor toggle, reset, help toggle. Typography: H1 `--font-heading`, `clamp(2rem, 4vw, 3rem)`, weight 700, CSS `text-transform: uppercase`; `.panel-title` mono 0.75rem uppercase `letter-spacing: 0.08em` `--color-secondary`; stats `dd` `--font-heading` 2rem weight 600 `font-variant-numeric: tabular-nums`.

## 6. CSS plan (tokens only; no hex/rgb outside tokens.css)
- `global.css`: add `.visually-hidden`, `.panel-title`.
- `app.css`: rewrite `.app` (remove `justify-content: center`/`min-height` centering; `max-width: 1280px; margin-inline: auto; padding: var(--space-6)`; column flex gap `--space-6`); add `.app-header` (flex, space-between, `border-bottom: var(--border-default)`, `padding-block: var(--space-3)`), `.app__intro`, `.app__title`, `.app__tagline` (secondary colour), `.app__setup` (flex, wrap, space-between, align-end, gap `--space-6`), `.app__actions`, `.app-error`.
- New `src/styles/dashboard.css` (imported by Statistics, InputMonitor, Disclosure, InputSource, KeyboardLegend): `.stats__list` grid `repeat(auto-fit, minmax(140px, 1fr))` items separated by `border-left: var(--border-default)`, no cards; `.legend__list` inline flex; `.disclosure__toggle` transparent, no border, inherits `.panel-title`, min 32px hit area, `:focus-visible` outline 2px `--color-text`, chevron rotates −90deg when `aria-expanded="false"` with 120ms transform; `.monitor__detail` two-column grid mono 0.8125rem, dt secondary; `.monitor__scroll` `overflow-x: auto`; table rows divided by `--border-subtle`.
- `controls.css`: `.control-button` → `display: inline-flex; align-items: center; gap: var(--space-2)`; `.control-button svg { color: var(--color-secondary) }`; delete `.layout-selector__label`; note colour secondary.
- `keyboard.css`: add `.keyboard-key--sample { position: relative; left: auto; top: auto; width: 32px; height: 24px; flex: none; }`; add `transition: inherit` to ISO `::before`; verify the L-shape with a zoomed screenshot; if the extension is really not visible fix it there (and make the pressed ring cover the extension if feasible).
- Responsive (DESIGN §11): ≥1024px setup on one row, stats four columns, monitor below keyboard (no side panel), keyboard centred 40px/unit; <1024px existing 36px unit, keyboard scrolls horizontally; <640px padding `--space-4`, setup stacks, stats wrap 2×2, monitor table scrolls horizontally, page never scrolls horizontally.
- Text colour rule: readable text uses `--color-secondary` or `--color-text`; `--color-muted` only for disabled/decorative.

## 7. Icons
`lucide-react` as a regular dependency; named imports only (`import { RotateCcw, ChevronDown } from 'lucide-react'`); icons: `RotateCcw` (reset), `ChevronDown` (disclosure) — nothing else. Always `size={16} strokeWidth={1.5} aria-hidden="true"`, colour via `currentColor`/CSS.

## 8. Accessibility
No live regions on stats/monitor; selector note stays `role="status"`; keys stay `role="img"` no tabIndex; visible focus on every button/disclosure; legend uses same non-colour marks as keys; header status uses text, not just the dot.

## 9. `index.html`
Add `<link rel="icon" href="data:," />` (removes favicon 404).

## Tests (Vitest, node env; no component tests)
`keyboard-stats.test.ts`: empty session → `{104, 0, 0, 0}`; ISO total 105; 52/104 → 50; all ANSI codes → 100; 103/104 → 99 (not 100); 1/104 → 0.9; float trap: fake 50-key layout with 29 tested → 58 exactly; pressed-only key not tested and counts pressed 1; key in both pressed and tested counts in both; out-of-layout codes (`MediaPlayPause`, `F13`) ignored in both counts; `IntlBackslash` tested: ANSI tested 0, ISO tested 1 (same sets, layout switched); zero guard: `totalKeys: 0`, no keys → coverage 0, not NaN.
`event-format.test.ts`: `formatLocation` 0,1,2,3 → STANDARD, LEFT, RIGHT, NUMPAD; 7 → '7'; `formatEventKey` ' ' → '" "', '' → '""', 'a' → 'a', 'Shift' → 'Shift'; `formatEventTime` 12345.6789 → '12.346'; 0 → '0.000'.

## 10. File split / order
FORGE first: 1) `npm install lucide-react` (check React 19 peer range); 2) `KeyboardStats` in types; 3) `keyboard-stats.ts` + test; 4) `event-format.ts` + test; 5) `useCaptureStatus.ts`; gate: typecheck, lint, test:run.
AEGIS after: 7) styles (`global.css`, `controls.css`, `keyboard.css`, new `dashboard.css`, rewrite `app.css`); 8) `Disclosure.tsx`, `MainLayout.tsx`, `AppHeader.tsx`, `HelpPanel.tsx`; 9) `InputSource.tsx`, `Statistics.tsx`, `InputMonitor.tsx`, `KeyboardLegend.tsx`, `ResetButton.tsx`, edit `LayoutSelector.tsx`; 10) `ErrorBoundary.tsx`, `main.tsx` wraps App, rewrite `App.tsx`, `index.html` favicon; 11) delete `.gitkeep` from `components/layout`, `components/diagnostics`, `components/device` (files now exist there); 12) docs: README (status Fase 3; stack adds Lucide React); CLAUDE.md (Fase 3 files; stats definition — layout codes ∩ tested, truncated coverage, re-pressed keys stay tested; `useCaptureStatus`; Disclosure/blur-after-click convention; monitor 10 of 50 rows, timestamp = seconds on performance timeline; text-colour rule no muted for text); 13) self-check: all npm gates + real-Chrome checklist.

## Risks (accepted)
(1) Scroll keys move the page if taller than viewport — mitigated by collapsed-by-default monitor/help and compact layout; target at 1920×1080 with both collapsed `scrollHeight <= innerHeight`; do NOT add `preventDefault`. (2) Tab then Enter can activate a focused control incl. Reset — accepted, documented in Help, Reset last in tab order. (3) White on purple 4.08:1 is a token-level gap — ring + tested bar give the non-colour cue; do not change tokens. (4) Headless Chrome: `document.hasFocus()` may be false → header shows "En pausa"; use `Emulation.setFocusEmulationEnabled({enabled:true})` in CDP runs. (5) Error boundary doesn't catch event-handler errors (reducer errors happen in render → caught); checked by code review only.

## Real-Chrome acceptance checklist (CDP; `Emulation.setFocusEmulationEnabled true`, viewport 1440×900)
1. Load: no console errors/exceptions, favicon 404 gone; header "Capturando"; exactly one h1; `header` and `main` landmarks.
2. Initial stats: Teclas del layout 104, Probadas 0, Presionadas 0, Cobertura 0.0%.
3. keyDown KeyA: Presionadas 1; `[aria-label^="A (KeyA)"]` `data-state=pressed`.
4. Monitor: expand (`aria-expanded` true); detail shows EVENT keydown, CODE KeyA, KEY a, LOCATION STANDARD, REPEAT false, SOURCE Browser Input; `document.activeElement === document.body`; dispatch Space → monitor stays open.
5. keyUp: Probadas 1, Presionadas 0, Cobertura 0.9%; key `tested` with `::after` bar.
6. Held key: keyDown KeyB `autoRepeat:true` ×5 → Presionadas 1; table ≤10 rows; repeat rows show `true`; then keyUp.
7. ShiftLeft + KeyC down → Presionadas 2; monitor LOCATION LEFT for ShiftLeft; release both.
8. Blur: with a key held, `window.dispatchEvent(new Event('blur'))` → Presionadas 0, key back to `idle` (not tested).
9. Layout switch: on ANSI press+release IntlBackslash → Probadas unchanged, ISO hint in selector note, keyboard `getBoundingClientRect().top` unchanged before/after (no shift). Click ISO 105: total 105, Probadas +1, activeElement body. Click ANSI 104: total 104, Probadas −1.
10. Reset: click Reiniciar sesión → counters 0 and 0.0%, monitor "Sin eventos todavía", all keys idle, layout and monitor open state unchanged, focus body.
11. Legend: three items; computed `background-color` of tested/pressed swatches equals real tested/pressed key.
12. ISO Enter: select ISO, zoomed screenshot (`Page.captureScreenshot` clip around Enter, `scale: 4`), idle and pressed → visible L-shape.
13. Tab → visible outline on first layout button (screenshot); every button has an accessible name.
14. Responsive: at 1000×800 and 600×900 `documentElement.scrollWidth <= innerWidth`; at 600 `.keyboard-scroll` `scrollWidth > clientWidth`; stats/controls visible; screenshots. At 1920×1080 with monitor+help collapsed `scrollingElement.scrollHeight <= innerHeight` (target).
15. Reduced motion: `Emulation.setEmulatedMedia` `prefers-reduced-motion: reduce` → `.keyboard-key` `transitionDuration` ≈ 0.
16. grep `src/` for `#[0-9a-f]{3,6}` and `rgb` outside `tokens.css`: nothing; no `--color-muted` as text colour in new CSS.
17. Gates: typecheck, lint, format:check, test:run, build pass; no console errors across the run.

## COMMANDER rulings
All 17 ORACLE gaps ACCEPTED as recommended (truncated coverage; re-pressed tested stays tested; no out-of-layout stat; static timestamp in seconds; monitor collapsed by default with detail + 10 rows; header status via `useCaptureStatus`; static Help disclosure; device panel = Fuente Browser Input + label source only; legend 3 states; blur after every click; scroll-key and Tab+Enter risks accepted and documented; do not change color tokens, never use `--color-muted` for text; LocalStorage unused; extra files accepted — `Disclosure.tsx`, `HelpPanel.tsx`, `InputSource.tsx`, `ErrorBoundary.tsx`, `useCaptureStatus.ts`, `event-format.ts`, `dashboard.css`; Spanish UI copy with English monitor field names; favicon `data:,`).
EXTRA (COMMANDER): AEGIS has Bash + Read and MUST self-check visually in real headless Chrome using the scratchpad CDP scripts (`cdp-check.mjs`, `verify.mjs` in `C:\Users\TIC06\AppData\Local\Temp\claude\s\779833176283\scratchpad\`) and read the screenshots; launch Chrome with `--headless=new --remote-debugging-port=<port> --user-data-dir=<scratchpad>/chrome-profile-<n>`; never kill chrome.exe processes you didn't start (the user's Chrome is running); stop your own dev server + Chrome at the end.
