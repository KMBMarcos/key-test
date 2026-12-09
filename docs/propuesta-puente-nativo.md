# Propuesta técnica: puente nativo para captura por dispositivo

> **Producto:** KEY//TEST · **Fase:** 6 (PLAN.md §5.3, §10, §13, §14, §17) · **Fecha:** 9 de diciembre de 2026
> **Estado:** propuesta de diseño (autor: ORACLE, CORVUS). **Todavía no se ha ejecutado ningún prototipo en una máquina real.** Lo que este documento llama "validado" es solo lo que está respaldado por documentación primaria. Todo lo demás es una hipótesis que hay que comprobar con un spike (§8).
> **Fuentes:** informes SIGNAL-A (Windows), SIGNAL-B (Linux/macOS), SIGNAL-C (protocolo/distribución) en `.claude/missions/2026-12-09-fase-6-signal-*.md`, y el código actual (`src/types/keyboard.types.ts`, `src/utils/keyboard-session.ts`, `src/services/keyboard.service.ts`, `src/hooks/useKeyboard.ts`, `src/hooks/useHID.ts`, `src/components/device/InputSource.tsx`).

---

## 1. Resumen ejecutivo

**Problema.** El navegador no puede indicar qué teclado físico originó un `KeyboardEvent` (PLAN.md §5.1). WebHID no lo resuelve porque Chrome bloquea las colecciones de teclado (§5.2), y por eso hoy WebHID funciona solo como inspector. Para probar teclados de uno en uno hace falta un programa nativo local (el "puente") que lea la entrada por dispositivo con APIs del sistema operativo y se la pase a la web.

**Viabilidad (con documentación, sin prototipo):**

- **Windows:** viable, con alta confianza documental. Raw Input entrega cada pulsación con el identificador del dispositivo de origen, en modo usuario y sin permisos de administrador.
- **Linux:** viable. evdev expone un nodo por dispositivo, pero hace falta un permiso de lectura de `/dev/input` que equivale al de un keylogger.
- **macOS:** probablemente viable con IOHIDManager y el permiso _Input Monitoring_. Es el sistema con más incertidumbre: hubo páginas de Apple que no se pudieron consultar y hay fallos de TCC reportados por la comunidad.
- **Transporte:** `ws://127.0.0.1:<puerto>` funciona como hipótesis en Chromium y Firefox. Pasa por el aviso de Local Network Access (LNA). **Safari queda fuera de v1** porque WebKit bloquea `ws://localhost` desde páginas HTTPS.

**Recomendación: avance por etapas (GO condicionado).** Primero un spike de 1 día en Windows, en la máquina del propietario, que tiene un teclado externo. Solo si supera los criterios de salida (§8, H1) se pasa a los spikes de Linux y macOS, al prototipo de protocolo y a la integración web. **NO-GO** si el spike muestra alguno de estos casos:

- Raw Input no separa los dos teclados.
- El antivirus bloquea sistemáticamente un binario firmado.
- El aviso LNA impide WebSocket a loopback sin solución razonable.

**Qué no cambia:** el modo estándar (`Browser Input`) sigue siendo la base y funciona sin puente. El puente es opcional, se activa a petición del usuario, es visible y es estrictamente local.

**Advertencia de producto:** un programa que lee cada tecla por dispositivo, incluso con la ventana en segundo plano, tiene **forma de keylogger**. Por eso debe cumplir lo siguiente:

- Activarse solo por decisión explícita del usuario (opt-in).
- Mostrar en todo momento que está capturando.
- No guardar nada en disco.
- Hablar solo con loopback y con el origen de KEY//TEST.
- Ser de código abierto y auditable.

---

## 2. Estado de la evidencia

Etiquetas usadas:

- **DOC:** documentación primaria citada por SIGNAL.
- **INF:** inferencia razonada o fuente comunitaria.
- **NV:** no verificado.

Ninguna afirmación INF o NV debe tratarse como hecho.

