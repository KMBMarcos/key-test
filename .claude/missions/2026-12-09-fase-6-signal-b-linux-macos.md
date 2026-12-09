# SIGNAL-B report — Linux and macOS per-keyboard attribution (condensed; DOCUMENTED / COMMUNITY / INFERRED / UNVERIFIED as labelled by SIGNAL)

Scope warning from SIGNAL: several Apple/kernel pages fetched empty; INFERRED items need a primary-source or real-machine check.

## Linux
- evdev (/dev/input/eventN) is "the preferred interface for userspace to consume user input" [DOCUMENTED kernel.org input.html]; one node per input device -> natural per-device attribution. One physical keyboard may expose several nodes (keyboard + consumer/system control) [UNVERIFIED]: group by VID/PID/uniq/phys.
- libinput merges keys of all devices in a logical seat into one state [DOCUMENTED seats.html] -> worse for per-device tests. Simplest stack: udev enumerate/hotplug + evdev read. udev props ID_VENDOR_ID/ID_MODEL_ID/ID_SERIAL/ID_INPUT_KEYBOARD [INFERRED].
- Identity: EVIOCGNAME/PHYS/UNIQ/ID [INFERRED]. uniq often empty on USB; identical keyboards without serial distinguishable only by phys/by-path (changes with port). by-id/by-path symlinks; eventN not stable [INFERRED].
- Permissions: /dev/input/event* typically root:input 0660 -> `input` group (keylogger-grade privilege), udev rule, or root [INFERRED]. logind/uaccess details UNVERIFIED. Wayland has no global capture API; evdev bypasses the compositor if file access is permitted [INFERRED].
- Flatpak: --device=input needs Flatpak >=1.15.6 (Ubuntu 24.04 ships 1.14.6, rejects it) [COMMUNITY/DOCUMENTED]; Snap interfaces UNVERIFIED. Recommend plain binary/distro package.
- evdev is display-server agnostic (X11/Wayland/TTY) [INFERRED].
- KeyboardEvent.code follows physical location/USB HID naming [DOCUMENTED w3.org uievents-code]; no published evdev table: build a static map from linux/input-event-codes.h (+ Chromium dom_code_data.inc as reference) [INFERRED]. Fn/international keys vary.
- Recommendation: udev enumerate filter ID_INPUT_KEYBOARD; read EV_KEY read-only, skip autorepeat value 2; never grab exclusively; map KEY_* -> code, pass unknown raw; ordinary user with explicit udev rule/input group + documented risk; localhost WS with origin+token; static binary.
- Cannot attribute: identical keyboards w/o serial moving ports; wireless dongle merging keyboards; KVM/hubs; keyd/kmonad virtual devices; Fn/firmware keys.

## macOS
- IOHIDManager: per-device matching/removal + input value callbacks; device from IOHIDValueGetElement/IOHIDElementGetDevice; props vendor/product/serial/location/product/transport [INFERRED; Apple URLs 404]. Observe-only.
- CGEventTap: no device identity [COMMUNITY]; keyboardType identical across external keyboards [COMMUNITY]. GCKeyboard is one coalesced keyboard [UNVERIFIED].
- Permissions: Input Monitoring (kTCCServiceListenEvent) for IOHIDManager keyboard open and listen taps [DOCUMENTED in IOKitUser source]; Accessibility only for active taps [INFERRED]. Reports: IOHIDCheckAccess/RequestAccess sometimes always denied; failures on macOS 15; kIOReturnNotPermitted on open without grant [COMMUNITY].
- Unsigned CLI: grant attributed to responsible process (Terminal) [COMMUNITY]; a signed .app with stable bundle ID keeps TCC grant [INFERRED] -> signed/notarized .app is the reliable route.
- Secure Input stops event taps [COMMUNITY]; effect on IOHIDManager UNVERIFIED -> test. App Store: poor fit; distribute Developer ID + notarization [INFERRED]. Universal binary arm64+x86_64.
- HID usage page 0x07 -> code is near-mechanical via HID usage tables + W3C code list; special cases Backslash/IntlHash/IntlBackslash/JIS; ignore usages 0x00-0x03 [INFERRED].
- Recommendation: signed notarized universal .app; IOHIDManager matching usage page 1/usage 6; filter page 7; attribute via originating device; request Input Monitoring only on explicit user action, handle denial; non-seized; same localhost WS+origin+token; test Secure Input, multi-keyboard, Bluetooth.
- Cannot attribute: dongle/KVM merged devices; identical keyboards without serial (location ID changes by port); built-in laptop keyboard multiple HID interfaces; Karabiner/virtual HID; Bluetooth location semantics UNVERIFIED.

## Open uncertainties
Secure Input vs IOHIDManager; TCC for unsigned binary outside Terminal; where macOS prompts (Open vs RequestAccess); logind uaccess for input devices; Snap, XInput2, Rosetta; Apple notarization docs.
