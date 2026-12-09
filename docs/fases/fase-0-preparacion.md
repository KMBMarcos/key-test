# Fase 0 --- Preparación

> **Producto:** KEY//TEST\
> **Documento fuente:** `PLAN.md` §10 — Fase 0 (versión 1.0, 9 de diciembre de 2026)\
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

### Objetivos (PLAN.md §1, objetivo 7)

- Mantener una arquitectura que permita añadir, en una fase posterior,
  un puente nativo para identificar y capturar eventos por dispositivo
  físico.

## 2. Tareas

### Fase 0 --- Preparación (PLAN.md §10)

-   Crear repositorio.
-   Inicializar React, TypeScript y Vite.
-   Configurar linting y formato.
-   Crear estructura base.
-   Incorporar tokens visuales.
-   Definir convenciones de nombres y componentes.

## 3. Entregable

**Entregable:** aplicación ejecutable con estructura limpia.

## 4. Dependencias

Ninguna. Es la primera fase.

## 5. Principios aplicables

### Principios del producto (PLAN.md §2)

-   **Separación de responsabilidades:** captura, interpretación del
    layout, estado de prueba y renderizado deben ser módulos
    independientes.

## 6. Especificación funcional

No aplica en esta fase.

## 7. Arquitectura y archivos

### Stack (PLAN.md §7)

| Área | Tecnología |
|---|---|
| UI | React |
| Lenguaje | TypeScript |
| Desarrollo y build | Vite |
| Estilos | CSS personalizado |
| Iconos | Lucide React |
| Captura estándar | KeyboardEvent API |
| Layout | Keyboard Map API, con fallback manual |
| Dispositivos | WebHID API |
| Preferencias | LocalStorage |
| Backend | No requerido para el MVP |

Usar una versión estable y compatible de React y Vite al iniciar el
repositorio. Registrar versiones exactas en el lockfile.

### Estructura de carpetas (PLAN.md §7)

``` text
key-test/
├── public/
│   └── assets/
├── src/
│   ├── app/
│   │   ├── App.tsx
│   │   └── app.css
│   ├── components/
│   │   ├── layout/
│   │   │   ├── AppHeader.tsx
│   │   │   └── MainLayout.tsx
│   │   ├── keyboard/
│   │   │   ├── Keyboard.tsx
│   │   │   ├── KeyboardKey.tsx
│   │   │   ├── KeyboardLegend.tsx
│   │   │   └── layouts/
│   │   │       ├── ansi-104.ts
│   │   │       └── iso-105.ts
│   │   ├── device/
│   │   │   ├── DevicePanel.tsx
│   │   │   └── DeviceStatus.tsx
│   │   ├── diagnostics/
│   │   │   ├── Statistics.tsx
│   │   │   └── InputMonitor.tsx
│   │   └── controls/
│   │       ├── LayoutSelector.tsx
│   │       └── ResetButton.tsx
│   ├── hooks/
│   │   ├── useKeyboard.ts
│   │   ├── useKeyboardLayout.ts
│   │   └── useHID.ts
│   ├── services/
│   │   ├── keyboard.service.ts
│   │   └── hid.service.ts
│   ├── config/
│   │   └── keyboard.config.ts
│   ├── types/
│   │   ├── keyboard.types.ts
│   │   └── device.types.ts
│   ├── utils/
│   │   ├── keyboard-mapping.ts
│   │   └── keyboard-stats.ts
│   ├── styles/
│   │   ├── tokens.css
│   │   ├── global.css
│   │   └── keyboard.css
│   └── main.tsx
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── README.md
└── DESIGN.md
```

### Responsabilidades (PLAN.md §7)

-   `useKeyboard`: suscripción a eventos, teclas presionadas y probadas.
-   `useKeyboardLayout`: resolución de etiquetas y layout activo.
-   `useHID`: permisos, enumeración y ciclo de vida de conexiones
    WebHID.
-   `keyboard.service`: normalización de eventos y reglas de captura.
-   `hid.service`: encapsulación de la API WebHID.
-   `Keyboard`: composición del teclado según la configuración.
-   `KeyboardKey`: representación visual de una tecla.
-   `Statistics`: cálculo y presentación de métricas.
-   `InputMonitor`: presentación de eventos recientes.

Los componentes visuales no deben registrar listeners globales. La
captura se centraliza en hooks/servicios y se distribuye mediante props
o un contexto pequeño si resulta necesario.

## 8. Modelo de datos

No aplica en esta fase.

## 9. Diseño visual (DESIGN.md)

- `DESIGN.md` §2 Paleta de colores (especialmente §2.1 y §2.3, tokens CSS)
- `DESIGN.md` §3 Tipografía
- `DESIGN.md` §4 Geometría y superficies
- `DESIGN.md` §13 Reglas de implementación

## 10. Criterios de aceptación

No aplica en esta fase.

## 11. Pruebas

No aplica en esta fase.

## 12. Riesgos y mitigaciones

No aplica en esta fase.

## 13. Privacidad y seguridad

No aplica en esta fase.

## 14. Fuera de alcance

### Fuera del alcance inicial (PLAN.md §1)

-   Crear cuentas de usuario.
-   Backend, API o base de datos.
-   Sincronización en la nube.

## 15. Definición de terminado

### Definición de terminado (PLAN.md §15, ítems 2, 3, 6)

Una tarea se considera terminada cuando:

- Está separada en la capa que le corresponde.
- No introduce dependencias innecesarias.
- Respeta `DESIGN.md`.

## 16. Referencias técnicas

### Referencias técnicas (PLAN.md §16)

-   [React](https://react.dev/)
-   [Vite](https://vite.dev/)
-   [TypeScript](https://www.typescriptlang.org/)