| #   | Afirmación                                                                                                                      | Fuente                                                          | Conf.                         | Cómo validar                                         |
| --- | ------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- | ----------------------------- | ---------------------------------------------------- |
| E1  | Raw Input (`UsagePage 0x01/Usage 0x06` + `RIDEV_INPUTSINK`) recibe teclado sin primer plano; `header.hDevice` identifica el dispositivo | learn.microsoft.com (rawinputdevice, wm-input, about-raw-input) | DOC                           | Spike W1–W2                                          |
| E2  | `RIDEV_DEVNOTIFY` notifica conexión/desconexión                                                                                 | learn.microsoft.com                                             | DOC                           | Spike W6                                             |
| E3  | `RIDI_DEVICENAME` da una ruta `\\?\HID#VID_..&PID_..&MI_..#...`; `RIDI_DEVICEINFO` da VID/PID                                   | learn.microsoft.com                                             | DOC                           | Spike W2                                             |
| E4  | La vida útil de `hDevice` no está documentada                                                                                   | SIGNAL-A                                                        | NV                            | Tratarlo como válido solo durante la sesión          |
| E5  | La misma ruta cambia si el teclado se conecta en otro puerto                                                                    | SIGNAL-A                                                        | INF                           | Spike W7                                             |
| E6  | Un dispositivo compuesto aparece como varios dispositivos raw (`MI_xx`)                                                         | learn.microsoft.com                                             | DOC                           | Spike W2                                             |
| E7  | Hay muchos "teclados" especiales (ruedas, botones de portátil)                                                                  | Raymond Chen (blog MS)                                          | DOC                           | Spike W2: listar solo los que emiten eventos         |
| E8  | Una ventana _message-only_ sirve como `hwndTarget` con INPUTSINK                                                                | práctica comunitaria                                            | INF                           | Spike W1                                             |
| E9  | Raw Input llega aunque la ventana en primer plano esté elevada (UIPI)                                                           | SIGNAL-A                                                        | NV (confianza baja–media)     | Spike W4                                             |
| E10 | El `hDevice` de una entrada inyectada (SendInput, RDP, KVM) es distinguible o nulo                                              | —                                                               | NV                            | Spike W5                                             |
| E11 | El _fake Shift_ (`E0 2A/AA`) debe descartarse                                                                                   | SIGNAL-A                                                        | INF/NV                        | Spike W3                                             |
| E12 | Raw Input no tiene indicador de repetición; se deriva de un _make_ duplicado                                                    | SIGNAL-A                                                        | INF                           | Spike W3                                             |
| E13 | El antivirus/EDR marcará un binario sin firmar que use INPUTSINK                                                                | SIGNAL-A                                                        | INF                           | Spike W8                                             |
| E14 | SmartScreen/Smart App Control: un binario sin firmar empieza con reputación cero y un certificado EV ya no salta esa barrera    | learn.microsoft.com smartscreen-reputation                      | DOC                           | —                                                    |
| E15 | hidapi no puede abrir teclados en Windows (los abre el sistema en exclusiva)                                                    | SIGNAL-A                                                        | DOC                           | —                                                    |
| E16 | evdev es la interfaz preferida para que el espacio de usuario consuma la entrada; un nodo por dispositivo                       | kernel.org input.html                                           | DOC                           | Spike L1                                             |
| E17 | libinput fusiona las teclas del _seat_                                                                                          | wayland seats.html                                              | DOC                           | —                                                    |
| E18 | `/dev/input/event*` es `root:input 0660`                                                                                        | SIGNAL-B                                                        | INF                           | Spike L2 (`ls -l`)                                   |
| E19 | Flatpak `--device=input` requiere Flatpak ≥ 1.15.6                                                                              | comunidad / docs                                                | DOC/INF                       | — (se descarta Flatpak)                              |
| E20 | IOHIDManager permite atribuir cada valor al dispositivo de origen                                                               | SIGNAL-B (las URLs de Apple daban 404)                          | INF                           | Spike M1                                             |
| E21 | Abrir un teclado con IOHIDManager requiere Input Monitoring (`kTCCServiceListenEvent`)                                          | código fuente de IOKitUser                                      | DOC                           | Spike M2                                             |
| E22 | Un CLI sin firmar atribuye el permiso TCC a Terminal; un `.app` firmado conserva su propio permiso                              | comunidad                                                       | INF                           | Spike M3                                             |
| E23 | Secure Input afecta a IOHIDManager                                                                                              | —                                                               | NV                            | Spike M4                                             |
| E24 | macOS no emite repetición a nivel HID                                                                                           | —                                                               | INF                           | Spike M1                                             |
| E25 | Chrome muestra un aviso LNA cuando un origen público accede a loopback (fetch desde Chrome 142)                                 | developer.chrome.com                                            | DOC                           | Spike P1                                             |
| E26 | LNA también cubre WebSocket (Intent to Ship de feb. 2026; "Chrome 147" sin confirmar)                                           | blink-dev                                                       | DOC parcial / NV              | Spike P1                                             |
| E27 | `ws://127.0.0.1` se considera _potentially trustworthy_ en Chromium (no hay bloqueo por mixed content)                          | SIGNAL-C                                                        | INF                           | Spike P1                                             |
| E28 | Versión estable de Firefox que pide permiso para loopback                                                                       | Mozilla (147/149/151, inconsistente)                            | NV                            | Spike P2                                             |
| E29 | Safari bloquea `ws://localhost` desde HTTPS                                                                                     | webkit bugs 171934, 279249                                      | DOC                           | — (Safari fuera de v1)                               |
| E30 | `Origin` se envía en el handshake WS; WebSocket no tiene CORS; un proceso local puede falsificar `Origin`                       | specs/MDN                                                       | DOC                           | —                                                    |
| E31 | Caso Zoom 2019: servidor localhost siempre activo que sobrevivía a la desinstalación                                            | público                                                         | DOC                           | —                                                    |
| E32 | Artifact Signing (antes Trusted Signing) GA ene. 2026; personas físicas solo en EE. UU./Canadá                                  | learn.microsoft.com                                             | DOC                           | Confirmar elegibilidad del titular                   |
| E33 | Precios: Artifact Signing ~9,99 USD/mes; Apple Developer 99 USD/año                                                             | citas habituales                                                | **NV, precio sin verificar**  | Consultar las páginas oficiales antes de comprar     |

**Conclusión:** la base de Windows y la de Linux están documentadas. La identidad estable de los dispositivos, la entrada inyectada, el antivirus, el comportamiento de macOS con TCC y Secure Input, y LNA sobre WebSocket siguen siendo **hipótesis**.

---

## 3. Diseño por sistema operativo

### 3.1 Windows: Raw Input (primera plataforma)

