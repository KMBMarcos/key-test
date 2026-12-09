# Mission State — fix-pantalla-negra

- **Date:** 2026-12-09
- **Objective:** Fix the black screen: app flashes then stays black on load/refresh.
- **Status:** COMPLETE

## Units deployed

| Unit | Mode | Assigned objective | Status |
|---|---|---|---|
| (COMMANDER) | direct | Reproduce in headless Chrome via CDP script; identify root cause | done |
| FORGE | sequential | Fix `subscribeToLayoutMap` + regression test with a fake that is NOT an EventTarget | done |
| SENTINEL | sequential | Independent verification incl. real headless Chrome run (render, no console errors, key lights on input) | done |

## Diagnosis (COMMANDER, reproduced)
Headless Chrome (CDP) on `http://localhost:5173/`: `#root` ends with 0 children, console shows `Uncaught TypeError: keyboard.addEventListener is not a function` at `src/services/keyboard-layout.service.ts:20` (called from `useKeyboardLayout.ts:9` effect). React unmounts the whole tree (no error boundary) → black body.
Root cause: in Chromium, `navigator.keyboard` (Keyboard interface) has `getLayoutMap()` but is not an `EventTarget`; the service only feature-detected `getLayoutMap`. The Fase 2 unit tests used a fake extending `EventTarget`, so the bug was invisible; SENTINEL/AEGIS could not run a real browser. (ORACLE's design text said "feature-detects addEventListener" but the code did not.)
Repro tool: `C:\Users\TIC06\AppData\Local\Temp\claude\s\779833176283\scratchpad\cdp-check.mjs` (Node CDP client; needs Chrome headless with --remote-debugging-port).

## COMMANDER decisions
- Fix the root cause in the service (guard `addEventListener`/`removeEventListener`; still load the map once when `layoutchange` is unavailable).
- Add a regression test whose fake keyboard has only `getLayoutMap` (no EventTarget).
- A root error boundary is NOT added in this fix (out of scope; mention to user as optional hardening).

## Reports received
- FORGE: fix in `keyboard-layout.service.ts` (KeyboardLike extends Partial<EventTarget>; guarded add/removeEventListener; still loads map once) + 3 regression tests with a plain-object fake. typecheck/lint/format/test (62)/build green. No browser run by FORGE.

## Redeployments

## Known blockers

## Verification
SENTINEL: PASS (2026-12-09), verified in REAL headless Chrome 158: #root renders, 104 keys, 0 exceptions/console errors (favicon 404 only); KeyA pressed→tested, ShiftLeft/ShiftRight independent, Numpad1≠Digit1; ISO 105 button (105 keys, blur after click OK); IntlBackslash hint; reload OK; 600px scrolls horizontally without page overflow; label fit OK at 1500px (0 overflows). 62 tests, typecheck/lint/format/build green. Not verified: physical keyboard (CDP synthetic events), Firefox/Safari, label fit at 600px, layoutchange refresh in Chrome (Chrome Keyboard has no EventTarget; map loads once per page load). INFO: ISO Enter drawn as tall rectangle not L (seam fallback), 13px layout shift when Auto notice disappears, favicon 404.
