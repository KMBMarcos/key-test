# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project state

KEY//TEST is a browser-based physical keyboard tester. Fases 0, 1, 2, 3 and 4 are done: a runnable React + TS + Vite app with tokens and conventions (see `README.md`), the UI-independent capture engine and the keyboard matrix with layout selector. Engine: types in `src/types/keyboard.types.ts`, pure reducer in `src/utils/keyboard-session.ts`, DOM listeners in `src/services/keyboard.service.ts`, hook `src/hooks/useKeyboard.ts` (use once at app level; wired in `App.tsx`). Fase 2: declarative layouts in `src/components/keyboard/layouts/` (`ansi-104`, `iso-105`), `src/config/keyboard.config.ts`, pure helpers in `src/utils/keyboard-mapping.ts`, `src/services/keyboard-layout.service.ts` (owns the `navigator.keyboard` `layoutchange` listener), hook `useKeyboardLayout`, components `Keyboard`/`KeyboardKey`/`LayoutSelector`, styles `keyboard.css` and `controls.css`. Layout key positions: optional `x` (in u); when omitted a key starts where the previous key in the same row ended (per-row cursor). Auto = provisional ANSI 104 with a visible notice; geometry is never detected and Auto never switches on its own (an observed `IntlBackslash` only suggests ISO). Empty base folders are kept with `.gitkeep`. Fase 3 (dashboard): `App.tsx` composes `MainLayout`/`AppHeader`, `InputSource`, `LayoutSelector`, `Statistics`, `Keyboard`, `KeyboardLegend`, `InputMonitor`, `ResetButton`, `HelpPanel`, wrapped by `ErrorBoundary` in `main.tsx`; styles `app.css`, `dashboard.css`. Stats (`src/utils/keyboard-stats.ts`) = layout codes ∩ engine sets, coverage truncated to 0.1 (100 only if all tested); a re-pressed tested key stays tested; codes outside the layout are not counted. `useCaptureStatus` (hooks) drives the header status (focus + visibility). `Disclosure` is a button-based toggle (not `<details>`); convention: every button/toggle blurs after click so Space/Enter keep testing. Monitor shows 10 of the 50 engine events; timestamp = seconds on the performance timeline (`src/utils/event-format.ts`). Text colour rule: never use `--color-muted` for text (fails AA); use `--color-secondary`. Icons: `lucide-react`, named imports only. Known accepted risks: scroll keys can scroll the page if taller than the viewport (no `preventDefault`), and Tab then Enter/Space activates the focused control. Fase 4 (WebHID, inspector only): `src/types/device.types.ts`, `src/services/hid.service.ts` (all `addEventListener` on `navigator.hid`/devices guarded with `typeof === 'function'`; `requestDevice({ filters: [] })` called synchronously in the click handler to keep user activation), `src/utils/hid-session.ts` (reducer), `src/utils/hid-format.ts`, hook `useHID` (use once in `App.tsx`; input reports throttled to 200 ms), components `DevicePanel`/`DeviceStatus` inside a collapsed `Disclosure`. HID never feeds the keyboard session/stats/matrix/monitor and `source: 'hid'` must never exist; Reset does not touch HID. Browser checks use an injected `navigator.hid` stub (see the Fase 4 design in `.claude/missions/2026-12-09-fase-4-oracle-design.md` §5) on a copy of the project. `PLAN.md` (product/architecture plan) and `DESIGN.md` (design system) are in Spanish and are the source of truth; read the relevant section before implementing anything. Fase 5 (non-visual part done): `base: './'` in `vite.config.ts`, CSP + description/theme-color metas in `index.html`, `.github/workflows/pages.yml` (GitHub Pages, Node 24), integration test `keyboard-integration.test.ts`; NOT yet published (see README "Publicación"). Local git repo on `main`, no remote.

Planned stack (PLAN.md §7): React + TypeScript + Vite, plain custom CSS (no UI/CSS frameworks), Lucide React icons, LocalStorage for prefs only. No backend. 

Commands: `npm run dev`, `npm run build` (tsc -b + vite build), `npm run lint` (ESLint), `npm run format:check` (`format` to write), `npm run typecheck`. Tests (Vitest, node env, co-located `*.test.ts`): `npm run test` (watch), `npm run test:run` (once), single file `npm run test:run -- src/utils/keyboard-session.test.ts`, by name `npm run test:run -- -t "releaseAll"`.

Engine rules: a key is `tested` only on a seen keyup (an orphan keyup also counts); blur/visibilitychange returns pressed keys to their prior status (idle/tested) without marking them tested; keyup of Meta releases other non-modifier pressed keys the same way; the event buffer is bounded to 50.

## Architecture rules (PLAN.md §7–9)

- **Capture is centralized.** Only hooks/services (`useKeyboard`, `keyboard.service`, `useHID`, `hid.service`) register global listeners. Visual components never do; state flows via props or a small context.
- **`KeyboardEvent.code` is the key identity** (physical position). `key` is informational only. Distinguish L/R duplicates via `code` + `location`.
- **Key states:** `idle` → `pressed` (keydown) → `tested` (keyup). A key counts as tested only after release. `repeat` events must not double-count. Skip `isComposing` events.
- **Never `preventDefault()` globally** — don't block browser shortcuts.
- On `blur` / `visibilitychange`, clear pressed state so keys don't get visually stuck.
- **Layouts are declarative configs** (`ansi-104` first, then `iso-105`); key widths come from the definition, never hardcoded in JSX. `totalKeys`/coverage derive from the active layout. Physical geometry (ANSI/ISO) is separate from the linguistic map (US/ES); `navigator.keyboard.getLayoutMap()` only supplies labels, with manual selector as fallback.
- Reset clears tested/pressed/monitor/stats but keeps layout and visual prefs. Event monitor history must be bounded.

## Honesty constraints (core product principle)

- Standard mode source is labeled `Browser Input`. Browser APIs can't attribute keystrokes to a specific physical keyboard — never fake a device list or per-device selection.
- WebHID is supplementary: request permission only on explicit user action, never on load. Distinguish detected / authorized / opened / compatible. Never mark a device as an active key source (`source: "hid"`) until usable reports are actually received.
- Never auto-declare a key defective; missing events aren't proof of failure. Any "faulty" mark is a manual user annotation.
- The app must fully work when WebHID / Keyboard Map API are unavailable.
- Keyboard events stay in-browser; nothing is sent to a server.

## Design rules (DESIGN.md)

- "Monochrome Brutalism + Electric Purple": all colors from CSS tokens in DESIGN.md §2.3; no inline/arbitrary colors in components.
- `#A855F7` is the **only** chromatic color, used functionally (pressed keys, primary action). No red/green/cyan etc. for states — use luminance, borders, icons, text. Key state must not rely on color alone.
- Key state styling via `data-state` attribute on `.keyboard-key` (see DESIGN.md §13 example); don't duplicate state styles.
- Radius 2–4px, 4px spacing scale, no big shadows/gradients/glassmorphism. Mono font (JetBrains Mono) only for keys and technical data; `tabular-nums` on counters.
- Key transitions 60–100ms, no purple glow after release, respect `prefers-reduced-motion`.
- On narrow screens, scroll the keyboard horizontally rather than distorting geometry.