| Aspecto         | Diseño                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| API             | `RegisterRawInputDevices` con página 0x01, uso 0x06, flags `RIDEV_INPUTSINK \| RIDEV_DEVNOTIFY`. **Sin** `RIDEV_NOLEGACY` ni `RIDEV_NOHOTKEYS`, para no alterar la entrada del sistema. Ventana _message-only_, con una ventana oculta de nivel superior como alternativa. Llamar a `DefWindowProc` en `RIM_INPUT`.                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Descartadas     | `WH_KEYBOARD_LL`: no identifica el dispositivo, puede bloquear la entrada y el sistema lo retira en silencio si hay timeout. hidapi: acceso exclusivo del SO (E15). Driver de filtro: requiere firma de kernel, fuera de alcance.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Identidad       | Por evento: `hDevice`. Una caché `hDevice → ruta RIDI_DEVICENAME` que se refresca con DEVNOTIFY. Hacia la web solo sale un **`deviceId` opaco por sesión** (`d1`, `d2`…), más VID/PID y el nombre del producto para mostrarlo. La ruta nunca sale del helper.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Permisos        | Modo usuario, sin administrador.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Mapeo de código | Scan code = `MakeCode & 0x7F`, más los prefijos E0/E1. Una tabla estática basada en la tabla scan code→HID de Microsoft traduce a `KeyboardEvent.code`. Casos especiales: Pause (`E1 1D 45`) frente a NumLock (`0x45`); PrintScreen (`E0 37` y `0x54` con Alt); Break (`E0 46`); RightShift `0x36` sin E0; LANG1/2, que solo emiten la liberación; `0x2B` compartido Backslash/IntlHash (se resuelve en la web según el layout); `0x56` = IntlBackslash. Se descartan los _overrun_, `VKey ≥ 255` y el _fake Shift_. Si `MakeCode == 0`, se intenta `MapVirtualKey` y, si falla, `code: null` + `raw`.                                                                                                                                              |
| Repetición      | `repeat = true` si llega un _make_ de una tecla que ya está pulsada en ese dispositivo (INF).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| No atribuible   | Teclados idénticos sin número de serie que cambian de puerto, dongles que agrupan varios teclados, KVM y hubs, teclas Fn o de firmware que no generan scan code. La entrada inyectada o remota es desconocida (E10).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Riesgos         | Heurísticas de keylogger en el antivirus/EDR (E13), SmartScreen (E14), UIPI (E9). Aunque la pantalla de bloqueo y el escritorio seguro no entreguen entrada (INF), eso no debe interpretarse como fallo del teclado.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |

### 3.2 Linux: evdev

| Aspecto       | Diseño                                                                                                                                                                                                                                                                                                                                                                       |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| API           | Enumerar con udev (`ID_INPUT_KEYBOARD=1`) y detectar conexiones en caliente con udev monitor. Leer `EV_KEY` de `/dev/input/eventN` en **solo lectura**, sin `EVIOCGRAB`. No usar libinput, porque fusiona el seat (E17). Funciona igual en X11, Wayland y TTY (INF).                                                                                                           |
| Identidad     | `EVIOCGNAME/PHYS/UNIQ/ID` (INF). Agrupar los nodos de un mismo teclado por VID/PID + `uniq`/`phys`. Hacia la web se envía el mismo `deviceId` opaco de sesión.                                                                                                                                                                                                                  |
| Permisos      | Lectura de `/dev/input/event*`: grupo `input`, regla udev específica o root (E18). Todos dan **acceso de keylogger a todo el sistema**, y hay que decirlo explícitamente en el instalador. No se usa Flatpak (E19). Snap no está verificado. Se recomienda binario estático y una regla udev opcional e independiente.                                                          |
| Mapeo         | Tabla estática `KEY_*` (`linux/input-event-codes.h`) → `code`, con `dom_code_data.inc` de Chromium como referencia (INF). Los códigos desconocidos se envían como `code: null` + `raw`.                                                                                                                                                                                       |
| Repetición    | `value == 2` indica autorepetición: se marca `repeat: true` o se descarta.                                                                                                                                                                                                                                                                                                   |
| No atribuible | Lo mismo que en Windows, más los dispositivos virtuales (keyd, kmonad), que aparecen como un teclado distinto.                                                                                                                                                                                                                                                               |
| Riesgos       | Fricción de permisos. Diferencias entre distribuciones en logind/uaccess (NV).                                                                                                                                                                                                                                                                                               |

### 3.3 macOS: IOHIDManager

| Aspecto       | Diseño                                                                                                                                                                                                                                                                                                                                                                                                   |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| API           | `IOHIDManager` con _matching_ de página 1 y uso 6, callbacks de valor de entrada y de conexión/eliminación, modo no exclusivo. Se filtra la página de uso 0x07 y se ignoran los usos 0x00–0x03. Se descartan CGEventTap y GCKeyboard porque no identifican el dispositivo.                                                                                                                                  |
| Identidad     | `IOHIDValueGetElement` → `IOHIDElementGetDevice`, con propiedades vendor/product/serial/location/transport (INF; E20). Hacia la web se envía el `deviceId` opaco.                                                                                                                                                                                                                                         |
| Permisos      | Input Monitoring (E21). Se solicita solo cuando el usuario pulsa "Iniciar captura" en el helper. El rechazo (`kIOReturnNotPermitted`) debe gestionarse con instrucciones para Ajustes del Sistema. Para que el permiso se conserve hace falta un `.app` firmado y notarizado con un bundle ID estable (E22).                                                                                                |
| Mapeo         | Uso HID 0x07 → `code`. Es casi mecánico con las tablas de uso HID y la lista de la W3C; casos especiales: Backslash, IntlHash, IntlBackslash y JIS (INF).                                                                                                                                                                                                                                                 |
| Repetición    | Previsiblemente nunca hay `repeat` (E24).                                                                                                                                                                                                                                                                                                                                                                |
| No atribuible | Dongles y KVM, teclados idénticos sin número de serie, el teclado integrado (varias interfaces), Karabiner y otros HID virtuales. La semántica de _location_ en Bluetooth no está verificada.                                                                                                                                                                                                             |
| Riesgos       | TCC inestable (fallos reportados en macOS 15), Secure Input (E23), binario universal arm64+x86_64. Es la plataforma con más incertidumbre.                                                                                                                                                                                                                                                               |

