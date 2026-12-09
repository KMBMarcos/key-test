# SIGNAL report — ANSI 104 / ISO 105 codes and getLayoutMap (verbatim extract)

Sources: UI Events Code https://www.w3.org/TR/uievents-code/ ; UI Events https://www.w3.org/TR/uievents/ ; WICG Keyboard Map https://wicg.github.io/keyboard-map/ ; MDN getLayoutMap https://developer.mozilla.org/en-US/docs/Web/API/Keyboard/getLayoutMap ; MDN Keyboard API ; MDN KeyboardEvent.location ; caniuse mdn-api_keyboard_getlayoutmap ; WebKit bug 186680 ; Mozilla bug 1469017.

## 1. ANSI 104 code list
The spec has no "ANSI 104" list; SIGNAL assembled it from the spec's code tables and the "Standard 104" layout caption. Count of 104 is SIGNAL's own arithmetic; figure images could not be read. Confidence: high for the code strings, medium-high for the assembly.

| Group | Codes | Count |
|---|---|---|
| Function row | Escape, F1..F12, PrintScreen, ScrollLock, Pause | 16 |
| Number row | Backquote, Digit1..Digit9, Digit0, Minus, Equal, Backspace | 14 |
| Tab row | Tab, KeyQ KeyW KeyE KeyR KeyT KeyY KeyU KeyI KeyO KeyP, BracketLeft, BracketRight, Backslash | 14 |
| Caps row | CapsLock, KeyA..KeyL (9 keys), Semicolon, Quote, Enter | 13 |
| Shift row | ShiftLeft, KeyZ KeyX KeyC KeyV KeyB KeyN KeyM, Comma, Period, Slash, ShiftRight | 12 |
| Bottom row | ControlLeft, MetaLeft, AltLeft, Space, AltRight, MetaRight, ContextMenu, ControlRight | 8 |
| Navigation cluster | Insert, Home, PageUp, Delete, End, PageDown | 6 |
| Arrows | ArrowUp, ArrowLeft, ArrowDown, ArrowRight | 4 |
| Numpad | NumLock, NumpadDivide, NumpadMultiply, NumpadSubtract, NumpadAdd, NumpadEnter, NumpadDecimal, Numpad0..Numpad9 | 17 |
| **Total** | | **104** |

- Meta naming: spec uses MetaLeft/MetaRight for "the Windows, Command, or other OS symbol key"; no OS-specific naming standardized. Label (Win/Cmd/Super) is ours to choose.
- Not reliably delivered: the fetched sources do NOT confirm any key as undeliverable. UI Events Code does not discuss PrintScreen, Pause or NumLock reliability. UI Events says only that "In some implementations or system configurations, some key events, or their values, might be suppressed by the IME in use" and "Depending on the character generation device, keyboard events might not be generated." Some Required codes may not exist on every platform (e.g. Mac has no Insert); on Mac the NumLock code is used for the numpad Clear key. Fn is a hardware key with no code. MDN: NumLock reports location 0 in Firefox and IE. PrintScreen keydown, Pause and Meta combos are NOT VERIFIED by primary sources. Recommendation: treat reliability as empirical, do not hardcode "unsupported" claims.

## 2. ISO 105
- Spec facts (high confidence): `IntlBackslash` is the key between left Shift and Z, labelled `\|` on UK. The "102" layout (UK figure) omits the 101-layout Backslash key above a single-row Enter and extends Enter across two rows. The spec never uses the terms "ISO" or "ANSI".
- Inference (not stated in fetched text): ISO 105 = ANSI 104 + `IntlBackslash` = 105 codes. The tall ISO Enter uses the same code `Enter`. ShiftLeft keeps its code and is only shorter. The `Backslash` code is still present but physically moves to the key beside the tall Enter (UK "#~"); this is Chromium's known behavior, medium confidence, verify against the spec figure.
- Out of scope for 104/105: `IntlRo` (between `/` and right Shift), `IntlYen` (between `=` and Backspace), `NumpadComma` (optional), Convert, NonConvert, KanaMode, Lang1..5.

## 3. navigator.keyboard.getLayoutMap()
- Support (caniuse/MDN, checked 2026-12): Chrome 69+, Edge 79+. Firefox: no support (Mozilla bug 1469017 open). Safari: no support (WebKit bug 186680 RESOLVED WONTFIX; maintainer comment cites fingerprinting; a bug comment, not a formal position). MDN: experimental, not Baseline; WICG spec is a Community Group draft.
- Secure context (HTTPS) required.
- Permissions policy feature "keyboard-map", default allowlist "self"; a blocked call rejects with SecurityError; cross-origin iframes need `allow="keyboard-map"`.
- No user gesture/permission required by spec or MDN; spec only suggests implementers MAY prompt as a fingerprinting mitigation. Chrome's own article returned 404; current Chrome behavior not verified.
- Contents: entries cover codes from the "Writing System Keys" table (Backquote, Backslash, brackets, Comma, Digit0-9, Equal, IntlBackslash, IntlRo, IntlYen, KeyA-Z, Minus, Period, Quote, Semicolon, Slash). Values are the `key` string produced with no modifiers; dead keys map to standalone characters. Codes not valid in the chosen layout are omitted. Space, Enter, Tab and modifiers are not in that table so by the spec they are absent (not stated explicitly). The spec reports the highest-priority ASCII-capable layout, not necessarily the active one (Cyrillic/Greek users may get Latin labels). Mobile may return a subset or an empty map.
- Whether `IntlBackslash` appears on US vs ES/DE/UK layouts: NOT VERIFIED (US presumably has no such entry — inference).
- `layoutchange` event fires on `navigator.keyboard` when the current layout changes (fires on return of focus if it changed in background). Adding a keyboard or changing the set of available layouts fires nothing unless the current layout changes. Spec allows caching if invalidated on that event. MDN's Keyboard API page doesn't mention `layoutchange`.

## 4. Geometry detection
- Nothing in WICG Keyboard Map, MDN or UI Events says ANSI/ISO/JIS geometry can be determined; WICG says it "only defines the code-to-key mapping". Treat geometry as NOT detectable by an API.
- `IntlBackslash`: presence as a keydown `code` is positive evidence of an extra key at that position (102/105-style). Absence proves nothing. Presence of an `IntlBackslash` entry in the layout map reflects the OS layout definition, not necessarily hardware (unverified inference). Sources do not say IntlRo/IntlYen/IntlBackslash prove a particular geometry. A manual selector with an optional "observed IntlBackslash press" hint (not a claim) is the supportable design.

## 5. KeyboardEvent.location
DOM_KEY_LOCATION_STANDARD=0, LEFT=1, RIGHT=2, NUMPAD=3, MOBILE=4, JOYSTICK=5 (MDN; UI Events defines 0–3). `code` already distinguishes ShiftLeft/ShiftRight, ControlLeft/Right, AltLeft/Right, MetaLeft/Right and numpad keys (Numpad0..9 etc.). UI Events: `code` "identifies the physical key being pressed. The value is not affected by the current keyboard layout or modifier state." So `location` is redundant for lighting keys; key off `code`. Quirks: NumLock location 0 in Firefox/IE; notebook keys acting as numpad under NumLock get a key-dependent location (MDN).

Not verified: Chrome developer article (404); PrintScreen/Pause/NumLock/Meta delivery; IntlBackslash presence in the map on US vs ISO; spec figure images; Backslash position on ISO.
