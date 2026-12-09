# ORACLE design — Fase 4 WebHID (extract of ORACLE report; COMMANDER rulings at the end override)

## Analysis (key points)
- Under SIGNAL's facts WebHID cannot give key presses from a standard keyboard in Chrome (keyboard/mouse collections protected). Fase 4 = device inspector + permission handling + open/close lifecycle + raw report counter. NOT a capture source: `KeyboardInputEvent.source` stays `'browser'`; nothing from HID goes to `useKeyboard`, the session reducer, stats, the matrix or the monitor.
- WebHID never exposes unauthorized devices → "detected" and "authorized" are the same set of entries; model: "detected" = API-level (support + enumeration), "authorized" = every listed entry.
- Tests are node-only with no React testing library → logic in pure modules (reducer, formatters) + thin service tested with plain-object fakes; `useHID` is thin glue verified in the browser.
- Fase 2 regression: `navigator.keyboard` was not an EventTarget and crashed the app. EVERY `addEventListener`/`removeEventListener` on `navigator.hid` and on devices must be guarded with `typeof … === 'function'`, and every API call wrapped (a synchronous throw becomes a rejection).
- `requestDevice` needs transient user activation: the click handler must call `hid.requestDevice` SYNCHRONOUSLY (no `await` before it) — comment this at the call site.
- ESLint react-hooks v7 flags `setState` inside effects → use `useReducer` + `dispatch` inside async callbacks (as `useKeyboardLayout` does). Tests sit next to code as `*.test.ts`.

## 2.1 Types — `src/types/device.types.ts` (FORGE)
Local exported `*Like` interfaces (NOT `declare global`; plain-object fakes must satisfy them):
```ts
// lib.dom has no WebHID. Event methods are optional on purpose (Fase 2 navigator.keyboard lesson).
type MaybeEventTarget = Partial<Pick<EventTarget, 'addEventListener' | 'removeEventListener'>>
export interface HidReportInfoLike { reportId: number }
export interface HidCollectionLike { usagePage: number; usage: number; inputReports?: readonly HidReportInfoLike[] }
export interface HidDeviceLike extends MaybeEventTarget {
  readonly opened: boolean; readonly vendorId: number; readonly productId: number
  readonly productName: string; readonly collections?: readonly HidCollectionLike[]
  open(): Promise<void>; close(): Promise<void>
}
export interface HidLike extends MaybeEventTarget {
  getDevices(): Promise<HidDeviceLike[]>
  requestDevice(options: { filters: readonly object[] }): Promise<HidDeviceLike[]>
}
export interface HidConnectionEventLike extends Event { readonly device: HidDeviceLike }
export interface HidInputReportEventLike extends Event { readonly device: HidDeviceLike; readonly reportId: number; readonly data: DataView }

export type HidSupport = 'supported' | 'unsupported' | 'insecure'
export type HidErrorKind = 'blocked' | 'open-failed' | 'busy' | 'unknown'
export type HidNoticeKind = HidErrorKind | 'granted' | 'already-granted' | 'cancelled' | 'opened' | 'closed' | 'disconnected'
export interface HidNotice { kind: HidNoticeKind; deviceName?: string }

export interface HidCollectionSummary { usagePage: number; usage: number; inputReportIds: readonly number[] }
export interface HidDeviceInfo {           // immutable snapshot, built once per HIDDevice object
  id: string                               // session-local 'hid-1', 'hid-2'… (WeakMap by object identity; no serial exists)
  vendorId: number; productId: number; productName: string   // '' allowed
  collections: readonly HidCollectionSummary[]
  hasKeyboardCollection: boolean           // usagePage 0x01 & usage 0x06|0x07, or usagePage 0x07
  declaresInputReports: boolean            // any collection with inputReports.length > 0
}
export interface HidReportStats { count: number; lastAt: number; lastReportId: number; lastLength: number; lastBytes: string } // lastBytes = hex of first 16 bytes
export interface HidDeviceEntry extends HidDeviceInfo {
  opened: boolean                          // true only after OUR open() resolved; false after our close() resolved / detach
  pending: 'open' | 'close' | null
  error: HidErrorKind | null               // last open/close failure; cleared on next attempt
  reports: HidReportStats | null           // null until first report since last open; reset on every open
}
export type HidDeviceStatus = 'closed' | 'opening' | 'open' | 'receiving' | 'closing' | 'error'
export interface HidState { devices: readonly HidDeviceEntry[]; requesting: boolean; notice: HidNotice | null }
export type HidAction =
  | { type: 'enumerated'; devices: HidDeviceInfo[] }            // getDevices / connect: merge, never duplicates
  | { type: 'requestStarted' }
  | { type: 'requestFinished'; devices: HidDeviceInfo[] }       // [] -> notice cancelled; no new ids -> already-granted; else granted
  | { type: 'failed'; error: HidErrorKind; id?: string }        // request/enumerate (no id) or open/close (id)
  | { type: 'disconnected'; id: string }                        // remove entry + notice
  | { type: 'pending'; id: string; op: 'open' | 'close' }
  | { type: 'opened'; id: string } | { type: 'closed'; id: string }
  | { type: 'reports'; id: string; stats: HidReportStats }      // ignored unless entry.opened
  | { type: 'detached' }                                        // unmount/pagehide: all opened=false, pending=null
```
Flags: Detected = `support === 'supported'` and entry returned by the API; Authorized = entry is in `devices`; Opened = `entry.opened`; Compatible with the operation (reading input reports) = `status === 'receiving'` = `opened && reports.count > 0`. There is deliberately NO state meaning "key source".

