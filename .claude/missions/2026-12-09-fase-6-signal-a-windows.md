# SIGNAL-A report — Windows per-keyboard attribution (condensed; [D] documented / [I] inferred / [U] unverified as labelled by SIGNAL)

## Raw Input
- [D] RegisterRawInputDevices UsagePage 0x01/Usage 0x06 + RIDEV_INPUTSINK receives keyboard input while not foreground; hwndTarget mandatory with INPUTSINK. WM_INPUT wParam RIM_INPUT(0)/RIM_INPUTSINK(1). Source can be distinguished per device even for same device type. MS recommends raw input over LL hooks. RIDEV_DEVNOTIFY gives arrival/removal. Don't use RIDEV_NOLEGACY/NOHOTKEYS. Must call DefWindowProc for RIM_INPUT. (learn.microsoft.com rawinputdevice, wm-input, about-raw-input, lowlevelkeyboardproc)
- [I] Message-only window works in practice, not documented; fallback hidden top-level window; spike needed.
- Identity [D]: header.hDevice per WM_INPUT; GetRawInputDeviceList; GetRawInputDeviceInfo RIDI_DEVICENAME (\\?\HID#VID_..&PID_..&MI_..#...) and RIDI_DEVICEINFO (VID/PID/version). hDevice lifetime undocumented [U] -> session-scoped; stable key = RIDI_DEVICENAME path/hash [I]; same keyboard on another port likely different path [I]. Composite devices appear as several raw-input devices (MI_xx) [D]; grouping by container ID not researched [U]. Modern machines expose many special "keyboards" (laptop knobs) [D, Raymond Chen] -> show only devices that produced events.
- Virtual keyboards (RDP/KVM/injected input): authoritative evidence not found [U]; hDevice for SendInput injected input [U]; remappers using hooks don't change hDevice [I]. Bluetooth keyboards go through the same HID stack [D].
- Fidelity [D]: RAWKEYBOARD MakeCode, Flags (BREAK=1,E0=2,E1=4), VKey, Message. Scan code = MakeCode&0x7f + E0/E1 prefix; ignore overrun and VKey>=255; MakeCode may be 0 for multimedia -> MapVirtualKey fallback. MS scan-code-to-HID table exists (about-keyboard-input) -> static table to KeyboardEvent.code. Quirks: Pause E1 1D 45 vs NumLock 0x45; PrintScreen E0 37 / 0x54 with Alt; Ctrl+Pause=Break E0 46; Right Shift 0x36 not extended; LANG1/LANG2 release only; 0x2B shared Backslash/IntlHash (needs layout); NonUsBackslash 0x56. Fake Shift (E0 2A/AA) [U/I]: drop and verify empirically. No repeat flag: derive from duplicate make [I]. Raw input is pre-layout, fits `code` model [I].

## Alternatives
Raw Input: recommended (user mode, no driver/admin). WH_KEYBOARD_LL: no device identity, can block input, silently removed on timeout. hidapi/HID: not viable, OS opens keyboard collections exclusively [D]. Kernel filter driver (Kbfiltr): out of scope (signing). SendInput: n/a.

## Permissions/security
- UIPI/elevated foreground [U]: believed raw input delivered regardless [I, Low-Med]; test with elevated cmd/regedit focused. Secure desktop/lock screen: no input expected [I]. AV/EDR [U]: expect keylogger heuristics on RegisterRawInputDevices sink from unsigned binary [I]; mitigate with signing, no global hook, no persistent log, loopback only, visible UI.
- SmartScreen/Smart App Control [D]: unsigned starts with zero reputation; EV no longer bypasses; SAC may block unsigned binaries without reputation. (learn.microsoft.com smartscreen-reputation)

## Language/size/autostart [I/U]
Rust (windows crate) few hundred KB-~1MB; C++ smallest; C# larger. No auto-start by default; visible tray/console indicator.

## Recommended minimal approach
Single user-mode exe, message-only (fallback hidden) window, RegisterRawInputDevices(0x01/0x06, INPUTSINK|DEVNOTIFY, no NOLEGACY); map hDevice -> device path cache refreshed on DEVNOTIFY; static scan-code -> code table; drop fake-Shift/overrun/VKey255; repeat from duplicate make; no hooks/HID/drivers; send {deviceId, code, down/up, timestamp} over opt-in visible localhost channel; sign exe; 1-day spike to resolve [U]s (message-only window, elevated foreground, RDP/KVM/injected hDevice, fake Shift, path stability across ports, AV behaviour).