---

## 4. Protocolo local

### 4.1 Transporte y emparejamiento

| Decisión                      | Detalle                                                                                                                                                                                                                                                                                                                                                                                  |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Transporte                    | `ws://127.0.0.1:<puerto aleatorio>`, con bind **solo** a loopback (nunca `0.0.0.0`). Navegadores soportados: Chromium y Firefox. Safari, fuera de v1.                                                                                                                                                                                                                                    |
| Descubrimiento                | No hay sondeo. El helper muestra un **código de conexión** con el puerto y un PIN de 6 dígitos (p. ej. `48213-731905`), y el usuario lo pega en la web. La web nunca intenta conectarse al cargar la página: la primera conexión sale del clic "Conectar helper", que es lo que dispara el aviso LNA.                                                                                      |
| Comprobaciones del handshake  | `Host` debe ser exactamente `127.0.0.1:<puerto>` (defensa contra DNS rebinding). `Origin` debe coincidir exactamente con la allowlist (`https://kmbmarcos.github.io`, y `http://localhost:5173` solo en builds de desarrollo). Se rechaza la conexión si falta `Origin`. Se admite **un único cliente**.                                                                                    |
| PIN                           | El helper lo genera en memoria al iniciar la captura. Se compara en tiempo constante y se permiten 3 intentos; después, el PIN se regenera. Caduca a los 2 minutos.                                                                                                                                                                                                                       |
| Sesión                        | La sesión vive lo que dura el socket. No hay token persistente: al recargar la página hay que volver a introducir el PIN. Más simple y sin secretos guardados.                                                                                                                                                                                                                           |
| Fin                           | Al cerrarse el socket, el helper **deja de capturar** (desregistra Raw Input, cierra evdev o IOHIDManager). Tras 5 minutos sin cliente, el helper termina (ajustable, decisión de producto).                                                                                                                                                                                              |
| Datos                         | Solo metadatos: no se envía texto ni `key` en v1, no se escribe nada en disco y no hay telemetría. Límite de tasa: más de 200 eventos/s por dispositivo implica descartar y avisar.                                                                                                                                                                                                       |

### 4.2 Esquema de mensajes (TypeScript, solo interfaces)

```ts
// Ubicación propuesta: src/types/bridge.types.ts
export const BRIDGE_PROTOCOL_VERSION = 1

// Web → helper
export type BridgeClientMessage =
  | { t: 'hello'; v: number; pin: string }
  | { t: 'capture'; active: boolean } // la web pide pausar/reanudar
  | { t: 'focus'; visible: boolean } // gate de foco (ver §4.5)
  | { t: 'bye' }

// Helper → web
export type BridgeServerMessage =
  | {
      t: 'welcome'
      v: number
      os: 'windows' | 'linux' | 'macos'
      helperVersion: string
    }
  | { t: 'error'; code: BridgeErrorCode; detail?: string }
  | { t: 'permission'; state: BridgeOsPermission }
  | { t: 'device'; op: 'added' | 'removed'; device: BridgeDeviceInfo }
  | { t: 'key'; e: BridgeKeyEvent }
  | { t: 'dropped'; deviceId: string; count: number } // rate limit / overrun

export interface BridgeDeviceInfo {
  deviceId: string // opaco, por sesión ('d1'); nunca ruta ni serie
  name: string | null
  vendorId: number | null
  productId: number | null
  transport: 'usb' | 'bluetooth' | 'other' | null
}

export interface BridgeKeyEvent {
  deviceId: string
  type: 'keydown' | 'keyup'
  code: string | null // KeyboardEvent.code W3C; null si no hay mapeo
  raw: string // p.ej. 'sc:E0 5B', 'evdev:125', 'hid:7/0xE3'
  location: 0 | 1 | 2 | 3 // derivado de code en el helper
  repeat: boolean
  timestamp: number // ms monótonos del helper (no performance.now())
  key?: never // reservado; v1 no envía key
}

export type BridgeErrorCode =
  | 'version-unsupported'
  | 'bad-pin'
  | 'pin-expired'
  | 'origin-rejected'
  | 'busy'
  | 'rate-limited'
  | 'internal'

export type BridgeOsPermission =
  | 'granted'
  | 'denied'
  | 'not-determined'
  | 'not-required'
```

- **Versionado:** `hello.v` lleva la versión mayor. Si no coincide, el helper responde `error: version-unsupported` y cierra. Se pueden añadir campos sin subir la versión; los cambios incompatibles suben `v`. La web muestra "Actualiza el helper" o "Actualiza la página" según cuál sea el lado antiguo.
- **Validación:** la web valida cada mensaje entrante (tipo, longitud y caracteres permitidos de `code`) y descarta lo que no reconozca. El helper cierra la conexión ante cualquier mensaje mal formado.