## 2.2 Service — `src/services/hid.service.ts` (FORGE)
No side effects at import; every function takes its dependencies as parameters with defaults (like `subscribeToLayoutMap`).
```ts
export function getHid(nav: Navigator = navigator): HidLike | undefined   // returns hid only if getDevices AND requestDevice are functions
export function getHidSupport(nav = navigator, secure = globalThis.isSecureContext): HidSupport
  // getHid(nav) ? 'supported' : secure === false ? 'insecure' : 'unsupported'   — do NOT use `'hid' in navigator` alone
export function getAuthorizedDevices(hid: HidLike): Promise<HidDeviceLike[]>   // wraps sync throw into rejection
export function requestDevices(hid: HidLike): Promise<HidDeviceLike[]>
  // hid.requestDevice({ filters: [] }) called SYNCHRONOUSLY. No exclusionFilters (empty array = TypeError; Chrome already blocklists FIDO).
export async function openDevice(d: HidDeviceLike): Promise<void>
  // if d.opened return; try await d.open() catch(e){ if (name(e)==='InvalidStateError' && d.opened) return; throw e }
export async function closeDevice(d: HidDeviceLike): Promise<void>
  // if !d.opened return; try await d.close() catch(e){ if (name(e)==='InvalidStateError') return; throw e }
export function subscribeToHidConnections(hid, h: { onConnect(d): void; onDisconnect(d): void }): () => void  // guarded add/remove
export function subscribeToInputReports(d, onReport: (e: HidInputReportEventLike) => void): () => void       // guarded add/remove
export function describeDevice(d: HidDeviceLike, id: string): HidDeviceInfo   // tolerates missing collections/inputReports
export function classifyHidError(e: unknown): HidErrorKind
  // reads (e as {name?}).name: SecurityError|NotAllowedError -> blocked; NetworkError -> open-failed; InvalidStateError|AbortError -> busy; else -> unknown
```
Filters: `filters: []` (a keyboard usage filter would list only collections Chrome protects → misleading; vendor filters need a vendor table → rejected).

