# ORACLE allocation map (verbatim extract of ORACLE report) — split-plan-by-phase

## 1. Shared file template

**Filename:** `docs/fases/fase-<n>-<slug>.md`

**Header** (one per file):
```
# Fase <n> --- <exact name from §10>

> **Producto:** KEY//TEST\
> **Documento fuente:** `PLAN.md` §10 — Fase <n> (versión 1.0, 9 de diciembre de 2026)\
> **Alcance:** extracto autocontenido; ante cualquier discrepancia prevalece `PLAN.md`.
```

**Section headings, in this order:**
1. `## 1. Contexto`
2. `## 2. Tareas`
3. `## 3. Entregable`
4. `## 4. Dependencias`
5. `## 5. Principios aplicables`
6. `## 6. Especificación funcional`
7. `## 7. Arquitectura y archivos`
8. `## 8. Modelo de datos`
9. `## 9. Diseño visual (DESIGN.md)`
10. `## 10. Criterios de aceptación`
11. `## 11. Pruebas`
12. `## 12. Riesgos y mitigaciones`
13. `## 13. Privacidad y seguridad`
14. `## 14. Fuera de alcance`
15. `## 15. Definición de terminado`
16. `## 16. Referencias técnicas`

**Copy rules for FORGE:**
- Copy word for word. Keep backticks, code blocks and `- [ ]` checkboxes exactly as in PLAN.md.
- H3 headings: under each H2, use an H3 named after the source heading plus its source. Examples: `### 4.1 Captura estándar de teclado (PLAN.md §4.1)`, `### Captura (PLAN.md §11)`, `### Pruebas unitarias (PLAN.md §12)`.
- Partial numbered lists: when only some items of a numbered list are copied (§1 Objetivos, §3 Casos de uso, §6 Estrategia, §9 Pantalla principal, §15), write them as `-` bullets and put the original item numbers in the H3, e.g. `### Objetivos (PLAN.md §1, objetivos 1, 3, 7)`.
- Empty sections: write `No aplica en esta fase.`
- Section 9: pointers only, as bullets like `` - `DESIGN.md` §6 Diseño de la matriz de teclado ``. Copy no DESIGN.md content.
- Tables (§4.2, §7 Stack, §13): may be written as pipe tables, cell text unchanged. (APPROVED by COMMANDER.)
- Inline pseudo-lists in §5.2 / §5.3: may be split into bullets, text unchanged. (APPROVED by COMMANDER.)
- Section 7 "Archivos": list the paths from the §7 tree as bullets. Only Fase 0 gets the full tree (copy as-is, root `key-test/`; COMMANDER ruling on ambiguity #1).
- "¶" = paragraph. §1 vision text: ¶1 "KEY//TEST será una aplicación web…", ¶2 "El producto tendrá una interfaz…", ¶3 "La aplicación debe ser útil…". §17 ¶1 "KEY//TEST debe construirse primero…", ¶2 "La prioridad es entregar…".
- Sentences FORGE writes itself: only "Dependencias" text (given below), "No aplica en esta fase.", and DESIGN.md pointers.

## 2. Per-phase map

### Fase 0 — `fase-0-preparacion.md` — title "Fase 0 --- Preparación"
1. Contexto: §1 ¶1 and ¶2; §1 Objetivos item 7.
2. Tareas: §10 Fase 0, all 6 bullets.
3. Entregable: "aplicación ejecutable con estructura limpia."
4. Dependencias: "Ninguna. Es la primera fase."
5. Principios: §2 "Separación de responsabilidades".
6. Especificación: No aplica.
7. Arquitectura: §7 Stack full table plus paragraph "Usar una versión estable y compatible de React y Vite… lockfile."; §7 Estructura de carpetas full tree; §7 Responsabilidades all 9 bullets plus closing paragraph "Los componentes visuales no deben registrar listeners globales…"
8. Modelo de datos: No aplica.
9. DESIGN.md: §2 Paleta de colores (especially §2.1 and §2.3 CSS tokens), §3 Tipografía, §4 Geometría y superficies, §13 Reglas de implementación.
10. Criterios: No aplica.
11. Pruebas: No aplica.
12. Riesgos: No aplica.
13. Privacidad: No aplica.
14. Fuera de alcance (§1): "Crear cuentas de usuario.", "Backend, API o base de datos.", "Sincronización en la nube."
15. Definición de terminado: §15 lead sentence plus items 2, 3, 6.
16. Referencias (§16): React, Vite, TypeScript.

### Fase 1 — `fase-1-motor-de-captura.md` — title "Fase 1 --- Motor de captura"
1. Contexto: §1 ¶1; Objetivos 1, 3, 7; §3 Casos de uso 1, 2, 3, 8.
2. Tareas: §10 Fase 1, all 7 bullets.
3. Entregable: "motor de captura independiente de la UI."
4. Dependencias: "Requiere la Fase 0 (repositorio, stack y estructura base)."
5. Principios: §2 "Primero funcionalidad", "Separación de responsabilidades", "Transparencia técnica", "Privacidad local".
6. Especificación: §4.1 all (Datos por evento and all 6 Reglas); §4.2 table plus paragraph "No declarar automáticamente una tecla como defectuosa…"; §4.3 only paragraph "Las teclas presionadas pueden contarse como probadas solo después de recibir su liberación…"; §4.5 all incl. "Solicitar confirmación solo si…"; §5.1 all; §9 Comportamiento bullets `keydown`, `keyup`, `blur`, `visibilitychange`, `reset`.
7. Arquitectura: §7 Stack row "Captura estándar | KeyboardEvent API"; files `src/hooks/useKeyboard.ts`, `src/services/keyboard.service.ts`, `src/types/keyboard.types.ts`; §7 Responsabilidades bullets `useKeyboard` and `keyboard.service`, plus closing paragraph.
8. Modelo de datos: §8 Tecla block (whole); §8 Evento block plus note "La fuente `hid` solo se utilizará…"
9. DESIGN.md: No aplica.
10. Criterios: §11 Captura all 7; §11 Interfaz "Reinicio funcional."
11. Pruebas: §12 unitarias "Normalización de eventos.", "Cambio de estados.", "Reinicio de sesión.", "Teclas duplicadas."
12. Riesgos (§13 rows): "Tecla queda visualmente presionada"; "Atajos del navegador".
13. Privacidad (§14): "No enviar eventos de teclado a servidores."; "No registrar texto escrito en formularios ajenos a la aplicación."; "Mantener los datos de sesión en memoria."
14. Fuera de alcance: "Historial remoto de pruebas."; "Garantizar identificación individual de varios teclados desde las API web estándar."
15. Definición de terminado: items 1, 2, 3, 4, 5, 7.
16. Referencias: MDN KeyboardEvent; MDN KeyboardEvent.code.

### Fase 2 — `fase-2-configuracion-de-teclado.md` — title "Fase 2 --- Configuración de teclado"
1. Contexto: §1 ¶1 and ¶2; Objetivos 2, 5; Caso de uso 6.
2. Tareas: §10 Fase 2, all 7 bullets.
3. Entregable: "teclado completo y reutilizable."
4. Dependencias: "Requiere la Fase 0 (repositorio, stack y estructura base)."
5. Principios: "Separación de responsabilidades", "Degradación elegante", "Accesibilidad".
6. Especificación: §4.1 Reglas bullets 1–2 ("Usar `code` como clave principal…", "Usar `key` como dato informativo…"); §4.2 table; §4.3 paragraph "El total debe derivarse de la configuración del layout activo…"; §6 all (Layouts iniciales 3 items, Estrategia de resolución 5 items, "Separar dos conceptos" with its 2 bullets, final paragraph "La API de layout puede ayudar…"); §9 Comportamiento bullet "Cambio de layout".
7. Arquitectura: §7 Stack row "Layout | Keyboard Map API, con fallback manual"; files `src/components/keyboard/Keyboard.tsx`, `src/components/keyboard/KeyboardKey.tsx`, `src/components/keyboard/layouts/ansi-104.ts`, `src/components/keyboard/layouts/iso-105.ts`, `src/components/controls/LayoutSelector.tsx`, `src/hooks/useKeyboardLayout.ts`, `src/config/keyboard.config.ts`, `src/utils/keyboard-mapping.ts`, `src/styles/keyboard.css`; §7 Responsabilidades bullets `useKeyboardLayout`, `Keyboard`, `KeyboardKey`, plus closing paragraph.
8. Modelo de datos: §8 Tecla block; §8 Layout block.
9. DESIGN.md: §5 Selector de layout; §6 Diseño de la matriz de teclado (all subsections).
10. Criterios: §11 Layout all 5; §11 Captura "Usa `code` para identificar posiciones." and "Distingue teclas izquierda/derecha cuando corresponda."
11. Pruebas: §12 unitarias "Mapeo `code` a definición de tecla.", "Teclas duplicadas.", "Distribuciones ANSI e ISO."
12. Riesgos: rows "Layout automático ambiguo"; "Diferencias de layouts".
13. Privacidad: "Guardar únicamente preferencias no sensibles, si el usuario lo permite."
14. Fuera de alcance: "Configuración o remapeo de teclas."
15. Definición de terminado: items 1–7.
16. Referencias: MDN KeyboardEvent.code; MDN Keyboard API; MDN KeyboardLayoutMap.

### Fase 3 — `fase-3-dashboard-e-interaccion.md` — title "Fase 3 --- Dashboard e interacción"
1. Contexto: §1 ¶1, ¶2, ¶3; Objetivos 3, 4; §3 Usuarios principales (all 5); §3 Casos de uso 1, 2, 3, 4, 5, 6, 8.
2. Tareas: §10 Fase 3, all 7 bullets.
3. Entregable: "MVP funcional con identidad visual completa."
4. Dependencias: "Requiere la Fase 1 (motor de captura) y la Fase 2 (configuración de teclado): la tarea «Conectar estados del motor con el teclado visual» depende de ambas."
5. Principios: "Primero funcionalidad", "Separación de responsabilidades", "Transparencia técnica", "Accesibilidad".
6. Especificación: §4.1 rule "Mostrar que la fuente de captura es `Browser Input`."; §4.2 all; §4.3 all; §4.4 all; §4.5 all; §6 Estrategia de resolución item 5 ("Permitir cambiar el layout sin perder la sesión…"); §9 Pantalla principal all 8 items; §9 Comportamiento all bullets except "WebHID".
7. Arquitectura: §7 Stack rows UI/React, Estilos/CSS personalizado, Iconos/Lucide React, Preferencias/LocalStorage; files `src/app/App.tsx`, `src/app/app.css`, `src/components/layout/AppHeader.tsx`, `src/components/layout/MainLayout.tsx`, `src/components/keyboard/KeyboardLegend.tsx`, `src/components/diagnostics/Statistics.tsx`, `src/components/diagnostics/InputMonitor.tsx`, `src/components/controls/LayoutSelector.tsx`, `src/components/controls/ResetButton.tsx`, `src/utils/keyboard-stats.ts`, `src/styles/global.css`, `src/styles/keyboard.css`; §7 Responsabilidades bullets `Statistics` and `InputMonitor`, plus closing paragraph.
8. Modelo de datos: §8 Tecla block; §8 Evento block only (WITHOUT the `hid` note); §8 Estadísticas block.
9. DESIGN.md: §1 Dirección de diseño; §5 Composición de la pantalla principal (all); §6 (Estados de las teclas, Comportamiento, Accesibilidad); §7 Monitor de eventos; §8 Iconografía; §9 Botones y controles; §10 Movimiento y microinteracciones; §11 Responsive design; §12 Accesibilidad; §13 Reglas de implementación; §14 Criterios de revisión visual.
10. Criterios: §11 Interfaz all 7; §11 Captura "Recupera un estado visual seguro al perder foco."; §11 Layout "Selector manual."
11. Pruebas: §12 unitarias "Cálculo de cobertura."; §12 Pruebas manuales first 9 bullets (all except "Conectar y desconectar dispositivos.").
12. Riesgos: row "Tecla queda visualmente presionada".
13. Privacidad: "No registrar texto escrito en formularios ajenos a la aplicación."; "Mantener los datos de sesión en memoria."; "Guardar únicamente preferencias no sensibles, si el usuario lo permite."
14. Fuera de alcance: "Crear cuentas de usuario."; "Sincronización en la nube."; "Historial remoto de pruebas."
15. Definición de terminado: items 1–7.
16. Referencias: React.

### Fase 4 — `fase-4-webhid.md` — title "Fase 4 --- WebHID"
1. Contexto: §1 ¶1; Objetivo 6; Caso de uso 7; §17 ¶1.
2. Tareas: §10 Fase 4, all 8 bullets.
3. Entregable: "panel WebHID honesto y funcional para dispositivos compatibles."
4. Dependencias: "Requiere la Fase 0. El panel de dispositivo forma parte de la pantalla principal (PLAN.md §9, elemento 3) construida en la Fase 3."
5. Principios: "Separación de responsabilidades", "Transparencia técnica", "Degradación elegante".
6. Especificación: §5 intro sentence "Esta parte debe implementarse con expectativas realistas."; §5.1 all; §5.2 all; §4.1 rule "Mostrar que la fuente de captura es `Browser Input`."; §9 Pantalla principal item 3 "Panel de dispositivo y selector de layout."; §9 Comportamiento bullet "WebHID".
7. Arquitectura: §7 Stack row "Dispositivos | WebHID API"; files `src/components/device/DevicePanel.tsx`, `src/components/device/DeviceStatus.tsx`, `src/hooks/useHID.ts`, `src/services/hid.service.ts`, `src/types/device.types.ts`; §7 Responsabilidades bullets `useHID` and `hid.service`.
8. Modelo de datos: §8 Evento block plus the note.
9. DESIGN.md: §5 Selector de dispositivo; §8 Iconografía; §9 Botones y controles; §12 Accesibilidad.
10. Criterios: §11 WebHID all 5.
11. Pruebas: §12 manual "Conectar y desconectar dispositivos."; §12 Compatibilidad sentence 1 "Probar principalmente Chrome y Edge de escritorio para la fase WebHID."
12. Riesgos: rows "El navegador no identifica el teclado de origen"; "WebHID bloquea colecciones de teclado".
13. Privacidad: "No solicitar permisos WebHID al cargar la página."; "Mostrar qué permiso se solicita y por qué."; "Cerrar conexiones HID al desmontar o abandonar el flujo correspondiente."
14. Fuera de alcance: "Actualización de firmware."; "Configuración o remapeo de teclas."; "Garantizar identificación individual de varios teclados desde las API web estándar."
15. Definición de terminado: items 1–7.
16. Referencias: MDN WebHID API; Chrome for Developers WebHID.

### Fase 5 — `fase-5-calidad-y-publicacion.md` — title "Fase 5 --- Calidad y publicación"
1. Contexto: §1 ¶1; §17 ¶1 and ¶2.
2. Tareas: §10 Fase 5, all 8 bullets.
3. Entregable: "primera versión pública estable."
4. Dependencias: "Requiere las Fases 1 a 4: las pruebas, la verificación del fallback sin WebHID y la publicación cubren los criterios del MVP (PLAN.md §11), que incluyen WebHID."
5. Principios: "Transparencia técnica", "Degradación elegante", "Privacidad local", "Accesibilidad".
6. Especificación: No aplica.
7. Arquitectura: §7 Stack rows "Desarrollo y build | Vite" and "Backend | No requerido para el MVP"; files `vite.config.ts`, `package.json`.
8. Modelo de datos: No aplica.
9. DESIGN.md: §11 Responsive design; §12 Accesibilidad; §14 Criterios de revisión visual.
10. Criterios: §11 all (4 groups, 24 items).
11. Pruebas: §12 all (unitarias, manuales, compatibilidad).
12. Riesgos: row "Diferencias entre sistemas operativos".
13. Privacidad: "No enviar eventos de teclado a servidores."; "Utilizar HTTPS en producción."
14. Fuera de alcance: "Backend, API o base de datos."
15. Definición de terminado: items 1–7.
16. Referencias: Vite.

### Fase 6 — `fase-6-investigacion-de-captura-por-dispositivo.md` — title "Fase 6 --- Investigación de captura por dispositivo"
1. Contexto: §1 ¶1; Objetivo 7; §17 ¶1 and ¶2.
2. Tareas: §10 Fase 6, all 6 bullets.
3. Entregable: "propuesta técnica validada para una versión híbrida."
4. Dependencias: "Posterior al MVP: PLAN.md §1 (objetivo 7) la sitúa «en una fase posterior» y §17 la condiciona a «una futura integración nativa validada». La tarea «Integrar el puente con la web» requiere el motor de captura de la Fase 1."
5. Principios: "Separación de responsabilidades", "Transparencia técnica", "Degradación elegante", "Privacidad local".
6. Especificación: §5 intro sentence; §5.1 all; §5.3 all.
7. Arquitectura: No aplica.
8. Modelo de datos: §8 Evento block plus the note.
9. DESIGN.md: No aplica.
10. Criterios: No aplica.
11. Pruebas: No aplica.
12. Riesgos: rows "El navegador no identifica el teclado de origen"; "Diferencias entre sistemas operativos".
13. Privacidad: "No enviar eventos de teclado a servidores."; "No registrar texto escrito en formularios ajenos a la aplicación."; "Mostrar qué permiso se solicita y por qué."
14. Fuera de alcance: "Actualización de firmware."; "Configuración o remapeo de teclas."
15. Definición de terminado: items 2, 3, 4, 5, 7.
16. Referencias: No aplica.

## 4. Ambiguities — FORGE must NOT resolve; copy as-is
Root `key-test/` vs `keytest/`; LayoutSelector.tsx listed in both F2 and F3; reset depends on later phases; no task for "Browser Input" display or LocalStorage prefs; no test runner task; MVP boundary F3 vs F4; F6 has no criteria/tests; no device types defined in §8; no naming conventions beyond §7; §4.4 "opcional" vs §11 required. Do not add content to fix any of these.
