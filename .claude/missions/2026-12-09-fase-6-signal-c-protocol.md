# SIGNAL-C report — secure local bridge (condensed, claims labelled [D] documented / [I] inferred / [U] unverified)

Scope note from SIGNAL: ~8 searches, primary pages not fetched in full.

## Transport / browser constraints
- [D] Chrome Local Network Access (LNA): permission prompt when a public-origin page reaches local/loopback; shipped Chrome 142 for fetch/subresources. https://developer.chrome.com/blog/local-network-access ; guidance: don't fire local requests on load, show UI when "denied". https://developer.chrome.com/docs/modern-web-guidance/guides/security/local-network-access
- [D/partial] Blink-dev Intent to Ship (Feb 2026) extends LNA prompts to WebSockets. [U] vendor guide says Chrome 147 enforces it (not confirmed).
- [I] ws://127.0.0.1 and ws://localhost are "potentially trustworthy" in Chromium: no mixed-content block (specs not fetched). User must click Allow once per site -> explicit "Connect to helper" button, no auto-connect.
- Firefox: [D] LNA prompt exists; rollout version inconsistent in Mozilla pages (147/149/151); [U] which stable release prompts for loopback.
- Safari: [D] WebKit does not exempt loopback from mixed content; ws://localhost blocked from HTTPS pages (webkit bug 171934); Safari 18 blocks more (bug 279249). [I] Safari would need a locally trusted cert -> recommend Chromium + Firefox only for v1.
- Origin/CORS: [D] Origin sent on WS handshakes; non-browser clients can forge/omit -> stops other websites, not local processes. WebSockets not subject to CORS: server-side Origin check is the only guard.
- Native Messaging [I]: needs an extension + host manifest; strongest origin binding but a whole extra product. WebTransport [I]: HTTP/3+TLS, same cert issue; not recommended. Custom URL protocol [I]: can launch helper only, no data stream.
- WebHID [I, unverified here]: Chrome blocks keyboard usage pages, which is why a native helper is needed.
- TLS: [D] mkcert README warns rootCA-key.pem allows intercepting TLS; dev only. [I] shipping a shared private key or installing a per-user CA is wrong; avoid by using plain ws://127.0.0.1 on Chromium/Firefox.

## Security patterns
- [D] Zoom 2019: always-on localhost server let any site start meetings, survived uninstall. Lessons [I]: no always-on server, uninstall removes it, website requests must not trigger action without consent.
- Recommended [I]: loopback-only bind; Host header check (DNS rebinding); exact Origin allowlist (https://kmbmarcos.github.io), reject missing Origin; pairing started in helper UI, short code typed in page, in-memory session token bound to Origin; random port (displayed or small probe range); visible "capture active" indicator, idle auto-stop, always-working stop; metadata only (code, down/up, timestamp, device id), no text, no disk persistence, rate limit, single client; helper exits when socket closes; prefer capture only from the keyboard the user selects.

## Distribution
- [D] Windows: Trusted Signing renamed Artifact Signing, GA Jan 2026; Public Trust for orgs in USA/Canada/EU/UK and individuals in USA/Canada only. https://learn.microsoft.com/azure/artifact-signing/quickstart . [U] exact pricing (~$9.99/mo Basic commonly quoted).
- [U] Apple Developer ID $99/yr + notarization; Linux packaging, winget, Homebrew, updaters: no sources gathered.
- [I] Auto-updater is an attack surface; for a tiny tool prefer manual updates + visible version check. MIT/Apache license helps auditability.

## Packaging [I]
Tiny Rust helper (few MB, easy to audit) vs Tauri (~5-10 MB + WebView, built-in signed updater) vs Electron (100+ MB, not recommended).

## Recommended scheme
ws://127.0.0.1:<random port>, Chromium+Firefox only; connect only after user clicks "Connect helper" (LNA prompt on gesture); loopback bind + Host check + exact Origin; helper-shown 6-digit pairing code -> in-memory token with expiry; one client; random port; capture indicator + idle timeout; metadata only; signed open-source Rust binary first. Caveat: a local malicious process can still read the pairing code — the code protects against websites, not malware already on the machine.

## Open uncertainties
Chrome version enforcing LNA for WebSockets; Firefox stable release prompting for loopback; Safari behaviour; per-OS per-keyboard capture (separate research); pricing/Apple/Linux/updater sources.