### 4.3 Ciclo de vida

1. El usuario descarga y abre el helper, que muestra una ventana o bandeja con el texto **"Sin capturar"**.
2. En el helper, "Iniciar": se pide el permiso del SO si hace falta (macOS/Linux), se abre el puerto y se muestra el código de conexión.
3. En la web, "Conectar helper" y luego pegar el código. Aparece el aviso LNA del navegador, que el usuario debe permitir.
4. `hello` → `welcome`. El indicador del helper cambia a **"Capturando para kmbmarcos.github.io"**.
5. Los eventos `key` llegan a la web.
6. Fin: el usuario pulsa "Detener" en cualquiera de los dos lados, cierra la pestaña o se cumple el timeout de inactividad. En ese momento el socket se cierra, se detiene la captura y se cierra el puerto.

### 4.4 Interfaz de consentimiento

- **Web:** un panel colapsado en el `Disclosure` existente explica qué hace el helper. Incluye: "lee las teclas por teclado físico **en todo el sistema** mientras está activo; no envía nada fuera de tu equipo; no guarda nada". También enlaza al código fuente y a las releases firmadas.
- **Helper:** muestra siempre visible el estado (sin capturar / esperando / capturando), el origen conectado, los dispositivos vistos y un botón "Detener" que funciona siempre.
- **Linux:** el instalador de la regla udev advierte explícitamente que concede lectura de todos los teclados al grupo correspondiente.

### 4.5 Modelo de amenazas

| Amenaza                                                                                                                                                  | Mitigación                                                                                                                                                                                                         | Riesgo residual                                                                                                                                                                                                                                  |
| -------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Una web maliciosa intenta conectarse al helper                                                                                                           | `Origin` exacto + PIN + puerto aleatorio + aviso LNA + un solo cliente + captura iniciada en el helper                                                                                                             | Bajo                                                                                                                                                                                                                                             |
| **Otra página bajo `kmbmarcos.github.io`** (otro repositorio del mismo usuario en GitHub Pages comparte origen)                                          | Conserva el PIN y el inicio manual                                                                                                                                                                                 | **Medio**. Mitigación real: un dominio propio para KEY//TEST (decisión de producto, §9)                                                                                                                                                          |
| DNS rebinding                                                                                                                                            | Comprobación estricta de `Host` + bind a loopback                                                                                                                                                                  | Bajo                                                                                                                                                                                                                                             |
| Malware local                                                                                                                                            | El PIN se muestra en pantalla y un proceso local puede leerlo y falsificar `Origin` (E30)                                                                                                                          | **Alto e inherente**, aunque el malware que ya está en la máquina puede instalar su propio keylogger. El helper no debe empeorar la situación: sin persistencia, sin servicio y sin arranque automático                                          |
| La sesión filtra lo que se escribe en otras aplicaciones                                                                                                 | Una secuencia de `code` permite reconstruir texto aunque no se envíe `key`. Defensas: **gate de foco** (el helper solo reenvía eventos mientras la web declara `focus: visible=true`), captura opcional limitada al dispositivo elegido y timeout de inactividad | Medio: la web emparejada podría mentir sobre el foco, pero solo nuestro origen puede emparejarse                                                                                                                                                 |
| Lección de Zoom (servidor persistente)                                                                                                                   | Sin servicio, sin autoarranque, sin puerto abierto fuera de una captura activa; la desinstalación consiste en borrar el binario                                                                                    | Bajo                                                                                                                                                                                                                                             |
| Un aviso LNA denegado rompe la experiencia                                                                                                               | Estado `denied` con instrucciones para reactivar el permiso; el modo estándar sigue funcionando                                                                                                                    | Bajo                                                                                                                                                                                                                                             |
| Safari                                                                                                                                                   | No compatible en v1 (E29); se muestra el mensaje "Navegador no compatible con el helper"                                                                                                                           | Nulo (está excluido)                                                                                                                                                                                                                             |
| Binario suplantado o modificado                                                                                                                          | Firma de código, checksums publicados, builds reproducibles a largo plazo                                                                                                                                          | Medio, porque al principio no hay reputación (E14)                                                                                                                                                                                               |
| Abuso del protocolo (flood o mensajes malformados)                                                                                                       | Límite de tasa, límite de tamaño de mensaje (p. ej. 1 KiB) y cierre de conexión ante errores                                                                                                                       | Bajo                                                                                                                                                                                                                                             |

---

## 5. Integración web

### 5.1 Principios

- El puente se integra **al lado** del motor del navegador, nunca dentro. `keyboard.service.ts`, `useKeyboard` y la sesión del navegador no cambian.
- Hay **una sesión por dispositivo**, que reutiliza el reductor puro `keyboardSessionReducer`. El reductor no depende de `source`, así que se aplica tal cual a cada dispositivo.
- La sesión `browser` y las sesiones del puente **no se mezclan nunca**. Si la página tiene el foco, una misma pulsación llega dos veces (una por `KeyboardEvent` y otra por el puente); mezclarlas duplicaría el conteo y destruiría la atribución.

### 5.2 Archivos (solo ubicación e interfaces)

