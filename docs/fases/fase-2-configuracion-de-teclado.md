# Fase 2 --- Configuración de teclado

> **Producto:** KEY//TEST\
> **Documento fuente:** `PLAN.md` §10 — Fase 2 (versión 1.0, 9 de diciembre de 2026)\
> **Alcance:** extracto autocontenido; ante cualquier discrepancia prevalece `PLAN.md`.

## 1. Contexto

### Visión del producto (PLAN.md §1, párrafos 1 y 2)

KEY//TEST será una aplicación web para probar teclados físicos desde el
navegador. Su función principal es mostrar una representación visual del
teclado y reflejar en tiempo real las teclas que el usuario presiona y
libera.

El producto tendrá una interfaz **Monochrome Brutalism + Electric
Purple**: una base casi completamente monocromática, inspirada en la
referencia visual compartida, con morado eléctrico reservado para
estados activos y detalles puntuales.

### Objetivos (PLAN.md §1, objetivos 2, 5)

- Representar visualmente un teclado completo.
- Soportar distintos layouts físicos, comenzando por ANSI 104 y
  añadiendo ISO 105.

### Casos de uso (PLAN.md §3, caso 6)

- El usuario cambia el layout si la detección automática no es
  concluyente.

## 2. Tareas

### Fase 2 --- Configuración de teclado (PLAN.md §10)

-   Definir ANSI 104.
-   Crear el renderer basado en configuración.
-   Mapear `KeyboardEvent.code`.
-   Soportar teclas de diferente ancho.
-   Diferenciar teclas duplicadas mediante `code` y `location`.
-   Añadir ISO 105.
-   Añadir selección manual.

## 3. Entregable

**Entregable:** teclado completo y reutilizable.

## 4. Dependencias

Requiere la Fase 0 (repositorio, stack y estructura base).

## 5. Principios aplicables

### Principios del producto (PLAN.md §2)

-   **Separación de responsabilidades:** captura, interpretación del
    layout, estado de prueba y renderizado deben ser módulos
    independientes.
-   **Degradación elegante:** si una API no está disponible, el modo
    estándar debe seguir funcionando.
-   **Accesibilidad:** el estado de las teclas no debe comunicarse
    únicamente mediante color.

## 6. Especificación funcional

### 4.1 Captura estándar de teclado (PLAN.md §4.1, reglas 1 y 2)

-   Usar `code` como clave principal para mapear la posición física.
-   Usar `key` como dato informativo, no como identificador estable de
    posición.

### 4.2 Estado de teclas (PLAN.md §4.2)

Cada tecla representada puede tener estos estados:

| Estado | Significado |
|---|---|
| `idle` | Aún no se ha detectado durante la sesión |
| `pressed` | Actualmente presionada |
| `tested` | Se detectó y posteriormente se liberó |
| `unavailable` | La tecla no forma parte del layout seleccionado o no puede representarse |

### 4.3 Estadísticas (PLAN.md §4.3)

El total debe derivarse de la configuración del layout activo y no de un
número fijo global.

### Detección y selección de layouts (PLAN.md §6)

#### Layouts iniciales

-   ANSI 104: primer layout de implementación.
-   ISO 105: segundo layout.
-   Otros layouts: backlog, según demanda y disponibilidad de
    configuraciones.

#### Estrategia de resolución

-   Consultar `navigator.keyboard.getLayoutMap()` cuando exista y el
    navegador lo permita.
-   Utilizar la información obtenida para mostrar leyendas cuando sea
    posible.
-   No inferir la geometría física exclusivamente por idioma o leyendas.
-   Si no se puede determinar el layout físico, mostrar un selector
    manual.
-   Permitir cambiar el layout sin perder la sesión, pero advertir que
    las estadísticas pueden recalcularse sobre el nuevo conjunto de
    teclas.

Separar dos conceptos:

-   **Geometría física:** ANSI, ISO y variantes.
-   **Mapa lingüístico:** US, ES y otros mapas de caracteres.

La API de layout puede ayudar a obtener etiquetas, pero no garantiza
identificar la geometría física del teclado.

### Comportamiento (PLAN.md §9)

-   Cambio de layout: recalcular el conjunto de teclas y estadísticas.

## 7. Arquitectura y archivos

### Stack (PLAN.md §7)

| Área | Tecnología |
|---|---|
| Layout | Keyboard Map API, con fallback manual |

### Archivos (PLAN.md §7, estructura de carpetas)

- `src/components/keyboard/Keyboard.tsx`
- `src/components/keyboard/KeyboardKey.tsx`
- `src/components/keyboard/layouts/ansi-104.ts`
- `src/components/keyboard/layouts/iso-105.ts`
- `src/components/controls/LayoutSelector.tsx`
- `src/hooks/useKeyboardLayout.ts`
- `src/config/keyboard.config.ts`
- `src/utils/keyboard-mapping.ts`
- `src/styles/keyboard.css`

### Responsabilidades (PLAN.md §7)

-   `useKeyboardLayout`: resolución de etiquetas y layout activo.
-   `Keyboard`: composición del teclado según la configuración.
-   `KeyboardKey`: representación visual de una tecla.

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

### Layout (PLAN.md §8)

``` ts
export type PhysicalLayout = "ansi-104" | "iso-105";

export interface KeyboardLayout {
  id: PhysicalLayout;
  name: string;
  totalKeys: number;
  keys: KeyboardKeyDefinition[];
}
```

## 9. Diseño visual (DESIGN.md)

- `DESIGN.md` §5 Selector de layout
- `DESIGN.md` §6 Diseño de la matriz de teclado (todas las subsecciones)

## 10. Criterios de aceptación

### Layout (PLAN.md §11)

-   [ ] ANSI 104 completo.
-   [ ] ISO 105 completo.
-   [ ] Selector manual.
-   [ ] Leyendas adaptables cuando exista información del layout.
-   [ ] Geometría física independiente del idioma.

### Captura (PLAN.md §11)

-   [ ] Usa `code` para identificar posiciones.
-   [ ] Distingue teclas izquierda/derecha cuando corresponda.

## 11. Pruebas

### Pruebas unitarias (PLAN.md §12)

-   Mapeo `code` a definición de tecla.
-   Teclas duplicadas.
-   Distribuciones ANSI e ISO.

## 12. Riesgos y mitigaciones

### Riesgos y mitigaciones (PLAN.md §13)

| Riesgo | Mitigación |
|---|---|
| Layout automático ambiguo | Fallback manual |
| Diferencias de layouts | Configuraciones independientes |

## 13. Privacidad y seguridad

### Privacidad y seguridad (PLAN.md §14)

-   Guardar únicamente preferencias no sensibles, si el usuario lo
    permite.

## 14. Fuera de alcance

### Fuera del alcance inicial (PLAN.md §1)

-   Configuración o remapeo de teclas.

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

-   [MDN --- KeyboardEvent.code](https://developer.mozilla.org/en-US/docs/Web/API/KeyboardEvent/code)
-   [MDN --- Keyboard API](https://developer.mozilla.org/en-US/docs/Web/API/Keyboard)
-   [MDN --- KeyboardLayoutMap](https://developer.mozilla.org/en-US/docs/Web/API/KeyboardLayoutMap)
