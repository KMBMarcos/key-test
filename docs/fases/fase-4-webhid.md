# Fase 4 --- WebHID

> **Producto:** KEY//TEST\
> **Documento fuente:** `PLAN.md` §10 — Fase 4 (versión 1.0, 9 de diciembre de 2026)\
> **Alcance:** extracto autocontenido; ante cualquier discrepancia prevalece `PLAN.md`.

## 1. Contexto

### Visión del producto (PLAN.md §1, párrafo 1)

KEY//TEST será una aplicación web para probar teclados físicos desde el
navegador. Su función principal es mostrar una representación visual del
teclado y reflejar en tiempo real las teclas que el usuario presiona y
libera.

### Objetivos (PLAN.md §1, objetivo 6)

- Incorporar WebHID como capacidad complementaria para consultar
  dispositivos HID compatibles.

### Casos de uso (PLAN.md §3, caso 7)

- El usuario abre el selector WebHID, concede permiso y consulta los
  dispositivos compatibles que el navegador permita enumerar.

### Nota final (PLAN.md §17, párrafo 1)

KEY//TEST debe construirse primero como una aplicación web de prueba de
teclado fiable. La detección estándar es la base; WebHID amplía la
información disponible cuando el hardware y el navegador lo permiten; la
selección y captura individual por teclado físico queda condicionada a
una futura integración nativa validada.

## 2. Tareas

### Fase 4 --- WebHID (PLAN.md §10)

-   Detectar disponibilidad de `navigator.hid`.
-   Implementar solicitud de dispositivos.
-   Enumerar dispositivos autorizados.
-   Mostrar fabricante, producto y estado cuando estén disponibles.
-   Implementar apertura y cierre seguro.
-   Manejar permisos denegados y desconexiones.
-   Investigar compatibilidad de los reportes de teclado.
-   No habilitar selección individual de entrada hasta validar la
    captura real.

## 3. Entregable

**Entregable:** panel WebHID honesto y funcional para dispositivos
compatibles.

## 4. Dependencias

Requiere la Fase 0. El panel de dispositivo forma parte de la pantalla principal (PLAN.md §9, elemento 3) construida en la Fase 3.

## 5. Principios aplicables

### Principios del producto (PLAN.md §2)

-   **Separación de responsabilidades:** captura, interpretación del
    layout, estado de prueba y renderizado deben ser módulos
    independientes.
-   **Transparencia técnica:** la interfaz no debe afirmar que ha
    identificado un dispositivo o una tecla defectuosa si el navegador
    no proporciona evidencia suficiente.
-   **Degradación elegante:** si una API no está disponible, el modo
    estándar debe seguir funcionando.

## 6. Especificación funcional

### Detección de dispositivos: capacidades y límites (PLAN.md §5)

Esta parte debe implementarse con expectativas realistas.

### 5.1 Modo estándar (PLAN.md §5.1)

La API `KeyboardEvent` detecta eventos que llegan al documento. No
expone un identificador fiable del teclado físico que originó cada
evento.

Consecuencia: con dos teclados conectados, el navegador normalmente no
permite atribuir cada pulsación a uno u otro mediante esta API. El
selector de dispositivos no debe simular una capacidad que no existe.

### 5.2 WebHID (PLAN.md §5.2)

WebHID será complementario, no el motor principal de captura de teclas.

Puede permitir:

-   Solicitar acceso a dispositivos HID compatibles.
-   Enumerar dispositivos autorizados mediante la API.
-   Consultar información expuesta por el dispositivo, como fabricante,
    producto y colecciones, cuando esté disponible.
-   Abrir y cerrar conexiones autorizadas.

Limitaciones:

-   Requiere navegador compatible y contexto seguro.
-   Requiere permiso explícito del usuario.
-   Algunos dispositivos o colecciones están restringidos por el
    navegador.
-   No garantiza acceso a los reportes de teclas de un teclado HID
    convencional.
-   No garantiza que todos los teclados aparezcan o puedan utilizarse.

La interfaz debe distinguir claramente entre:

-   Dispositivo detectado por WebHID.
-   Dispositivo autorizado.
-   Dispositivo abierto.
-   Dispositivo compatible con la operación que se intenta realizar.