| Archivo                                      | Responsabilidad                                                                                                                                                  |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/types/bridge.types.ts`                  | Protocolo (§4.2) y estado de la interfaz                                                                                                                         |
| `src/services/bridge.service.ts`             | Abrir y cerrar el WebSocket, validar los mensajes y enviar `hello`/`focus`/`bye`. Es el único lugar con listeners del socket                                     |
| `src/utils/bridge-session.ts`                | Reductor puro: estado de conexión + `Map<deviceId, KeyboardSessionState>`, delegando en `keyboardSessionReducer`. Incluye tests co-ubicados                      |
| `src/hooks/useBridge.ts`                     | Se usa una vez en `App.tsx`. Envía `focus` usando las señales que ya calcula `useCaptureStatus`                                                                  |
| `src/components/device/BridgePanel.tsx`      | Código de conexión, estado, lista de dispositivos y consentimiento, dentro de un `Disclosure`                                                                    |
| `src/components/device/InputSource.tsx`      | Añade el selector de fuente: `Browser Input` o un dispositivo del puente                                                                                         |

### 5.3 Cambios en los tipos

```ts
// keyboard.types.ts — solo se amplía la unión; 'hid' sigue reservado (Fase 4)
source: 'browser' | 'hid' | 'bridge'

// bridge.types.ts
export type BridgeStatus =
  | 'unsupported' // Safari o sin WebSocket: el panel lo explica
  | 'idle' // no se ha intentado conectar
  | 'connecting'
  | 'lna-denied' // el navegador bloqueó el acceso a la red local
  | 'unreachable' // helper no instalado, no iniciado o puerto incorrecto
  | 'pairing-failed' // bad-pin / pin-expired / origin-rejected / version
  | 'paired' // welcome recibido, aún sin eventos
  | 'os-permission-denied'
  | 'active' // al menos un evento 'key' real recibido
  | 'disconnected'

export interface BridgeDeviceEntry extends BridgeDeviceInfo {
  connected: boolean
  eventCount: number
  session: KeyboardSessionState // engine reutilizado, source: 'bridge'
}

export type InputSourceSelection =
  | { kind: 'browser' }
  | { kind: 'bridge'; deviceId: string }