## 2.3 Pure modules (FORGE)
`src/utils/hid-session.ts` (pattern of `keyboard-session.ts`): `createHidState()`, `hidReducer`, `getDeviceStatus(entry)`, `accumulateReport(prev: HidReportStats | null, e: { reportId; data: DataView; timeStamp }): HidReportStats`.
`getDeviceStatus` order: pending open → `opening`; pending close → `closing`; `opened && reports?.count` → `receiving`; `opened` → `open`; `error` → `error`; else `closed`.
Reducer rules: merges keep existing entries untouched, by `id`; `opened`/`closed`/`failed`/`reports` for an unknown id are no-ops; `opened` resets `reports` to null and clears `error`; `failed` with an id sets `error`, `pending=null` and a notice; without an id it sets the notice and `requesting=false`; every request/open/close/disconnect outcome replaces `notice`; `closed` drops reports (reset on open anyway); `reports` on a non-opened entry returns the same state reference; `requestFinished([])` → notice `cancelled` and `requesting=false`; only known ids → `already-granted`; new ids → `granted`; `detached` sets all `opened=false`, `pending=null`; `disconnected` removes the entry + notice with the device name.
`src/utils/hid-format.ts` (pattern of `event-format.ts`): `formatHexId(n)` → `0x046D` (4 digits, uppercase); `formatReportBytes(view, max = 16)` → `01 00 04 00 …` (adds ` …` when truncated; empty view → ''); `describeUsage(page, usage)` ONLY these facts: 0x01:0x02 Ratón, 0x01:0x06 Teclado, 0x01:0x07 Keypad, 0x01:0x04/0x05 Joystick/Gamepad, 0x0C:0x01 Control de consumo (multimedia), page ≥ 0xFF00 → Definida por el fabricante; otherwise `''`; `deviceDisplayName(info)` → `productName.trim() || 'Sin nombre de producto'`; `formatHidNotice(notice)` → Spanish string (table below); `summarizeHid(support, devices)` → one-line summary.
Report parsing decision: Fase 4 does NOT parse reports and has NO boot-keyboard classifier (protected keyboard reports never arrive; vendor/consumer reports would give false positives). Investigation task met by the raw inspector (count, last report id, length, hex preview, last timestamp), the per-device keyboard-collection note, and a README finding. Before `source: 'hid'` could ever exist (future): reports from a Keyboard/Keypad collection or documented vendor collection; format known from declared report items/docs, not guessed; calibration run matching `KeyboardEvent.code`; explicit user choice of that device.

## 2.4 Hook — `src/hooks/useHID.ts` (FORGE)
```ts
export interface UseHidResult {
  support: HidSupport; devices: readonly HidDeviceEntry[]; requesting: boolean; notice: HidNotice | null
  request(): void; open(id: string): void; close(id: string): void
}
export function useHID(): UseHidResult   // use once at app level
```
- `support = useMemo(() => getHidSupport(), [])` (not reducer state).
- Refs: `idsRef: WeakMap<HidDeviceLike, string>` + counter for `idFor(device)`; `devicesRef: Map<string, HidDeviceLike>`; `subsRef: Map<string, () => void>` (inputreport unsubscribes for devices we opened); `pendingStatsRef: Map<string, HidReportStats>` + `flushTimerRef`.
- Mount effect (only when supported): `let cancelled = false`; subscribe to connect/disconnect (connect → `enumerated` with `[describe(d)]`; disconnect → unsubscribe its inputreport listener, delete from refs, dispatch `disconnected`, do NOT call `close()` on a gone device); call `getAuthorizedDevices(hid)` (allowed on load: never prompts) then if not cancelled dispatch `enumerated` (or `failed` with `classifyHidError`); add `window` `pagehide` → `closeAll()`; cleanup: `cancelled = true`, remove all listeners, `closeAll()`. `closeAll()`: unsubscribe every `subsRef` entry, fire-and-forget `closeDevice(d).catch(() => {})`, clear the timer, dispatch `detached`. StrictMode: late `getDevices` results dropped by `cancelled`; refs survive.
- `request()`: bail if `requesting`; dispatch `requestStarted`, then call `requestDevices(hid)` in the SAME synchronous tick; `.then` → `requestFinished` with described devices; `.catch` → `failed`. Never opens automatically.
- `open(id)`: dispatch `pending`; subscribe to inputreport FIRST (handler feeds `pendingStatsRef` via `accumulateReport`; if no timer pending `setTimeout(flush, 200)`; flush dispatches `reports` per id); call `openDevice`; success → `opened`; failure → unsubscribe then `failed{id}`; if entry disappeared or hook unmounted meanwhile → `closeDevice` and unsubscribe.
- `close(id)`: dispatch `pending`, unsubscribe inputreport, `closeDevice`; success → `closed`; failure → `failed{id}`.
- Throttle at 200 ms (vendor collections can report at 1 kHz).

