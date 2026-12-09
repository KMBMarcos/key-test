# Fase 1 --- Motor de captura

> **Producto:** KEY//TEST\
> **Documento fuente:** `PLAN.md` §10 — Fase 1 (versión 1.0, 9 de diciembre de 2026)\
> **Alcance:** extracto autocontenido; ante cualquier discrepancia prevalece `PLAN.md`.

## 1. Contexto

### Visión del producto (PLAN.md §1, párrafo 1)

KEY//TEST será una aplicación web para probar teclados físicos desde el
navegador. Su función principal es mostrar una representación visual del
teclado y reflejar en tiempo real las teclas que el usuario presiona y
libera.

### Objetivos (PLAN.md §1, objetivos 1, 3, 7)

- Detectar pulsaciones y liberaciones de teclas en tiempo real.
- Registrar qué teclas han sido probadas durante una sesión.
- Mantener una arquitectura que permita añadir, en una fase posterior,
  un puente nativo para identificar y capturar eventos por dispositivo
  físico.

### Casos de uso (PLAN.md §3, casos 1, 2, 3, 8)

- El usuario abre KEY//TEST y empieza a presionar teclas.
- La tecla correspondiente se ilumina mientras está presionada.
- Al liberarla, queda marcada como probada.
- El usuario reinicia la sesión y comienza una prueba nueva.

## 2. Tareas

### Fase 1 --- Motor de captura (PLAN.md §10)

-   Implementar `useKeyboard`.
-   Capturar `keydown` y `keyup`.
-   Mantener un conjunto de teclas presionadas.
-   Mantener un conjunto de teclas probadas.
-   Gestionar `blur` y cambios de visibilidad.
-   Implementar reinicio.
-   Probar teclas duplicadas y eventos repetidos.

## 3. Entregable

**Entregable:** motor de captura independiente de la UI.

## 4. Dependencias

Requiere la Fase 0 (repositorio, stack y estructura base).

## 5. Principios aplicables

### Principios del producto (PLAN.md §2)

-   **Primero funcionalidad:** la captura de eventos debe ser fiable
    antes de añadir efectos visuales.
-   **Separación de responsabilidades:** captura, interpretación del
    layout, estado de prueba y renderizado deben ser módulos
    independientes.
-   **Transparencia técnica:** la interfaz no debe afirmar que ha
    identificado un dispositivo o una tecla defectuosa si el navegador
    no proporciona evidencia suficiente.
-   **Privacidad local:** los eventos de teclado se procesan en el
    navegador y no se envían a un servidor.

## 6. Especificación funcional

### 4.1 Captura estándar de teclado (PLAN.md §4.1)

Usar `keydown` y `keyup` del navegador.

Datos por evento:

-   `code`: identificador de la posición física según el estándar del
    navegador.
-   `key`: valor interpretado de la tecla.
-   `location`: ubicación para teclas duplicadas.
-   `repeat`: indica repetición automática.
-   `timestamp`: momento de recepción.
-   `type`: `keydown` o `keyup`.

Reglas:

-   Usar `code` como clave principal para mapear la posición física.
-   Usar `key` como dato informativo, no como identificador estable de
    posición.
-   Ignorar eventos de composición cuando corresponda (`isComposing`).
-   No aplicar `preventDefault()` globalmente.
-   No asumir que el navegador recibe eventos de todos los teclados
    conectados de forma separada.
-   Mostrar que la fuente de captura es `Browser Input`.

### 4.2 Estado de teclas (PLAN.md §4.2)

Cada tecla representada puede tener estos estados:

| Estado | Significado |
|---|---|
| `idle` | Aún no se ha detectado durante la sesión |
| `pressed` | Actualmente presionada |
| `tested` | Se detectó y posteriormente se liberó |
| `unavailable` | La tecla no forma parte del layout seleccionado o no puede representarse |

No declarar automáticamente una tecla como defectuosa. La ausencia de un
evento no demuestra por sí sola un fallo físico. Si se incorpora una
función para marcar una tecla como defectuosa, será una anotación manual
del usuario y deberá distinguirse de un diagnóstico automático.

### 4.3 Estadísticas (PLAN.md §4.3)

Las teclas presionadas pueden contarse como probadas solo después de
recibir su liberación, para evitar considerar completa una prueba
mientras la tecla sigue sostenida.

### 4.5 Reinicio (PLAN.md §4.5)

El control de reinicio debe:

-   Limpiar teclas probadas.
-   Limpiar teclas actualmente presionadas.
-   Limpiar el monitor de eventos.
-   Reiniciar estadísticas.
-   Mantener la configuración de layout y preferencias visuales.