No presentar un dispositivo como fuente activa de pulsaciones hasta
haber validado que realmente se reciben reportes utilizables.

### 4.1 Captura estándar de teclado (PLAN.md §4.1, regla 6)

-   Mostrar que la fuente de captura es `Browser Input`.

### Pantalla principal (PLAN.md §9, ítem 3)

-   Panel de dispositivo y selector de layout.

### Comportamiento (PLAN.md §9)

-   WebHID: solicitar permisos solo después de una acción explícita del
    usuario.

## 7. Arquitectura y archivos

### Stack (PLAN.md §7)

| Área | Tecnología |
|---|---|
| Dispositivos | WebHID API |

### Archivos (PLAN.md §7, estructura de carpetas)

- `src/components/device/DevicePanel.tsx`
- `src/components/device/DeviceStatus.tsx`
- `src/hooks/useHID.ts`
- `src/services/hid.service.ts`
- `src/types/device.types.ts`

### Responsabilidades (PLAN.md §7)

-   `useHID`: permisos, enumeración y ciclo de vida de conexiones
    WebHID.
-   `hid.service`: encapsulación de la API WebHID.

## 8. Modelo de datos

### Evento (PLAN.md §8)

``` ts
export interface KeyboardInputEvent {
  type: "keydown" | "keyup";
  code: string;
  key: string;
  location: number;
  repeat: boolean;
  timestamp: number;
  source: "browser" | "hid";
}
```

La fuente `hid` solo se utilizará cuando exista una implementación real
capaz de obtener eventos utilizables desde HID. No asignarla por
defecto.

## 9. Diseño visual (DESIGN.md)

- `DESIGN.md` §5 Selector de dispositivo
- `DESIGN.md` §8 Iconografía
- `DESIGN.md` §9 Botones y controles
- `DESIGN.md` §12 Accesibilidad

## 10. Criterios de aceptación

### WebHID (PLAN.md §11)

-   [ ] Detecta soporte de API.
-   [ ] Solicita permisos explícitamente.
-   [ ] Muestra dispositivos autorizados.
-   [ ] Gestiona errores y desconexiones.
-   [ ] No afirma capturar teclas si no recibe reportes utilizables.

## 11. Pruebas

### Pruebas manuales (PLAN.md §12)

-   Conectar y desconectar dispositivos.

### Compatibilidad (PLAN.md §12)

Probar principalmente Chrome y Edge de escritorio para la fase WebHID.

## 12. Riesgos y mitigaciones

### Riesgos y mitigaciones (PLAN.md §13)

| Riesgo | Mitigación |
|---|---|
| El navegador no identifica el teclado de origen | Explicar la limitación y reservar selección individual para el puente nativo |
| WebHID bloquea colecciones de teclado | Utilizarlo como complemento, no como dependencia |

## 13. Privacidad y seguridad

### Privacidad y seguridad (PLAN.md §14)

-   No solicitar permisos WebHID al cargar la página.
-   Mostrar qué permiso se solicita y por qué.
-   Cerrar conexiones HID al desmontar o abandonar el flujo
    correspondiente.

## 14. Fuera de alcance

### Fuera del alcance inicial (PLAN.md §1)

-   Actualización de firmware.
-   Configuración o remapeo de teclas.
-   Garantizar identificación individual de varios teclados desde las
    API web estándar.

## 15. Definición de terminado

### Definición de terminado (PLAN.md §15, ítems 1 a 7)

Una tarea se considera terminada cuando:

- Cumple sus criterios de aceptación.
- Está separada en la capa que le corresponde.
- No introduce dependencias innecesarias.
- Maneja errores y estados no compatibles.
- Tiene pruebas adecuadas.
- Respeta `DESIGN.md`.
- No presenta capacidades que el navegador realmente no ofrece.

## 16. Referencias técnicas

### Referencias técnicas (PLAN.md §16)

-   [MDN --- WebHID API](https://developer.mozilla.org/en-US/docs/Web/API/WebHID_API)
-   [Chrome for Developers --- WebHID](https://developer.chrome.com/docs/capabilities/hid)
