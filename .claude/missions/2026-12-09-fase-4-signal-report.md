# SIGNAL report — WebHID facts (verified 2026-12-09; "NV" = not verified by a primary source)

## 1. Support / policy / gestures
- Support (caniuse https://caniuse.com/webhid): Chrome 89+, Edge 89+, Opera 76+ desktop; Chrome Android 158 listed (medium confidence, caniuse only). Firefox (incl. Android), Safari (incl. iOS), Samsung Internet: NOT supported (Chrome article https://developer.chrome.com/articles/hid). MDN: limited availability/experimental; available in dedicated workers, not shared workers (https://developer.mozilla.org/en-US/docs/Web/API/WebHID_API).
- Feature detection: `"hid" in navigator`. Secure context only (HTTPS or localhost) — `[SecureContext]` (spec https://wicg.github.io/webhid/).
- Permissions-Policy feature `hid`, default allowlist `'self'`; cross-origin iframes need `allow="hid"` (exact iframe wording NV).
- `requestDevice()`: rejects `SecurityError` if policy blocks or NO transient user activation; `NotSupportedError` outside a Window; `TypeError` for invalid filters or an EMPTY `exclusionFilters` array. If the user cancels/picks nothing it RESOLVES with an EMPTY ARRAY (no throw). Browser/enterprise block: NV — no distinct error defined; handle defensively as "empty array or a rejection". `NotAllowedError` appears only for blocked reports in send/receive methods.

## 2. API surface
- `getDevices()`: only previously granted, not forgotten devices; NEVER prompts; rejects `SecurityError` if policy blocks.
- `requestDevice({filters})`: `filters: []` used in MDN's example (lists all non-blocked devices); optional `exclusionFilters`.
- Events `connect` / `disconnect` on `navigator.hid` as `HIDConnectionEvent` with `.device`. Chrome: remove `event.device` from the UI on disconnect.
- `HIDDevice`: `opened`, `vendorId`, `productId`, `productName`, `collections` (frozen top-level collections: `usagePage`, `usage`, `inputReports`, `outputReports`, `featureReports`, each with `reportId`), `open()`, `close()`, `forget()`, `sendReport`, `receiveFeatureReport`.
- Errors: `open()` rejects `InvalidStateError` if not closed, `NetworkError` if the OS fails to open (covers another app holding it / OS-exclusive; no distinct "in use" error). `close()` rejects `InvalidStateError` if forgotten/forgetting/opening/closing; pending promises reject `AbortError`. `forget()` revokes access (Chrome: all interfaces of that physical device) and rejects pending promises `AbortError`.
- `inputreport`: `HIDInputReportEvent` with `device`, `reportId` (0 when the interface has no report IDs), `data` (DataView; omits the report ID byte when report IDs are used), `timeStamp`.
- Manufacturer: there is NO manufacturer attribute. `productName` comes from the USB product string / Bluetooth Device Name and can be an EMPTY string. No serial number or Bluetooth address. A "manufacturer" would need our own vendorId→name table; if shown, label it "vendor ID 0xXXXX" and any name as a lookup guess.
- Identity: two identical devices share vendorId/productId/productName; keep identity only by object reference/index in the session. One physical device can yield SEVERAL `HIDDevice` objects (one per HID interface) — a composite keyboard appears as multiple entries.

## 3. Keyboards (CRITICAL)
- Chrome article: Chrome checks each top-level collection's usage; if protected (e.g. generic keyboard, mouse) the site "won't be able to send and receive any reports defined in that collection."
- Chromium `IsProtected()` (2014 diff https://codereview.chromium.org/317783010/diff/20001/device/hid/hid_usage_and_page.cc): Generic Desktop Pointer, Mouse, Keyboard, Keypad + whole Keyboard/Keypad page + System Control range protected; current-day list NV. Current `hid_blocklist.cc` has NO keyboard rules (only FIDO collections, security-key vendor/product pairs, a Jabra report) — keyboard protection is a separate mechanism.
- Exact chooser listing / `open()` result for keyboard-only devices NV. Protected collections' reports are dropped by design. A composite keyboard with vendor-defined 0xFF00+ collections can expose only those non-protected collections (e.g. RGB/firmware config). Whether Chrome hides keyboard-only devices from the chooser is NV.
- Overrides: enterprise policies `WebHidAllowAllDevicesForUrls`, `WebHidAllowDevicesWithHidUsagesForUrls` (mandatory policy only); whether they lift keyboard/mouse protection NV; Chromium switch `kDisableHidBlocklist` exists; no documented user-facing flag to unprotect keyboards.
- Conclusion (medium-high): you CANNOT rely on WebHID to read key presses from a standard USB/Bluetooth HID keyboard in Chrome. Possible exceptions: non-keyboard-usage collections (vendor-defined, consumer-control/media keys) if they expose input reports. The panel must start at "no key reports received" and only upgrade when real `inputreport` events arrive.

## 4. Boot keyboard report (HID 1.11 App. B + Usage Tables, page 0x07; standard knowledge, PDFs not re-fetched)
- 8-byte input report: byte 0 modifier bitmask (bit0 LCtrl, 1 LShift, 2 LAlt, 3 LGUI, 4 RCtrl, 5 RShift, 6 RAlt, 7 RGUI), byte 1 reserved, bytes 2–7 up to six key usages (0 = none, 1 = ErrorRollOver/overflow).
- Usage → `KeyboardEvent.code`: 0x04–0x1D KeyA..KeyZ; 0x1E–0x26 Digit1..Digit9, 0x27 Digit0; 0x28 Enter, 0x29 Escape, 0x2A Backspace, 0x2B Tab, 0x2C Space; 0x2D Minus, 0x2E Equal, 0x2F BracketLeft, 0x30 BracketRight, 0x31 Backslash, 0x33 Semicolon, 0x34 Quote, 0x35 Backquote, 0x36 Comma, 0x37 Period, 0x38 Slash, 0x39 CapsLock; 0x3A–0x45 F1..F12; 0x46 PrintScreen, 0x47 ScrollLock, 0x48 Pause, 0x49 Insert, 0x4A Home, 0x4B PageUp, 0x4C Delete, 0x4D End, 0x4E PageDown; 0x4F ArrowRight, 0x50 ArrowLeft, 0x51 ArrowDown, 0x52 ArrowUp; 0x53 NumLock, 0x54 NumpadDivide, 0x55 NumpadMultiply, 0x56 NumpadSubtract, 0x57 NumpadAdd, 0x58 NumpadEnter, 0x59–0x61 Numpad1..Numpad9, 0x62 Numpad0, 0x63 NumpadDecimal; modifier bits → ControlLeft, ShiftLeft, AltLeft, MetaLeft, ControlRight, ShiftRight, AltRight, MetaRight (usages 0xE0–0xE7). (Mapping is by convention, not a WebHID guarantee.)
- NKRO bitmap reports: one bit per usage, no fixed layout. `event.reportId` carries the report ID, `data` excludes it; no report IDs → `reportId` 0.
- Parseable without a descriptor: only an ASSUMPTION that the report is boot layout (8 bytes) — a guess, not a fact. NKRO, reserved byte position, vendor reports, Consumer-page reports cannot be parsed reliably without `collections` info and the actual descriptor; WebHID exposes `collections` but NOT the raw descriptor bytes. Exact `collections` report-item fields (usages, sizes, logical min/max) NV.

## 5. Lifecycle
- Permission persists: `getDevices()` returns previously granted devices; duration across browser sessions NV.
- Auto-close on unload/navigation: NV — do not rely on it; close explicitly in cleanup.
- Two tabs opening the same device: NV; `open()` can fail `NetworkError`.
- Physical disconnect: `disconnect` fires on `navigator.hid`; `opened` after disconnect and pending-promise behavior NV — treat `opened` as untrustworthy, remove the device from the list.
- React StrictMode (SIGNAL's inference, not sourced): make open/close idempotent, check `device.opened` before `open()`, catch `InvalidStateError`, close in effect cleanup.

## 6. Privacy
Spec: devices hidden until the user grants access through a chooser; browser should show an in-use indicator while open; keyboards can be kept from sites via blocklist/filters. Chrome: one device at a time, chosen by the user. No requirement that the page show IDs (NV beyond the chooser).

## 7. Testing without hardware
No supported CDP/DevTools HID emulation. Chromium internals only (WPT `fake-hid.js` MojoJS fake; C++ `fake_hid_manager.h`) — not usable in stock Chrome. Right path: a JS stub of `navigator.hid` injected via CDP `Page.addScriptToEvaluateOnNewDocument`, mimicking the rejections (SecurityError without activation, empty array on cancel).

Not checked by SIGNAL: Chromium's current `IsProtected()` source, exact chooser behavior for keyboards, whether allow-all policy lifts keyboard protection, tab concurrency, USB-IF PDFs.