Solicitar confirmación solo si posteriormente se añade un historial que
pueda perderse.

### 5.1 Modo estándar (PLAN.md §5.1)

La API `KeyboardEvent` detecta eventos que llegan al documento. No
expone un identificador fiable del teclado físico que originó cada
evento.

Consecuencia: con dos teclados conectados, el navegador normalmente no
permite atribuir cada pulsación a uno u otro mediante esta API. El
selector de dispositivos no debe simular una capacidad que no existe.

### Comportamiento (PLAN.md §9)

-   `keydown`: marcar la tecla como presionada.
-   `keyup`: liberar la tecla y marcarla como probada.
-   `blur`: limpiar estados visuales presionados para evitar teclas
    atascadas en pantalla.
-   `visibilitychange`: recuperar un estado visual seguro cuando se
    vuelve a la pestaña.
-   `reset`: limpiar la sesión de prueba.

## 7. Arquitectura y archivos

### Stack (PLAN.md §7)

| Área | Tecnología |
|---|---|
| Captura estándar | KeyboardEvent API |

### Archivos (PLAN.md §7, estructura de carpetas)

- `src/hooks/useKeyboard.ts`
- `src/services/keyboard.service.ts`
- `src/types/keyboard.types.ts`

### Responsabilidades (PLAN.md §7)

-   `useKeyboard`: suscripción a eventos, teclas presionadas y probadas.
-   `keyboard.service`: normalización de eventos y reglas de captura.

Los componentes visuales no deben registrar listeners globales. La
captura se centraliza en hooks/servicios y se distribuye mediante props
o un contexto pequeño si resulta necesario.

## 8. Modelo de datos

### Tecla (PLAN.md §8)

``` ts
export type KeyStatus =
  | "idle"
  | "pressed"
  | "tested"
  | "unavailable";

export interface KeyboardKeyDefinition {
  id: string;
  code: string;
  label: string;
  row: number;
  width?: number;
  height?: number;
  location?: number;
  group?: string;
}

export interface KeyboardKeyState {
  code: string;
  key: string;
  location: number;
  status: KeyStatus;
  lastPressedAt?: number;
}
```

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

No aplica en esta fase.

## 10. Criterios de aceptación

### Captura (PLAN.md §11)

-   [ ] Detecta `keydown`.
-   [ ] Detecta `keyup`.
-   [ ] Usa `code` para identificar posiciones.
-   [ ] Distingue teclas izquierda/derecha cuando corresponda.
-   [ ] No duplica el conteo por `repeat`.
-   [ ] Recupera un estado visual seguro al perder foco.
-   [ ] No intercepta indiscriminadamente atajos del navegador.

### Interfaz (PLAN.md §11)

-   [ ] Reinicio funcional.

## 11. Pruebas

### Pruebas unitarias (PLAN.md §12)

-   Normalización de eventos.
-   Cambio de estados.
-   Reinicio de sesión.
-   Teclas duplicadas.

## 12. Riesgos y mitigaciones

### Riesgos y mitigaciones (PLAN.md §13)

| Riesgo | Mitigación |
|---|---|
| Tecla queda visualmente presionada | Limpiar estado al perder foco y al volver a la pestaña |
| Atajos del navegador | No bloquear eventos globalmente |

## 13. Privacidad y seguridad

### Privacidad y seguridad (PLAN.md §14)

-   No enviar eventos de teclado a servidores.
-   No registrar texto escrito en formularios ajenos a la aplicación.
-   Mantener los datos de sesión en memoria.

## 14. Fuera de alcance

### Fuera del alcance inicial (PLAN.md §1)

-   Historial remoto de pruebas.
-   Garantizar identificación individual de varios teclados desde las
    API web estándar.

## 15. Definición de terminado

### Definición de terminado (PLAN.md §15, ítems 1, 2, 3, 4, 5, 7)

Una tarea se considera terminada cuando:

- Cumple sus criterios de aceptación.
- Está separada en la capa que le corresponde.
- No introduce dependencias innecesarias.
- Maneja errores y estados no compatibles.
- Tiene pruebas adecuadas.
- No presenta capacidades que el navegador realmente no ofrece.

## 16. Referencias técnicas

### Referencias técnicas (PLAN.md §16)

-   [MDN --- KeyboardEvent](https://developer.mozilla.org/en-US/docs/Web/API/KeyboardEvent)
-   [MDN --- KeyboardEvent.code](https://developer.mozilla.org/en-US/docs/Web/API/KeyboardEvent/code)
