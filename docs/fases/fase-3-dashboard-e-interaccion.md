# Fase 3 --- Dashboard e interacción

> **Producto:** KEY//TEST\
> **Documento fuente:** `PLAN.md` §10 — Fase 3 (versión 1.0, 9 de diciembre de 2026)\
> **Alcance:** extracto autocontenido; ante cualquier discrepancia prevalece `PLAN.md`.

## 1. Contexto

### Visión del producto (PLAN.md §1, párrafos 1, 2 y 3)

KEY//TEST será una aplicación web para probar teclados físicos desde el
navegador. Su función principal es mostrar una representación visual del
teclado y reflejar en tiempo real las teclas que el usuario presiona y
libera.

El producto tendrá una interfaz **Monochrome Brutalism + Electric
Purple**: una base casi completamente monocromática, inspirada en la
referencia visual compartida, con morado eléctrico reservado para
estados activos y detalles puntuales.

La aplicación debe ser útil tanto para usuarios que desean comprobar si
todas las teclas funcionan como para desarrolladores y entusiastas que
necesitan inspeccionar los eventos de teclado.

### Objetivos (PLAN.md §1, objetivos 3, 4)

- Registrar qué teclas han sido probadas durante una sesión.
- Mostrar estadísticas de progreso.

### Usuarios principales (PLAN.md §3)

-   Personas que comprueban un teclado nuevo o usado.
-   Usuarios que buscan una tecla que no responde.
-   Entusiastas de teclados mecánicos.
-   Técnicos de soporte.
-   Desarrolladores que inspeccionan `KeyboardEvent`.

### Casos de uso (PLAN.md §3, casos 1, 2, 3, 4, 5, 6, 8)

- El usuario abre KEY//TEST y empieza a presionar teclas.
- La tecla correspondiente se ilumina mientras está presionada.
- Al liberarla, queda marcada como probada.
- El contador y el porcentaje de cobertura se actualizan.
- El usuario consulta el monitor de eventos para ver `code`, `key`,
  `location` y `repeat`.
- El usuario cambia el layout si la detección automática no es
  concluyente.
- El usuario reinicia la sesión y comienza una prueba nueva.

## 2. Tareas

### Fase 3 --- Dashboard e interacción (PLAN.md §10)

-   Crear header.
-   Crear selector de layout.
-   Crear estadísticas.
-   Crear leyenda.
-   Crear monitor de eventos.
-   Conectar estados del motor con el teclado visual.
-   Implementar animaciones de pulsación.

## 3. Entregable

**Entregable:** MVP funcional con identidad visual completa.

## 4. Dependencias

Requiere la Fase 1 (motor de captura) y la Fase 2 (configuración de teclado): la tarea «Conectar estados del motor con el teclado visual» depende de ambas.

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
-   **Accesibilidad:** el estado de las teclas no debe comunicarse
    únicamente mediante color.

## 6. Especificación funcional

### 4.1 Captura estándar de teclado (PLAN.md §4.1, regla 6)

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

Mostrar:

-   Total de teclas representadas en el layout.
-   Teclas probadas.
-   Teclas actualmente presionadas.
-   Cobertura de prueba.

Fórmula:

`coverage = (testedKeys / totalKeys) * 100`

Las teclas presionadas pueden contarse como probadas solo después de
recibir su liberación, para evitar considerar completa una prueba
mientras la tecla sigue sostenida.

El total debe derivarse de la configuración del layout activo y no de un
número fijo global.

### 4.4 Monitor de eventos (PLAN.md §4.4)

Panel opcional que muestre el evento más reciente y, si se desea, una
lista limitada de eventos recientes.

Campos mínimos:

-   Tipo de evento.
-   `code`.
-   `key`.
-   `location`.
-   `repeat`.
-   Hora relativa o timestamp.

Limitar el tamaño del historial en memoria para evitar crecimiento
indefinido. El monitor debe poder ocultarse para dar más espacio al
teclado.

### 4.5 Reinicio (PLAN.md §4.5)

El control de reinicio debe:

-   Limpiar teclas probadas.
-   Limpiar teclas actualmente presionadas.
-   Limpiar el monitor de eventos.
-   Reiniciar estadísticas.
-   Mantener la configuración de layout y preferencias visuales.

Solicitar confirmación solo si posteriormente se añade un historial que
pueda perderse.

### Estrategia de resolución (PLAN.md §6, ítem 5)

-   Permitir cambiar el layout sin perder la sesión, pero advertir que
    las estadísticas pueden recalcularse sobre el nuevo conjunto de
    teclas.

### Pantalla principal (PLAN.md §9)

Orden recomendado:

-   Header con marca y estado de la aplicación.
-   Título y descripción breve.
-   Panel de dispositivo y selector de layout.
-   Indicadores de estadísticas.
-   Teclado completo.
-   Leyenda de estados.
-   Monitor de eventos, contraíble.
-   Acciones de reinicio y ayuda.

### Comportamiento (PLAN.md §9)

-   `keydown`: marcar la tecla como presionada.
-   `keyup`: liberar la tecla y marcarla como probada.
-   `blur`: limpiar estados visuales presionados para evitar teclas
    atascadas en pantalla.
-   `visibilitychange`: recuperar un estado visual seguro cuando se
    vuelve a la pestaña.
-   `reset`: limpiar la sesión de prueba.
-   Cambio de layout: recalcular el conjunto de teclas y estadísticas.

## 7. Arquitectura y archivos

### Stack (PLAN.md §7)

| Área | Tecnología |
|---|---|
| UI | React |
| Estilos | CSS personalizado |
| Iconos | Lucide React |
| Preferencias | LocalStorage |

### Archivos (PLAN.md §7, estructura de carpetas)

- `src/app/App.tsx`
- `src/app/app.css`
- `src/components/layout/AppHeader.tsx`
- `src/components/layout/MainLayout.tsx`
- `src/components/keyboard/KeyboardLegend.tsx`
- `src/components/diagnostics/Statistics.tsx`
- `src/components/diagnostics/InputMonitor.tsx`
- `src/components/controls/LayoutSelector.tsx`
- `src/components/controls/ResetButton.tsx`
- `src/utils/keyboard-stats.ts`
- `src/styles/global.css`
- `src/styles/keyboard.css`

### Responsabilidades (PLAN.md §7)

-   `Statistics`: cálculo y presentación de métricas.
-   `InputMonitor`: presentación de eventos recientes.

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

### Estadísticas (PLAN.md §8)

``` ts
export interface KeyboardStats {
  totalKeys: number;
  testedKeys: number;
  pressedKeys: number;
  coverage: number;
}
```

## 9. Diseño visual (DESIGN.md)

- `DESIGN.md` §1 Dirección de diseño
- `DESIGN.md` §5 Composición de la pantalla principal (todas las subsecciones)
- `DESIGN.md` §6 Diseño de la matriz de teclado (Estados de las teclas, Comportamiento, Accesibilidad)
- `DESIGN.md` §7 Monitor de eventos
- `DESIGN.md` §8 Iconografía
- `DESIGN.md` §9 Botones y controles
- `DESIGN.md` §10 Movimiento y microinteracciones
- `DESIGN.md` §11 Responsive design
- `DESIGN.md` §12 Accesibilidad
- `DESIGN.md` §13 Reglas de implementación
- `DESIGN.md` §14 Criterios de revisión visual

## 10. Criterios de aceptación

### Interfaz (PLAN.md §11)

-   [ ] Estados visuales diferenciables.
-   [ ] Estadísticas coherentes.
-   [ ] Cobertura calculada sobre el layout activo.
-   [ ] Monitor de eventos.
-   [ ] Reinicio funcional.
-   [ ] Responsive.
-   [ ] Navegación y controles accesibles.

### Captura (PLAN.md §11)

-   [ ] Recupera un estado visual seguro al perder foco.

### Layout (PLAN.md §11)

-   [ ] Selector manual.

## 11. Pruebas

### Pruebas unitarias (PLAN.md §12)

-   Cálculo de cobertura.

### Pruebas manuales (PLAN.md §12)

-   Teclas alfanuméricas.
-   Fila de función.
-   Modificadores.
-   Flechas.
-   Teclado numérico.
-   Teclas multimedia cuando el navegador las exponga.
-   Mantener una tecla presionada.
-   Presionar varias teclas simultáneamente.
-   Cambiar de pestaña mientras una tecla está presionada.

## 12. Riesgos y mitigaciones

### Riesgos y mitigaciones (PLAN.md §13)

| Riesgo | Mitigación |
|---|---|
| Tecla queda visualmente presionada | Limpiar estado al perder foco y al volver a la pestaña |

## 13. Privacidad y seguridad

### Privacidad y seguridad (PLAN.md §14)

-   No registrar texto escrito en formularios ajenos a la aplicación.
-   Mantener los datos de sesión en memoria.
-   Guardar únicamente preferencias no sensibles, si el usuario lo
    permite.

## 14. Fuera de alcance

### Fuera del alcance inicial (PLAN.md §1)

-   Crear cuentas de usuario.
-   Sincronización en la nube.
-   Historial remoto de pruebas.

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

-   [React](https://react.dev/)