```

**Adaptación de eventos:** cada `BridgeKeyEvent` con `code !== null` se convierte en `KeyboardInputEvent` con:

- `source: 'bridge'`
- `key: ''`, o la etiqueta del layout si existe (la web ya tiene el mapa de etiquetas)
- `timestamp`: el valor del helper

Los eventos con `code === null` solo aparecen en el monitor, como "no mapeado". No cuentan para las estadísticas.

### 5.4 Reglas de honestidad

- **No existe detección automática del helper.** Saber si está instalado exige intentar la conexión, y eso dispara el aviso LNA. Por eso la interfaz nunca muestra "helper detectado" antes de un clic.
- `source: 'bridge'` y el estado `active` solo aparecen **cuando llegan eventos reales**. Un dispositivo solo entra en el selector cuando ha emitido al menos un evento (así se evitan los falsos teclados de E7).
- Las etiquetas indican la procedencia: "Teclado según el helper (VID 046D / PID C31C)". El nombre lo informa el sistema operativo; la web no lo verifica.
- Si un dispositivo deja de enviar eventos, la interfaz dice "sin eventos", nunca "defectuoso".
- El texto de la interfaz advierte de los límites: los teclados idénticos sin número de serie, los dongles y los KVM pueden aparecer fusionados o separados.

### 5.5 Comportamiento

| Situación                              | Sesión `browser`                  | Sesiones del puente                                                                                                                                                             |
| -------------------------------------- | --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `blur` / `visibilitychange`            | `releaseAll` (como ahora)         | **No** se libera nada; el helper deja de reenviar por el gate de foco. Al cerrarse el socket o desconectarse el dispositivo → `releaseAll` en esa sesión                        |
| Liberación de Meta (corrección macOS)  | Igual que ahora                   | Inocuo: el puente sí entrega los keyup y un keyup huérfano marca la tecla como probada                                                                                          |
| Reset                                  | Limpia la sesión `browser`        | Propuesta: limpiar también todas las sesiones del puente sin desconectar (decisión §9)                                                                                          |
| Puente ausente                         | La aplicación funciona exactamente como hoy | —                                                                                                                                                                     |
| Monitor                                | Usa la fuente seleccionada. La marca de tiempo del puente se muestra relativa al primer evento, porque no está en la línea temporal de `performance` |                                                                          |
| Matriz y estadísticas                  | Usan la sesión seleccionada + el layout activo (`keyboard-stats.ts` sin cambios) |                                                                                                                                  |

`useHID` y WebHID siguen intactos y separados: el puente no reutiliza su estado ni el valor `'hid'`.

---

## 6. Instalador y distribución

|               | Windows                                                                                                                                                                                                                              | macOS                                                                                                       | Linux                                                                                          |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Artefacto     | Un `.exe` portable (Rust, crate `windows`; se espera menos de 1–2 MB, INF) en un `.zip`                                                                                                                                              | `.app` universal (arm64+x86_64) en `.zip` o `.dmg`                                                          | Binario estático x86_64/arm64 en `.tar.gz` + regla udev opcional                               |
| Instalación   | Ninguna: descargar y ejecutar                                                                                                                                                                                                        | Arrastrar a Aplicaciones y conceder Input Monitoring                                                        | Copiar el binario; aplicar la regla udev con `sudo` y la advertencia del §3.2                  |
| Firma         | Artifact Signing (E32). **Las personas físicas solo son elegibles en EE. UU./Canadá**; fuera de esos países hay que firmar como organización o comprar un certificado OV tradicional. **Precio sin verificar**                         | Developer ID + notarización, **99 USD/año sin verificar**                                                   | Checksums SHA-256 + firma con GPG o minisign (coste cero)                                      |
| Actualización | Manual. El helper informa de su versión en `welcome` y la web avisa si es antigua. **Sin auto-updater en v1** (superficie de ataque)                                                                                                 | Igual                                                                                                       | Igual                                                                                          |
| Desinstalación | Borrar el `.exe`. No hay servicio, claves de registro ni autoarranque                                                                                                                                                               | Borrar el `.app` + `tccutil reset ListenEvent <bundle-id>` (INF, se documenta)                              | Borrar el binario + la regla udev; reiniciar la sesión si se usó el grupo `input`              |
| Canales futuros | winget                                                                                                                                                                                                                              | Homebrew cask                                                                                               | Paquetes de distribución (fuera de v1)                                                         |

**Lección de Zoom (E31) como criterio de aceptación:** ningún proceso ni puerto puede seguir vivo después de pulsar "Detener" o cerrar el helper, y la desinstalación tiene que ser completa sin herramientas especiales.

**Licencia:** el repositorio no tiene archivo `LICENSE` ni campo `license` en `package.json`. Se propone MIT o Apache-2.0 para web y helper, para facilitar la auditoría (decisión §9).

**Costes (todos sin verificar):**

- Firma en Windows: unos 10 USD/mes (Artifact Signing) o el precio de un certificado OV si no se cumple la elegibilidad.
- Apple Developer: 99 USD/año.
- Hardware para pruebas de macOS: un Mac, si no se tiene.
- Dominio propio (opcional, ver §4.5): precio de registro anual.

---

## 7. Lo que queda fuera

- Actualización de firmware y configuración o remapeo de teclas (PLAN.md §1).
- Bloquear, interceptar o modificar la entrada: el helper solo observa, sin `EVIOCGRAB`, sin seize y sin hooks.
- Drivers de kernel o de filtro.
- Safari, navegadores móviles, Flatpak y Snap en v1.
- Native Messaging con extensión, WebTransport y certificados TLS locales (exigen un CA instalado; descartados por SIGNAL-C).
- Persistencia de eventos, identificadores persistentes de dispositivo y telemetría.
- Marcar teclas como defectuosas de forma automática.

---

## 8. Hoja de ruta

### H1: Spike de Windows (1 día, en la máquina del propietario con teclado externo)

**Montaje:**

- Un binario de prueba en Rust que registre Raw Input y escriba en consola: `hDevice | ruta | VID/PID | MakeCode | Flags | VKey | code mapeado`.
- Ejecutarlo como usuario normal, desde un directorio de trabajo propio.

| Test | Hipótesis                                     | Resultado esperado                                                                                                                                                                                                                                  | Cómo ejecutarlo                                                                              |
| ---- | --------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| W1   | E8: ventana _message-only_ con INPUTSINK      | Llegan eventos con la consola en segundo plano y el Bloc de notas en primer plano                                                                                                                                                                   | Escribir en el Bloc de notas; si no llega nada, repetir con una ventana oculta de nivel superior |
| W2   | E1, E3, E6, E7: separación por dispositivo    | Las teclas del teclado integrado y las del externo llegan con un `hDevice` y una ruta distintos. Se anotan las interfaces `MI_xx` y los dispositivos que nunca emiten                                                                               | Pulsar "A" en cada teclado; listar `GetRawInputDeviceList`                                   |
| W3   | E11, E12: fidelidad                           | Todas las teclas del ANSI 104 se mapean. Pause, PrintScreen (con y sin Alt), Ctrl+Pause, RightShift, AltGr y las teclas de navegación con NumLock activado y desactivado no producen _fake Shift_ tras el filtrado. Mantener una tecla genera _makes_ repetidos → `repeat` | Recorrer el teclado completo y comparar con KEY//TEST abierto en el navegador                |
| W4   | E9: UIPI                                      | Los eventos siguen llegando con `regedit` o un `cmd` elevado en primer plano. Si no llegan, se documenta el límite                                                                                                                                 | Abrir un `cmd` como administrador y escribir en él                                           |
| W5   | E10: entrada inyectada o remota               | Se anota el `hDevice` (¿0?) de los eventos inyectados por el teclado en pantalla (`osk.exe`) y, si es posible, por una sesión RDP                                                                                                                  | Usar `osk.exe`; RDP es opcional                                                              |
| W6   | E2: conexión en caliente                      | Al desconectar y reconectar el teclado externo aparecen `GIDC_REMOVAL`/`GIDC_ARRIVAL` y el nuevo `hDevice` se resuelve                                                                                                                             | Desconectar y reconectar el USB                                                              |
| W7   | E4, E5: estabilidad de la identidad           | Se registra si la ruta y el `hDevice` cambian al cambiar de puerto y tras reiniciar                                                                                                                                                                 | Cambiar de puerto USB; reiniciar                                                             |
| W8   | E13: antivirus                                | Defender no bloquea el binario sin firmar; se anota si SmartScreen o Smart App Control lo bloquean                                                                                                                                                  | Descargar el `.exe` desde una release de prueba (con _mark of the web_) y ejecutarlo         |
| W9   | Pantalla de bloqueo                           | Con Win+L no llega ningún evento                                                                                                                                                                                                                    | Bloquear, escribir el PIN y desbloquear                                                      |

**Criterio de salida de H1:**

- W1, W2, W3 y W6 tienen que pasar.
- W4, W5, W7 y W8 pueden quedar documentados aunque no pasen.
- NO-GO si falla W2, o si W8 muestra un bloqueo que la firma no resuelve.

**Esfuerzo:** 1–2 días, suponiendo experiencia básica con Rust o Win32. Si no se conoce el crate `windows`, añadir 1 día.

### H2: Spikes de Linux y macOS

- **Linux (1–2 días):**
  - L1: con dos teclados, lectura de `event*` separada por nodo.
  - L2: comprobar permisos con `ls -l /dev/input`; probar el grupo `input` frente a la regla udev.
  - L3: Wayland frente a X11.
  - L4: mapa `KEY_*` → `code` sobre el ANSI completo.
  - L5: un dongle Logitech o similar, para ver si fusiona dispositivos.
- **macOS (2–4 días, depende de tener un Mac):**
  - M1: callbacks por dispositivo, con dos teclados.
  - M2: aviso de Input Monitoring.
  - M3: `.app` firmado frente a CLI sin firmar (atribución de TCC).
  - M4: Secure Input (campo de contraseña de Safari activo).
  - M5: Bluetooth y teclado integrado.
- **Salida:** una matriz de compatibilidad (PLAN.md §13) con el resultado de cada prueba. macOS puede quedar en "no soportado" sin bloquear las demás plataformas.

### H3: Prototipo de protocolo (3–5 días)

- P1: desde `https://kmbmarcos.github.io` en Chrome estable, `new WebSocket('ws://127.0.0.1:<p>')` tras un clic. Se espera un aviso LNA (E25–E27); si se deniega, se anota el error observable.
- P2: lo mismo en Firefox estable (E28).
- P3: rechazo con `Origin` falso desde otra pestaña o con `Host` incorrecto.
- P4: PIN erróneo 3 veces → el PIN se regenera.
- P5: cerrar la pestaña → se detiene la captura y se cierra el puerto (comprobar con `netstat`).
- P6: gate de foco.
- **Salida:** P1, P3, P4 y P5 en verde y el modelo de amenazas revisado.

