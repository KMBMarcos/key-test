# AEGIS — UI copy audit (source-read only, not rendered). Paths relative to src/.

Redundancies: WebHID explained 4x (InputSource row, Help, DevicePanel bullets, DevicePanel footer); "Browser Input" 5x; "nothing leaves the browser" 3x; press/release/tested rule 3x.
KEEP-REQUIRED (honesty; may shorten, never drop meaning): S1, L3, D2, D4, D7, D8, H4, H5.

## DELETE
- A1 app/App.tsx:28 eyebrow "Diagnóstico de teclado" (check .app__intro spacing)
- L2 controls/LayoutSelector.tsx:12-13 KEEP_SESSION sentence "Cambiar de layout conserva la sesión…" (note empty when not Auto; reserved height stays)
- D3 device/DevicePanel.tsx:18 bullet 3 (merge last sentence "Nada sale del navegador." into D2)
- D6 DevicePanel.tsx:21 bullet 6 "Puedes retirar el permiso…"
- D11 DevicePanel.tsx:100 row "Fabricante: No informado por WebHID" (dt+dd)
- D14 DevicePanel.tsx:122-125 "Incluye una colección de teclado: el navegador normalmente la protege…"
- D16 DevicePanel.tsx:146 "Datos crudos: no se interpretan como teclas."
- D19 DevicePanel.tsx:156-159 "Selección de dispositivo de entrada: no disponible…" footer
- M3 diagnostics/InputMonitor.tsx:38-39 detail row "SOURCE: Browser Input" (and unused import)
- H3 layout/HelpPanel.tsx:7-10 (merge into first line)

## SHORTEN / REPLACE
- A3 App.tsx:30-33 tagline -> "Presiona cada tecla; queda probada al soltarla."
- E1 ErrorBoundary.tsx:25 -> "Error inesperado. Recarga la página."
- H2 AppHeader.tsx:16 -> "En pausa · haz clic para capturar"
- S3 InputSource.tsx:24 + utils/hid-format.ts:84-92 summarizeHid -> only "WebHID: Disponible" / "No disponible" (drop counts). Test hid-format.test.ts `summarizeHid branches` (lines 112-127) must be updated. (Structural: COMMANDER decision = apply.)
- L3 LayoutSelector.tsx:26 -> "Auto muestra ANSI 104 de forma provisional (el navegador no informa la geometría)."
- L4 LayoutSelector.tsx:24 -> "Se detectó IntlBackslash, propia de teclados ISO. Si es tu caso, elige ISO 105."
- D1+D2 DevicePanel.tsx:16-17 (bullets 1-2, plus D3 sentence) -> one paragraph: "WebHID es opcional y no detecta teclas (la prueba usa Browser Input). Al pulsar, el navegador abre su selector y la página solo ve el dispositivo que elijas. Nada sale del navegador."
- D4 DevicePanel.tsx:19 -> "Chrome y Edge protegen teclados y ratones: lo normal es que no envíen reportes ni aparezcan en el selector."
- D5 bullet 5 KEEP ("Un mismo dispositivo físico puede aparecer varias veces, una por cada interfaz HID.")
- D7 DevicePanel.tsx:38 -> "WebHID requiere HTTPS o localhost. La prueba de teclas no se ve afectada."
- D8 DevicePanel.tsx:39 -> "WebHID no está disponible en este navegador (solo Chrome y Edge de escritorio). La prueba de teclas no se ve afectada."
- D20 device/DeviceStatus.tsx long case -> "Recibe reportes (no son teclas)" (others unchanged; check "Abierto · " prefix style)
- N1 hid-format.ts:56 -> "Permiso concedido. Abre cada interfaz para ver si envía reportes."
- N4 hid-format.ts:62 -> "El navegador bloqueó WebHID (política de permisos o falta de clic directo)."
- N7 hid-format.ts:70 -> "{n}: no se pudo abrir (puede estar en uso o bloqueado por el sistema)." (test checks substring 'abrir')
- N8 hid-format.ts:72 -> "{n}: ocupado; inténtalo de nuevo."
- M2 InputMonitor.tsx:22 -> "Sin eventos todavía."
- K2 KeyboardLegend.tsx:5-7 "Probada (se detectó la liberación)" -> "Probada"
- H4 HelpPanel.tsx:11-16 -> "Fuente: Browser Input. El navegador no permite saber qué teclado físico generó cada pulsación."
- H5 HelpPanel.tsx:17-21 -> "Una tecla sin respuesta no implica que esté dañada: el sistema o el navegador pueden interceptarla (Impr Pant, Fn, multimedia, atajos)."
- H6+H7 HelpPanel.tsx:22-29 -> "Tras Tab, Enter o Espacio activan el control enfocado. Si la ventana pierde el foco, las teclas presionadas se sueltan sin marcarse como probadas."
- H8 HelpPanel.tsx:30-33 -> "Los eventos no salen del navegador."

## KEEP unchanged
A2 h1, A4, A5, E2, H1, S1, S2, L1, D9, D10, D12, D13, D15, D17, D18, D21 (aria), N2, N3, N5, N6 (test exact: 'Zed: no se pudo cerrar. Inténtalo de nuevo.'), N9, M1, M4, M5, ST1, ST2, K1, K3, R1.
## OPTIONAL (not applied unless owner asks): M6 remove monitor__detail panel (duplicates table row 1).

Tests asserting strings: only src/utils/hid-format.test.ts (summarizeHid exact; close-failed exact; formatHidNotice substrings 'El dispositivo','abrir').
Estimate: ~350 of ~900 visible words removed. Risk: spacing gaps in .app__intro, .monitor__detail, .layout-selector__note unchecked visually.