## 2.5 UI (AEGIS)
Composition: `InputSource` gets one more `<div><dt>WebHID</dt><dd>{summary}</dd></div>` (new prop `webHid: string`), always visible. Right after `<section className="app__setup">` and before `Statistics`, render `<DevicePanel {...hid} />` wrapped in the existing `Disclosure` titled `Dispositivos WebHID`, collapsed by default. Collapsing does NOT close devices (summary shows `· 1 abierta`).
`summarizeHid` outputs: `No disponible en este navegador` | `Requiere HTTPS o localhost` | `Disponible · sin interfaces autorizadas` | `Disponible · 2 interfaces autorizadas · 1 abierta`.
`DevicePanel` (`src/components/device/DevicePanel.tsx`, props `UseHidResult`):
1. If `support !== 'supported'`: neutral `<p>`, no button. unsupported: «WebHID no está disponible en este navegador (funciona en Chrome y Edge de escritorio). La prueba de teclas no lo necesita: sigue funcionando con Browser Input.» insecure: «WebHID solo funciona en un contexto seguro (HTTPS o localhost). La prueba de teclas sigue funcionando con Browser Input.»
2. Permission explanation ALWAYS shown before the button, `<ul id={explId}>`: «WebHID es opcional y no se usa para detectar teclas: la prueba sigue usando Browser Input.» / «Al pulsar el botón, el navegador abre su propio selector. La página solo verá el dispositivo que tú elijas; nada se solicita al cargar la página.» / «Con el permiso se puede consultar su ID de fabricante y de producto, su nombre, sus colecciones HID y comprobar si envía reportes. Nada sale del navegador.» / «Chrome y Edge protegen las colecciones de teclado y ratón: lo normal es que un teclado no envíe reportes de teclas a la página, o que no aparezca en el selector.» / «Un mismo dispositivo físico puede aparecer varias veces, una por cada interfaz HID.» / «Puedes retirar el permiso en la configuración del sitio del navegador.»
3. Primary button `control-button control-button--primary`, `aria-describedby={explId}`, `Usb` icon. Label `Solicitar dispositivo WebHID`, or `Esperando selección…` + `disabled` while `requesting`. `onClick`: `request()` then `e.currentTarget.blur()` (NOTHING async before `request()`; comment about user activation). The single permitted purple primary (DESIGN §9).
4. `<p role="status" className="device-panel__notice">{notice ? formatHidNotice(notice) : ''}</p>` — the ONLY live region; counters never live.
5. List `<ul className="device-list" aria-label="Interfaces HID autorizadas">`; empty: «Ninguna interfaz autorizada todavía.» Each `<li className="device-list__item" data-status={status}>`: name (`deviceDisplayName`, body font); mono `<dl className="device-list__meta">`: `FABRICANTE` → `No informado por WebHID`; `VENDOR ID` → `0x046D`; `PRODUCT ID` → `0xC52B`; `COLECCIONES` → `0x0001:0x0006 Teclado, 0xFF00:0x0001 Definida por el fabricante` (or `Ninguna declarada`). When `hasKeyboardCollection`: «Incluye una colección de teclado: el navegador normalmente la protege y no entrega sus reportes a la página.» When `!declaresInputReports`: «No declara reportes de entrada.» `<DeviceStatus status error />`. When opened, a report inspector: count 0 → «Sin reportes recibidos.»; otherwise mono `<dl>`: `REPORTES` (count, tabular-nums), `ÚLTIMO ID` (`0x01`), `BYTES` (length), `DATOS` (hex preview) + «Datos crudos: no se interpretan como teclas.» Secondary `control-button` `Abrir`/`Cerrar`, `aria-label` `Abrir ${name}`/`Cerrar ${name}`, `disabled` when `pending`, blur after click.
6. Footer always when supported: «Selección de dispositivo de entrada: no disponible. La fuente de teclas sigue siendo Browser Input.»
`DeviceStatus` (`src/components/device/DeviceStatus.tsx`, props `{ status: HidDeviceStatus; error: HidErrorKind | null }`): `<span className="device-status" data-status>` with `aria-hidden` icon + text (text carries meaning). closed → `Circle` «Autorizado · cerrado»; opening/closing → `LoaderCircle` (static, no spin) «Abriendo…»/«Cerrando…»; open → `CircleDot` «Abierto · sin reportes»; receiving → `Activity` «Abierto · recibe reportes (no se usan como teclas)»; error → `CircleAlert` «Autorizado · no se pudo abrir» (or «no se pudo cerrar»). `receiving` gets NO purple: `--color-text` + `font-weight: 600`; others `--color-secondary`. Icons (named imports): `Usb`, `Circle`, `CircleDot`, `Activity`, `CircleAlert`, `LoaderCircle` — confirm exports via typecheck (if a name doesn't exist pick the nearest Lucide v1 equivalent and report).
Notice copy (`formatHidNotice`): granted «Permiso concedido. Cada interfaz HID aparece por separado; ábrela para comprobar si envía reportes.» | already-granted «Ese dispositivo ya estaba autorizado.» | cancelled «No se seleccionó ningún dispositivo.» | blocked «El navegador bloqueó el acceso a WebHID (política de permisos de la página o la solicitud no vino de un clic directo).» | opened «{name}: abierto. Esperando reportes.» | closed «{name}: cerrado.» | open-failed «{name}: no se pudo abrir. Puede que otra aplicación o pestaña lo esté usando o que el sistema lo impida.» | busy «{name}: el dispositivo está en otra operación; inténtalo de nuevo.» | disconnected «{name} se desconectó y se quitó de la lista.» | unknown «Error inesperado de WebHID.»
Accessibility: all buttons blur after click; no focus movement after async results; hit areas ≥ 32px. Responsive: rows flex-wrap; meta `dl` 2-col grid (`max-content 1fr`) like `.monitor__detail`; hex preview `overflow-wrap: anywhere`; below 640px the request button is full width.

## 2.6 CSS (AEGIS) — tokens only; extend existing files, no `device.css`
`controls.css`: `.control-button--primary { background: var(--color-accent); border-color: var(--color-accent); color: var(--color-accent-contrast); font-weight: 600 }`, `--primary svg { color: currentColor }`, `--primary:hover { background: var(--color-accent-hover); border-color: var(--color-accent-hover) }`, `.control-button:disabled { cursor: not-allowed; color: var(--color-secondary) }` + a disabled-primary rule falling back to the surface background (no opacity on text). `dashboard.css`: `.device-panel__notice` (min-height one line, `--color-secondary`), `.device-list`, `.device-list__item` (`border-top: var(--border-subtle)`, padding `--space-3`), `.device-list__meta` (mono 0.8125rem grid), `.device-status` (inline-flex gap `--space-2`), `[data-status='receiving'] .device-status { color: var(--color-text); font-weight: 600 }`, 639px media rule. Never `--color-muted` for text.

## 2.7 Interaction with existing parts
Header unchanged (keyboard capture only). `InputMonitor` SOURCE stays `Browser Input`. `ResetButton` does NOT touch HID (counters reset on each Abrir). `HelpPanel` item 2 → «Fuente: Browser Input. El navegador no permite saber qué teclado físico generó cada pulsación. WebHID (opcional, Chrome/Edge) solo muestra información de los dispositivos que autorices y no se usa para detectar teclas.» README (Spanish): status → Fase 4, short "WebHID" section (support, permission on click only, protected keyboard collections, inspector shows raw data, no input selection), list `hid.service`/`useHID`. CLAUDE.md: Fase 4 sentence (file map, `filters: []`, guarded events, reports throttled 200 ms, never `source: 'hid'`, reset doesn't touch HID, stub location for browser checks).

## 3. Unit test plan (Vitest, node; fakes = `class FakeHid extends EventTarget` plus plain objects WITHOUT event methods)
hid.service: support matrix (nav without `hid` + secure → unsupported; without `hid` + `secure === false` → insecure; `hid` missing `requestDevice` → unsupported; full fake → supported; getter returning undefined → not supported); requestDevices (called with exactly `{ filters: [] }`, no `exclusionFilters` key; resolves devices; `[]` passes through; `SecurityError` rejection classifies `blocked`; a synchronous throw becomes a rejection); getAuthorizedDevices rejection propagates/classified; openDevice (already opened → open not called; success; `InvalidStateError` with `opened` true → resolves; with `opened` false → rejects; `NetworkError` → rejects and classifies `open-failed`); closeDevice (not opened → no call; opened → called; `InvalidStateError` swallowed; other errors rethrown); subscribeToHidConnections (dispatched connect/disconnect call handlers; after unsubscribe no calls; REGRESSION: plain-object hid without `addEventListener` doesn't throw and unsubscribe doesn't throw); subscribeToInputReports (same three, incl. plain-object device); describeDevice (ids preserved; empty `productName` kept `''`; missing `collections`/`inputReports` → empty arrays; keyboard detection true for 0x01:0x06, 0x01:0x07 and page 0x07, false for 0x0C:0x01 and 0xFF00; `declaresInputReports`); classifyHidError (all names, non-object, `null` → unknown).
hid-format: `formatHexId(0x46d)` → `0x046D`; byte preview exact/truncated with `…`/empty; `describeUsage` table + unknown → ''; `deviceDisplayName` fallback; every `HidNoticeKind` gives non-empty text and those with a name contain it; every `summarizeHid` branch.
hid-session: enumerated merges without duplicates, preserves state of existing; request flow (`requestStarted` → requesting true; `requestFinished([])` → cancelled + requesting false; only known ids → already-granted; new ids → granted); `failed` without id → notice + requesting false; `pending` → opening/closing; `opened` → open with reports null + error cleared; `reports` on non-opened entry → same state reference; on opened entry → receiving; `closed` → closed; `failed{id}` → error status; `disconnected` removes entry + notice, unknown id no-op; `detached` closes everything; unknown ids for opened/closed/reports → no-op; `accumulateReport` increments count and captures id/length/bytes/timestamp; INVARIANT: no reducer path yields `receiving` without `opened` and count > 0.

## 4. File split
FORGE (nothing UI-facing; gates typecheck, lint, test:run): `src/types/device.types.ts`; `src/services/hid.service.ts` + `.test.ts`; `src/utils/hid-format.ts` + `.test.ts`; `src/utils/hid-session.ts` + `.test.ts`; `src/hooks/useHID.ts`.
AEGIS (after FORGE): `DeviceStatus.tsx`; `DevicePanel.tsx`; `InputSource.tsx` (add `webHid` prop); `controls.css` + `dashboard.css` additions; `src/app/App.tsx` (`const hid = useHID()`, `<InputSource … webHid={summarizeHid(hid.support, hid.devices)} />`, `<DevicePanel {...hid} />` after `app__setup`); `HelpPanel.tsx` copy; `README.md`, `CLAUDE.md`; visual self-check with the stub. No new dependencies.

## 5. Browser verification (SENTINEL/AEGIS), no hardware
Run against a COPY of the project (own `npm ci`, free port, not 5173); separate headless Chrome profile; never touch the user's Chrome or dev server.
Stub (`Page.addScriptToEvaluateOnNewDocument`, before app scripts) — save as a file in the scratchpad (`hid-stub.js`) and inject its content:
```js
(() => {
  const S = (window.__hidStub = { requestCalls: 0, getDevicesCalls: 0, openCalls: 0, closeCalls: 0,
    lastRequestOptions: null, nextRequest: 'grant', granted: [], pool: [] });
  class FakeDevice extends EventTarget {
    constructor(o) { super(); this.opened = false; this.failOpen = null;
      Object.assign(this, { vendorId: 0, productId: 0, productName: '', collections: [] }, o); }
    async open() { S.openCalls++; if (this.opened) throw new DOMException('open', 'InvalidStateError');
      if (this.failOpen) throw new DOMException('Failed to open the device.', this.failOpen); this.opened = true; }
    async close() { S.closeCalls++; this.opened = false; }
  }
  const hid = new EventTarget();
  hid.getDevices = async () => { S.getDevicesCalls++; return [...S.granted]; };
  hid.requestDevice = async (opts) => { S.requestCalls++; S.lastRequestOptions = opts;
    if (!navigator.userActivation.isActive) throw new DOMException('Must be handling a user gesture to show a permission request.', 'SecurityError');
    if (S.nextRequest === 'cancel') return [];
    if (S.nextRequest === 'security') throw new DOMException('blocked', 'SecurityError');
    const d = S.pool.splice(0); S.granted.push(...d); return d; };
  const ev = (type, props) => { const e = new Event(type);
    for (const [k, v] of Object.entries(props)) Object.defineProperty(e, k, { value: v }); return e; };
  S.make = (o) => new FakeDevice(o);
  S.connect = (d) => { if (!S.granted.includes(d)) S.granted.push(d); hid.dispatchEvent(ev('connect', { device: d })); };
  S.disconnect = (d) => { S.granted = S.granted.filter((x) => x !== d); d.opened = false; hid.dispatchEvent(ev('disconnect', { device: d })); };
  S.report = (d, reportId, bytes) => { if (d.opened) d.dispatchEvent(ev('inputreport',
    { device: d, reportId, data: new DataView(new Uint8Array(bytes).buffer) })); };
  Object.defineProperty(Navigator.prototype, 'hid', { configurable: true, get: () => hid });
  S.granted.push(
    S.make({ vendorId: 0x046d, productId: 0xc33c, productName: 'Stub Keyboard', collections: [{ usagePage: 1, usage: 6, inputReports: [{ reportId: 0 }] }] }),
    S.make({ vendorId: 0x046d, productId: 0xc33c, productName: 'Stub Keyboard', collections: [{ usagePage: 0xff00, usage: 1, inputReports: [{ reportId: 0x11 }] }] }));
  S.pool.push(S.make({ vendorId: 0x1234, productId: 0x0001, productName: '', collections: [{ usagePage: 0x0c, usage: 1, inputReports: [{ reportId: 1 }] }] }));
})();
```
Driving: real clicks via `Input.dispatchMouseEvent` (pressed/released) at the button's coordinates (real transient activation); negative gesture test via `Runtime.evaluate` with `userGesture: false` running `btn.click()`; events via `Runtime.evaluate` calling `__hidStub.connect/disconnect/report`; inject failures with `__hidStub.nextRequest = 'cancel'|'security'|'grant'` or `granted[i].failOpen = 'NetworkError'`.
Checklist: 1) Unsupported path (variant stub `delete Navigator.prototype.hid`, and a getter returning `undefined`): InputSource `No disponible en este navegador`, neutral text, no button, keyboard test/stats/monitor still work, no console errors. 2) Insecure context: optional via `vite --host` + LAN IP over http → `Requiere HTTPS o localhost`; otherwise unit-tested (state this). 3) On load: `requestCalls === 0`, `getDevicesCalls >= 1`; two pre-granted interfaces listed, both `Autorizado · cerrado`; keyboard-collection note only on the 0x01:0x06 row; `FABRICANTE No informado por WebHID`, `VENDOR ID 0x046D`; `openCalls === 0`. 4) Explanation list in the DOM above the button, `aria-describedby`; nothing opens until the click. 5) Cancelled chooser (`nextRequest = 'cancel'`, real click): «No se seleccionó ningún dispositivo.», list unchanged, `lastRequestOptions` deep-equals `{ filters: [] }`. 6) No gesture: synthetic `.click()` → stub `SecurityError` → blocked message; also `nextRequest = 'security'` with a real click → same message. 7) Grant: real click → third row «Sin nombre de producto» + «Permiso concedido…»; second grant with empty pool → cancelled; re-grant of existing object → already-granted. 8) Open/close: Abrir → `Abierto · sin reportes`, «Sin reportes recibidos.», stub `opened` true; Cerrar → `Autorizado · cerrado`, `closeCalls` +1; button disabled while pending; `failOpen = 'NetworkError'` → row error + open-failed notice. 9) Reports: `report(dev, 0x11, [1,0,4,0,0,0,0,0])` ×5 while open → after ≤300 ms `REPORTES 5`, `ÚLTIMO ID 0x11`, `BYTES 8`, `DATOS 01 00 04 00 00 00 00 00`, status `Abierto · recibe reportes (no se usan como teclas)`; matrix/stats/monitor unchanged (no key lit, `SOURCE Browser Input`); reports while closed → no change; reopen → counters reset; a 1000-report burst → count exact, no jank. 10) `connect(make(...))` → row added; `disconnect(openDevice)` → row removed, notice «… se desconectó…», no `close` call on the gone device. 11) Unload: with a device open, `dispatchEvent(new PageTransitionEvent('pagehide'))` → `closeCalls` +1 per open device, rows closed; reload → `requestCalls` still 0. 12) Reset leaves HID rows/counters untouched. 13) A11y: after any button click `document.activeElement === document.body`; only `.device-panel__notice` and the existing layout note are `role=status`; counters not inside a live region; tab order reaches Disclosure, request button, Abrir/Cerrar; focus-visible outlines. 14) Visual: purple only on the request button (and pressed keys); no new colours (grep CSS for `#`/`rgb` outside tokens.css); at 375px rows wrap and the button is full width; reduced motion → no loader animation. 15) Real API, no stub (Chrome on localhost): page loads, summary `Disponible · …`, no console errors, `getDevices` resolves; do NOT click request (native chooser can't be driven via CDP).
Cannot be verified without hardware (tell the user): the native chooser's contents; whether `open()` on a real keyboard succeeds; that standard keyboard reports are indeed not delivered; real `NetworkError`/in-use and two-tab conflicts; permission persistence across restarts; the browser's in-use indicator; real connect/disconnect timing and `opened` after unplug; enterprise WebHID policy behaviour. The user should do a manual pass in Chrome/Edge with a real keyboard plus a device with a vendor/consumer collection (mouse receiver, headset).

## Risks (accepted)
(1) Purple primary button: white on #A855F7 ≈ 3.96:1 fails AA for normal text — follows DESIGN §9 (white text) + weight 600; known accepted token-level gap (same as pressed-key labels). (2) Real Chrome behaviour NV (chooser listing of keyboards, `open()` on protected-only keyboards, `opened` after disconnect) — the design never depends on them. (3) Two tabs opening the same device → `NetworkError` → shown as open-failed. (4) Anything async before `request()` in the click handler breaks user activation → every real request fails with SecurityError. (5) Hex preview is local only. (6) No hardware → stub-based verification only.

## COMMANDER rulings
All 13 spec gaps ACCEPTED as ORACLE recommended: 1 FABRICANTE "No informado por WebHID" + hex vendor ID, no vendor table; 2 detected = API available + returned by enumeration, every listed entry authorized; 3 compatible = at least one report received while open; 4 one row per interface + note; 5 static "selección no disponible" line, no selector; 6 raw inspector + README finding, no parser/classifier, never `source: 'hid'`; 7 close on unmount and `pagehide`, NOT on Disclosure collapse; 8 Reset doesn't touch HID; 9 primary button follows DESIGN §9 (white text, weight 600), accepted contrast risk recorded and reported to the user; 10 disconnect removes the row + live notice; 11 no `forget()`; 12 InputSource summary + collapsed Disclosure under `app__setup`; 13 no hook unit tests, no new dependency (browser verification covers the hook). Extra rules: AEGIS has Bash+Read and MUST self-check visually in real headless Chrome using the stub and the CDP scripts in `C:\Users\TIC06\AppData\Local\Temp\claude\s\779833176283\scratchpad\` (`cdp-check.mjs`, `verify.mjs`, `aegis.mjs`, `sentinel-lib.mjs`); work on a COPY of the project (`...\scratchpad\<name>-copy`, own `npm ci`) — NEVER `npm ci` or kill processes in the project root/user's dev server; use free ports; never kill chrome.exe processes you didn't start.