### H4: Integración web (5–8 días)

- Los archivos del §5.2.
- Tests Vitest de `bridge-session` (fusión por dispositivo, sin cruce con `browser`, `releaseAll` al desconectar) y de la validación de mensajes.
- Un stub del WebSocket inyectado en las comprobaciones de navegador, como el stub de `navigator.hid` de la Fase 4.
- Diseño de la interfaz conforme a DESIGN.md.
- **Salida:** la aplicación pasa todas las pruebas actuales sin el helper, y con el helper hay atribución correcta de dos teclados en Windows.

### H5: Distribución (2–4 días + plazos de terceros)

Firma, release en GitHub con checksums, documentación de instalación y desinstalación. Los plazos de verificación de identidad de Microsoft o Apple **no se han estimado (sin verificar)**.

**Total estimado:** de 2,5 a 5 semanas de una persona para Windows + web. Linux suma alrededor de 1 semana y macOS de 1 a 2. Suposiciones: una sola persona, sin bloqueos por firma, y macOS condicionado a disponer de hardware.

---

## 9. Preguntas abiertas para el propietario del producto

1. **¿GO al spike de Windows (H1)?** No cuesta nada salvo tiempo.
2. **Alcance de plataformas en v1:** ¿solo Windows, o Windows + Linux? ¿macOS solo si H2 sale bien?
3. **Firma:** ¿el titular sería una persona o una organización, y en qué país? Esto decide si se puede usar Artifact Signing (E32). ¿Se acepta publicar sin firma al principio, con advertencias de SmartScreen?
4. **Dominio propio** para aislar el origen del resto de `kmbmarcos.github.io` (§4.5): ¿sí o no?
5. **Gate de foco:** ¿capturar solo mientras la pestaña de KEY//TEST está visible y con foco (recomendado), o también en segundo plano para probar teclados mientras se escribe en otra aplicación?
6. **Reset:** ¿limpia todas las sesiones (browser + dispositivos) o solo la visible?
7. **Licencia:** ¿MIT o Apache-2.0 para web y helper?
8. **Lenguaje del helper:** se recomienda Rust (binario pequeño, auditable, con una base para los 3 SO). ¿Hay alguna preferencia distinta?
9. **Timeout de inactividad** del helper (se propone 5 minutos) y si se admite reconexión sin PIN tras recargar la página (se propone que no).
10. **Presupuesto** para firma y cuenta de Apple (precios sin verificar, §6).

---

## Notas de COMMANDER (añadidas tras revisar el informe de ORACLE)

Nada de esto se ejecutó en hardware real, y COMMANDER no volvió a verificar las fuentes citadas: cada "DOC" se copió de los informes SIGNAL, que no leyeron algunas páginas completas.

- **Origen compartido:** cualquier otro repositorio publicado en GitHub Pages bajo `https://kmbmarcos.github.io` comparte el origen, así que la allowlist de `Origin` no los distingue.
- **Los códigos revelan texto:** una secuencia de `code` basta para reconstruir lo escrito. "Solo metadatos" no protege la privacidad por sí solo; el gate de foco es la protección principal (pregunta 5).
- **Firma de código:** Artifact Signing solo acepta personas físicas de EE. UU. o Canadá. Si el titular firma como persona desde otro país, firmar en Windows sale más caro.
- **Sin licencia:** el repo no tiene archivo de licencia, así que abrir el código del helper exige antes esa decisión (pregunta 7).
