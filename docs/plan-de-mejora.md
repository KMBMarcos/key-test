# Plan de mejora: optimización y limpieza

> Basado en el análisis de RAVEN (código) y AEGIS (textos) del 9 de diciembre de 2026. Detalle en `.claude/missions/2026-12-09-plan-de-mejora*.md`.
> Estado: **Etapa 0 aplicada** (textos). Etapas 1 a 4 propuestas; no se ha cambiado código todavía.
> Límites del análisis: RAVEN no ejecutó `tsc`, build ni tests, y las mejoras de rendimiento están razonadas, no medidas con un profiler.

## Etapa 0 — Textos de la interfaz (hecha)

Se eliminaron 10 textos y se acortaron 20, unas 350 de ~900 palabras visibles. Se conservan, acortadas, las frases que evitan afirmaciones falsas (fuente `Browser Input`, Auto provisional, WebHID opcional, "una tecla sin respuesta no implica avería"). Quedó pendiente de decisión quitar el panel de detalle del monitor (duplica la primera fila de la tabla).

## Etapa 1 — Limpieza segura (riesgo bajo, ~45 líneas)

| ID | Dónde | Acción |
|---|---|---|
| S1 | `useHID.ts` | Borrar `aliveRef` (solo se escribe, nunca se lee) |
| S2 | `keyboard-session.ts`, `keyboard.types.ts` | Borrar `lastPressedAt` y `prev` (nadie lo lee) |
| S4 | `keyboard.css`, `controls.css`, `dashboard.css` | Borrar 3 bloques `prefers-reduced-motion` que repite la regla global de `global.css` |
| S5 | `Keyboard.tsx` | Quitar `if (!g) return null` inalcanzable y `?? def.label` redundante |
| S6 | `keyboard.types.ts` | Estrechar `source` a `'browser'` (CLAUDE.md prohíbe `'hid'`; el campo solo se escribe) |
| S9 | `dist/assets/.gitkeep` | Borrar (dist está ignorado y vite lo vacía) |
| M8 | `useHID.ts` | Corregir `requestingRef` (se actualiza con un efecto: dos clics rápidos llaman dos veces a `requestDevice`) |
| M9 | `useHID.ts` | Borrar la entrada de `totalsRef` al desconectar |

## Etapa 2 — Rendimiento (riesgo bajo)

| ID | Acción | Impacto esperado (sin medir) |
|---|---|---|
| O1 | `memo(KeyboardKey)`: hoy cada tecla pulsada re-renderiza las ~104 teclas | De ~104 a ~2 renders por evento. Mayor ganancia |
| O2 | `memo` en `KeyboardLegend`, `HelpPanel`, `ResetButton`, `LayoutSelector`, `InputSource` | Pequeño |
| Medir | Perfilar antes y después con React Profiler o un benchmark con CDP | Confirma que O1 vale la pena |

No se recomienda: cargar WebHID con `React.lazy` (ganancia mínima), librerías de estado, ni tocar el reductor (coste ya acotado). El bundle (~80 kB gzip) lo domina React; las eliminaciones de código muerto pesan menos de 1 kB.

## Etapa 3 — Simplificaciones que requieren decisión

| ID | Acción | Decisión necesaria |
|---|---|---|
| S3 | Quitar el estado `'unavailable'` (sin productor; solo lo prueba un test) | ¿Se reserva para el futuro? |
| S7/S8 | Quitar opciones de tsconfig sin uso y `@types/node` | Verificar con `tsc -b` |
| M1 | Compartir helpers entre `ansi-104.ts` e `iso-105.ts` (~95 % duplicado; ISO = ANSI + ~8 diferencias) | Protegido por `layouts.test.ts` y su snapshot |
| M2 | Quitar `group`, `location`, `id` de la definición de layout (solo los usa un test) | ¿Se necesitan para trabajo futuro izquierda/derecha? |
| M3, M4, M5, M6, M7, M11 | Pequeñas deduplicaciones (índice `WeakMap`, `trim`, `merge`, guardas de listeners, hex, `totalKeys`) | Opcionales; ~50 líneas |
| M10 | Reemplazar el record `keys` del motor por un `Set` de códigos vistos | Cambia el estado del motor y sus tests |
| M12 | Selector `.disclosure__panel ul` afecta también a las listas del panel WebHID | Revisar visualmente |

## Etapa 4 — Repositorio y documentación

- **D3:** `CLAUDE.md` dice "aún no publicada"; el README dice publicada. Corregir CLAUDE.md.
- **D1/D2:** ~20 registros de misiones CORVUS en `.claude/missions/` (dos de ellos, `split-plan-by-phase*`, parecen superados por `docs/fases/`). Decisión del propietario: dejarlos como registro, o sacarlos del repositorio público.
- Tokens `--space-10/12` sin uso: irrelevante. `--color-sidebar` y `--color-panel` se mantienen (contrato de DESIGN.md).

## Se mantiene (parece sobrante pero es deliberado)

Inspector WebHID completo, guardas `typeof … === 'function'`, `ErrorBoundary`, llamada síncrona a `requestDevice`, etiqueta `Browser Input`, `.gitkeep` de `public/assets`, snapshot de layouts.

## Orden sugerido

1. Etapa 1 + O1 y medir.
2. Decidir S3, M2, M10 y D1/D2.
3. M1 con su test de snapshot.
4. Tras cada paso: `typecheck`, `lint`, `format:check`, `test:run`, `build` y una comprobación en Chrome real.
