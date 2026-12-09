# Mission State — fase-4-webhid

- **Date:** 2026-12-09
- **Objective:** Execute Fase 4 (docs/fases/fase-4-webhid.md): honest, working WebHID device panel — feature detection, explicit permission request, authorized-device enumeration (vendor/product/state), safe open/close, denied-permission and disconnect handling, investigation of keyboard-report compatibility; no per-device input selection until real captured reports are validated.
- **Status:** COMPLETE

## Units deployed

| Unit | Mode | Assigned objective | Status |
|---|---|---|---|
| SIGNAL | sequential | Verify WebHID facts: support, secure context/permissions policy/gesture, requestDevice filters, protected/blocklisted collections (keyboards), getDevices/connect/disconnect events, open/close semantics, inputreport format, boot keyboard report layout, HID usage tables | done |
| ORACLE | sequential | Design service/hook/types/panel, honest state model, test plan, FORGE/AEGIS split | done |
| FORGE | sequential | types, hid.service, useHID, tests (with fakes) | done |
| AEGIS | sequential | DevicePanel/DeviceStatus + wiring + visual self-check with a stubbed navigator.hid | done |
| SENTINEL | sequential | Verify incl. real Chrome (real navigator.hid + stub injection) | done (2 passes) |

## COMMANDER decisions (so far)
- Response language: English.
- Work on a COPY of the project for any `npm ci`/reinstall in verification (Fase 3 incident: a user-owned dev server holds locks on node_modules); never run `npm ci` in the project root; never kill processes not started by CORVUS (the user's dev server on port 5173 and their Chrome are running).
- No persistence; no new dependencies unless SIGNAL/ORACLE prove one necessary (prefer none; WebHID types may need local declarations — lib.dom has no `navigator.hid`).
- `KeyboardInputEvent.source` stays `'browser'` unless real, validated HID input reports are parsed into events; never assign `'hid'` by default.
- No commits unless the user asks.

## Reports received
- SENTINEL (1st pass): PASS, verified in real Chrome 158 on a copy: stub scenarios + unsupported variants (incl. hid without event methods) + real un-stubbed API (getDevices resolved, no chooser) + insecure context (LAN IP over http → "Requiere HTTPS o localhost"); 114 tests; no console errors. MINOR: (1) failed close leaves row "receiving" with frozen counter and notice says "no se pudo abrir" (wrong copy for a close); (2) pagehide while open() pending can dispatch opened with no listener. INFO: primary button 3.96:1 (accepted gap). Not verified: any real device/native chooser.
- AEGIS: UI done (DeviceStatus, DevicePanel, InputSource webHid row, CSS, App wiring, HelpPanel copy, README/CLAUDE.md). Gates green (114 tests) in root. Real headless Chrome + injected stub on a COPY (ports 5417/9477): checklist 1,3-14 run, no console errors, requestCalls=0 on load, open/close/reports/connect/disconnect/pagehide verified. Not verified: insecure context in browser, real API (15), native chooser, real keyboard behavior, focus-visible outlines (screenshot not read), monitor SOURCE field. Deviations: DeviceStatus has no error prop; last report ID rendered as 0x%02X inline. Accepted: primary button 3.96:1.
- FORGE: logic half done. 10 files/114 tests, typecheck/lint/format/build green, no reinstall. Exports as designed; small deviations: pluralization in summarizeHid, "El dispositivo" name fallback in notices, requestingRef synced in an effect (react-hooks v7), closeAll only closes devices we opened. Hook not browser-tested yet.
- ORACLE: Fase 4 design — WebHID = inspector only (never a key source, `source` stays browser), `filters: []`, guarded events, pure reducer+formatters, 200ms report throttle, collapsed Disclosure + InputSource summary, permission explanation before the single purple primary button, stub spec + 15-point checklist. 13 gaps accepted. Full text + rulings in `.claude/missions/2026-12-09-fase-4-oracle-design.md`.
- SIGNAL: WebHID Chromium-only (89+ desktop), HTTPS, `requestDevice` needs transient activation (SecurityError otherwise; user cancel = empty array), no manufacturer attribute (only vendorId/productId/productName, may be empty; no serial), one physical device = several HIDDevice per interface, `getDevices()` never prompts. CRITICAL: Chrome protects keyboard/mouse collections — standard keyboards cannot deliver key reports via WebHID; only non-protected collections (vendor-defined, consumer) possible. Boot report layout + usage→code table given. No HID emulation in stock Chrome → inject JS stub via CDP. Full text in `.claude/missions/2026-12-09-fase-4-signal-report.md`.

## Redeployments
- FORGE, attempt 1 (not a SENTINEL FAIL; COMMANDER chose to fix MINOR #1 and #2 for honesty): close-failed notice + inspector kept live on close failure (re-subscribe, totalsRef), generation counter (genRef) instead of aliveRef so a late-resolving open after pagehide closes the device and does not dispatch opened; 116 tests green; hook paths untested in node — SENTINEL re-check in Chrome running

## Known blockers

## Verification
SENTINEL: PASS (2026-12-09), 2 passes in real Chrome 158 (stub + real un-stubbed API + insecure context + unsupported variants), 116 tests, all gates green. Pass 2 verified the failed-close and late-open-after-pagehide fixes (counter 5→8→10 after failed closes; late open stays closed, device closed; bfcache OK). COMMANDER applied the last MINOR directly (devicesRef guard before re-listen after a failed close, useHID.ts) and re-ran typecheck/lint/format/tests. NOT VERIFIED: anything with a real device or the native chooser (whether a real keyboard appears, opens or sends reports; real unplug/replug; permission persistence; in-use indicator). Hook logic (genRef, listen, failed close) has no automated unit tests (no jsdom/RTL by decision) — covered by browser runs only. Accepted: primary button white on purple 3.96:1.
