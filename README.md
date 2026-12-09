# KEY//TEST

Aplicación web para probar teclados físicos desde el navegador: muestra una representación visual del teclado y refleja en tiempo real las teclas que se presionan y liberan. Interfaz "Monochrome Brutalism + Electric Purple". Sin backend; los eventos de teclado no salen del navegador.

Documentos fuente: `PLAN.md` (producto y arquitectura) y `DESIGN.md` (sistema de diseño). Estado actual: Fase 4 (WebHID, opcional) sobre la Fase 3 (dashboard e interacción): cabecera con estado de captura, estadísticas de sesión, matriz visual ANSI 104 / ISO 105 con selector de layout manual (Auto muestra ANSI provisional; no detecta la geometría), leyenda, monitor de eventos, reinicio y ayuda, sobre el motor de captura de la Fase 1.

Stack: React + TypeScript + Vite, CSS personalizado, Lucide React (iconos).

## WebHID (opcional)

Un panel plegable permite inspeccionar dispositivos HID. Solo está disponible en Chrome y Edge de escritorio, en HTTPS o localhost; en otros navegadores la prueba de teclas funciona igual con Browser Input.

- El permiso se pide únicamente al pulsar el botón (selector propio del navegador); nada se solicita al cargar la página. Los dispositivos ya autorizados se listan al cargar.
- Cada interfaz HID aparece por separado, con vendor ID, product ID, nombre, colecciones y, si la abres, un contador de reportes crudos (vista hexadecimal, sin interpretar).
- Hallazgo: Chrome y Edge protegen las colecciones de teclado y ratón, así que un teclado estándar normalmente no entrega reportes de teclas a la página. WebHID es un inspector, no una fuente de teclas: la fuente sigue siendo Browser Input y no hay selección de dispositivo de entrada.
- Los dispositivos abiertos se cierran al salir de la página. El reinicio de la prueba no afecta a WebHID.
- Lógica en `src/services/hid.service.ts`, `src/hooks/useHID.ts` y `src/utils/hid-*.ts`.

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

## Publicación

Estado: **publicada** en https://kmbmarcos.github.io/key-test/ (GitHub Pages, repo público `KMBMarcos/key-test`; cada push a `main` ejecuta el workflow y despliega).

- Build: `npm run build` genera `dist/` con rutas relativas (`base: './'`), sin sourcemaps; funciona bajo cualquier nombre de repositorio o en la raíz.
- Vista previa local: `npm run preview` (sirve `dist/` en `http://localhost:4173/`).
- Workflow: `.github/workflows/pages.yml` se ejecuta en cada push a `main` (o manualmente con `workflow_dispatch`); corre typecheck, lint, format:check, tests y build, y despliega `dist/` con GitHub Pages.
- Activar Pages: en el repositorio, Settings → Pages → Source: **GitHub Actions**.
- Seguridad: `index.html` incluye una meta CSP (`script-src 'self'`, `connect-src 'self'`, etc.) porque Pages no permite cabeceras; la app no solicita recursos externos.
