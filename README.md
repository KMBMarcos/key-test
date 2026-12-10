# KEY//TEST

Comprueba que cada tecla de tu teclado físico responde, desde el navegador y sin instalar nada.

[![Pages](https://github.com/KMBMarcos/key-test/actions/workflows/pages.yml/badge.svg)](https://github.com/KMBMarcos/key-test/actions/workflows/pages.yml) · [Demo](https://kmbmarcos.github.io/key-test/)

![KEY//TEST: matriz ANSI 104 con estadísticas de sesión, teclas probadas y leyenda](screenshot/image.png)

Muestra una representación visual del teclado y refleja en tiempo real las teclas que se presionan y liberan. Interfaz "Monochrome Brutalism + Electric Purple".

Stack: React · TypeScript · Vite · CSS · Lucide React · Vitest

## Funciones

- **Matriz visual del teclado**: layouts ANSI 104 e ISO 105, definidos como configuraciones declarativas. Cada tecla pasa por tres estados: sin probar → presionada (al bajar) → probada (al soltar). El estado se distingue por luminancia, borde y una marca bajo la etiqueta de las teclas probadas, no solo por color.
- **Selector de layout**: manual (ANSI 104 / ISO 105) o Auto. Auto usa ANSI 104 provisional con un aviso visible; la geometría física no se puede detectar, y si aparece la tecla `IntlBackslash` solo se sugiere ISO. Las etiquetas pueden adaptarse al idioma del sistema con la Keyboard Map API cuando el navegador la ofrece.
- **Identidad física**: cada tecla se identifica por `KeyboardEvent.code` (posición física), no por el carácter que produce; las teclas duplicadas izquierda/derecha se distinguen.
- **Estadísticas de sesión**: teclas del layout, probadas, presionadas y cobertura (%) del layout activo. Las teclas fuera del layout no cuentan; repetir una tecla ya probada no la cuenta dos veces.
- **Monitor de eventos**: muestra los últimos eventos (evento, `code`, `key`, ubicación, repetición y tiempo). El historial está acotado.
- **Estado de captura**: la cabecera indica si la página está recibiendo teclas (foco y visibilidad de la ventana).
- **Reinicio**: borra teclas probadas, monitor y estadísticas; conserva el layout elegido.
- **Inspector WebHID (opcional)**: en navegadores compatibles, permite autorizar un dispositivo HID y ver su información y sus reportes de entrada. Es solo informativo: no alimenta la matriz ni las estadísticas, y el permiso se pide únicamente al pulsar el botón.

## Usabilidad

1. Abre la [demo](https://kmbmarcos.github.io/key-test/) y haz clic en cualquier parte de la página para que tenga el foco (la cabecera muestra el estado de captura).
2. Elige el layout que corresponde a tu teclado (ANSI o ISO). Si no lo sabes, ISO tiene la tecla Enter en forma de L invertida y una tecla extra junto al Shift izquierdo.
3. Pulsa cada tecla. Se ilumina mientras está presionada y queda marcada como probada al soltarla.
4. Sigue el avance en las estadísticas y revisa el monitor si una tecla no responde como esperas.
5. Usa **Reiniciar sesión** para empezar otra prueba.

En pantallas estrechas el teclado se desplaza horizontalmente en lugar de deformarse.

## Preguntas frecuentes

**¿Una tecla no responde, está dañada?**

No necesariamente: el sistema operativo o el navegador pueden interceptarla (Impr Pant, Fn, teclas multimedia, atajos del sistema). La app nunca marca una tecla como defectuosa por sí sola.

**¿Puedo elegir qué teclado probar si tengo varios conectados?**

No. La fuente es **Browser Input**: el navegador no permite saber qué teclado físico generó cada pulsación.

**¿Por qué una tecla quedó sin marcar al cambiar de ventana?**

Si la ventana pierde el foco, las teclas presionadas se sueltan sin marcarse como probadas. Vuelve a pulsarlas.

**¿Por qué Enter o Espacio activaron un botón?**

Después de pulsar Tab, Enter y Espacio activan el control enfocado. Los botones sueltan el foco tras usarlos para que puedas seguir probando. La app tampoco bloquea los atajos del navegador, así que algunas teclas de desplazamiento pueden mover la página.

**¿Se envían mis pulsaciones a algún servidor?**

No. No hay backend; los eventos de teclado no salen del navegador.

**¿Funciona en Firefox o Safari?**

Sí, la prueba de teclas funciona en cualquier navegador moderno. Las funciones opcionales dependen del navegador; ver [Compatibilidad](#compatibilidad).

## Compatibilidad

| Función                                 | Chromium (Chrome, Edge) | Firefox / Safari                 |
| --------------------------------------- | ----------------------- | -------------------------------- |
| Prueba de teclas (Browser Input)        | Sí                      | Sí                               |
| Etiquetas por idioma (Keyboard Map API) | Sí                      | No: etiquetas del layout (US)    |
| Inspector WebHID                        | Sí                      | No: el panel indica no disponible |

La app funciona por completo sin WebHID ni Keyboard Map API.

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

<details>
<summary>Nombres de archivos, estructura y reglas para contribuir</summary>

Documentos fuente: `PLAN.md` (producto y arquitectura) y `DESIGN.md` (sistema de diseño). Las convenciones se basan en `PLAN.md` §7/§8 y `DESIGN.md` §13.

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

</details>

## Publicación

Estado: **publicada** en https://kmbmarcos.github.io/key-test/ (GitHub Pages, repo público `KMBMarcos/key-test`; cada push a `main` ejecuta el workflow y despliega).

- Build: `npm run build` genera `dist/` con rutas relativas (`base: './'`), sin sourcemaps; funciona bajo cualquier nombre de repositorio o en la raíz.
- Vista previa local: `npm run preview` (sirve `dist/` en `http://localhost:4173/`).
- Workflow: `.github/workflows/pages.yml` se ejecuta en cada push a `main` (o manualmente con `workflow_dispatch`); corre typecheck, lint, format:check, tests y build, y despliega `dist/` con GitHub Pages.
- Activar Pages: en el repositorio, Settings → Pages → Source: **GitHub Actions**.
- Seguridad: `index.html` incluye una meta CSP (`script-src 'self'`, `connect-src 'self'`, etc.) porque Pages no permite cabeceras; la app no solicita recursos externos.
