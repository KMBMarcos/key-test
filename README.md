# KEY//TEST

Aplicación web para probar teclados físicos desde el navegador: muestra una representación visual del teclado y refleja en tiempo real las teclas que se presionan y liberan. Interfaz "Monochrome Brutalism + Electric Purple". Sin backend; los eventos de teclado no salen del navegador.

Documentos fuente: `PLAN.md` (producto y arquitectura) y `DESIGN.md` (sistema de diseño). Estado actual: Fase 3 (dashboard e interacción): cabecera con estado de captura, estadísticas de sesión, matriz visual ANSI 104 / ISO 105 con selector de layout manual (Auto muestra ANSI provisional; no detecta la geometría), leyenda, monitor de eventos, reinicio y ayuda, sobre el motor de captura de la Fase 1.

Stack: React + TypeScript + Vite, CSS personalizado, Lucide React (iconos).

## Comandos

```bash
npm install            # instalar dependencias
npm run dev            # servidor de desarrollo
npm run build          # typecheck + build de producción (dist/)
npm run preview        # servir el build localmente
npm run lint           # ESLint
npm run format         # Prettier (escribe cambios)
npm run format:check   # Prettier (solo verifica)
npm run typecheck      # tsc -b
npm run test           # Vitest (modo watch)
npm run test:run       # Vitest (una sola ejecución)
```

## Convenciones

Basadas en `PLAN.md` §7/§8 y `DESIGN.md` §13.

### Nombres de archivos

- Componentes: `PascalCase.tsx` (`KeyboardKey.tsx`).
- Hooks: `camelCase` con prefijo `use` (`useKeyboard.ts`).
- Servicios: `*.service.ts` (`keyboard.service.ts`).
- Tipos: `*.types.ts` (`keyboard.types.ts`).
- Config: `*.config.ts` (`keyboard.config.ts`).
- Utilidades y layouts: `kebab-case.ts` (`keyboard-stats.ts`, `ansi-104.ts`).
- CSS: `kebab-case.css` (`tokens.css`, `global.css`).

### Dónde vive cada cosa

- `src/app/`: raíz de la aplicación (`App.tsx`, `app.css`).
- `src/components/`: componentes visuales por área (`layout`, `keyboard`, `device`, `diagnostics`, `controls`). Los layouts de teclado son configuraciones declarativas en `keyboard/layouts/`.
- `src/hooks/`: suscripción a eventos y estado (`useKeyboard`, `useKeyboardLayout`, `useHID`).
- `src/services/`: normalización de eventos y encapsulación de APIs (`keyboard.service`, `keyboard-layout.service`, `hid.service`).
- `src/config/`, `src/types/`, `src/utils/`: configuración, tipos y funciones puras.
- `src/styles/`: `tokens.css`, `global.css` y estilos compartidos (`keyboard.css`, `controls.css`).

### Reglas

- Los componentes visuales **no** registran listeners globales. La captura se centraliza en hooks/servicios y se distribuye por props o un contexto pequeño.
- Todos los colores provienen de tokens CSS (`src/styles/tokens.css`); no se escriben colores arbitrarios en componentes ni en otros CSS.
- No duplicar estilos de estados de teclas; la matriz se renderiza desde configuraciones de layout.
- No añadir librerías visuales grandes sin necesidad.
- Las pruebas viven junto al código como `*.test.ts` y se ejecutan con Vitest en entorno `node`; la lógica de captura se prueba sobre el núcleo puro (`keyboard-session`) y el servicio con `EventTarget` falsos.
