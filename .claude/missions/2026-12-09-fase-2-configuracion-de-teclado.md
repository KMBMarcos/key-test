# Mission State — fase-2-configuracion-de-teclado

- **Date:** 2026-12-09
- **Objective:** Execute Fase 2 (docs/fases/fase-2-configuracion-de-teclado.md): declarative ANSI 104 + ISO 105 layouts, config-driven renderer (Keyboard/KeyboardKey), `code`→definition mapping, per-key status derivation, label resolution via Keyboard Map API with fallback, manual layout selector.
- **Status:** COMPLETE

## Units deployed

| Unit | Mode | Assigned objective | Status |
|---|---|---|---|
| SIGNAL | sequential | Verify external facts: standard `KeyboardEvent.code` sets for 104/105 keyboards; `navigator.keyboard.getLayoutMap()` behavior/support/permissions; what it can and cannot tell about physical geometry | done |
| ORACLE | sequential | Design layout data model, geometry, mapping/status utils, label hook, component API, selector, tests | done |
| FORGE | sequential | Layout data, config, mapping utils, useKeyboardLayout, tests | done |
| AEGIS | sequential | Keyboard/KeyboardKey/LayoutSelector components + keyboard.css + minimal App wiring per DESIGN.md §5/§6 | done |
| SENTINEL | sequential | Verify checks, 104/105 tables, geometry, status/labels logic, a11y, tokens-only CSS, honesty (no detection claims), docs | done |

## COMMANDER decisions (so far)
- Response language: English (`.claude/corvus-lang` = en).
- Engine from Fase 1 is reused unchanged (`useKeyboard` state keyed by `code`); Fase 2 derives per-key status from layout + engine state.
- No persistence of layout choice in Fase 2 (no consent mechanism/task; plan ambiguity #5 left open).
- No commits unless the user asks.

## Reports received
- AEGIS: UI half done (KeyboardKey, Keyboard, LayoutSelector, keyboard.css, controls.css, minimal App wiring, docs). typecheck/lint/format/test(59)/build green. Not verified in browser (no Playwright): getLayoutMap labels, Firefox fallback, narrow scroll, reduced motion, label fit, ISO Enter seam, blur-after-click. Ran prettier --write on src/components, src/styles, src/app.
- FORGE: logic half done. typecheck/lint/format/test (59 tests, 5 files) green; build was green before a final test-only edit (not re-run; SENTINEL re-runs). Types extended, ANSI 104 (104) + ISO 105 (105) tables, config, mapping utils, layout service + hook. One test adjusted (ISO row 3 right edge counts tall Enter from row 2) — table unchanged. Generated snapshot file `layouts/__snapshots__/layouts.test.ts.snap`.
- ORACLE: Fase 2 design (optional `x` field, key tables 104/105, mapping utils, layout service + hook, components, CSS, tests, FORGE/AEGIS split). Full text + COMMANDER rulings (16 gaps accepted + 3 additions) in `.claude/missions/2026-12-09-fase-2-oracle-design.md`.
- SIGNAL: ANSI 104 = 104 codes, ISO 105 = ANSI + IntlBackslash (105); getLayoutMap Chromium-only (Chrome 69+, Edge 79+), HTTPS, no gesture, contains only writing-system codes (no Space/Enter/modifiers); geometry NOT detectable via API; IntlBackslash keydown = positive evidence only. Full text in `.claude/missions/2026-12-09-fase-2-signal-report.md`.

## Redeployments

## Known blockers

## Verification
SENTINEL: PASS (2026-12-09): npm ci, typecheck, lint, format, 59 tests, build all green; tables audited (104/105, no overlaps, ISO = ANSI + IntlBackslash). COMMANDER additionally diffed every code against SIGNAL list: ANSI missing/extra none; ISO extra only IntlBackslash. NOT VERIFIED (no Playwright): all browser/visual behavior — getLayoutMap labels (Chromium), Firefox fallback, narrow scroll + focus ring, reduced motion, label fit (PrtSc/ScrLk/Pause/Backspace), ISO Enter seam and pressed ring, blur-after-click, screen-reader output. Unconfirmed: ISO Backslash position on real hardware. INFO: navigator default param assumes global navigator (fine in browsers/Node 21+).
