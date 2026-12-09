# Fase 5 --- Calidad y publicación

> **Producto:** KEY//TEST\
> **Documento fuente:** `PLAN.md` §10 — Fase 5 (versión 1.0, 9 de diciembre de 2026)\
> **Alcance:** extracto autocontenido; ante cualquier discrepancia prevalece `PLAN.md`.

## 1. Contexto

### Visión del producto (PLAN.md §1, párrafo 1)

KEY//TEST será una aplicación web para probar teclados físicos desde el
navegador. Su función principal es mostrar una representación visual del
teclado y reflejar en tiempo real las teclas que el usuario presiona y
libera.

### Nota final (PLAN.md §17, párrafos 1 y 2)

KEY//TEST debe construirse primero como una aplicación web de prueba de
teclado fiable. La detección estándar es la base; WebHID amplía la
información disponible cuando el hardware y el navegador lo permiten; la
selección y captura individual por teclado físico queda condicionada a
una futura integración nativa validada.

La prioridad es entregar una herramienta sencilla, rápida, precisa y
honesta sobre sus capacidades.

## 2. Tareas

### Fase 5 --- Calidad y publicación (PLAN.md §10)

-   Pruebas unitarias del mapeo y estadísticas.
-   Pruebas de integración de eventos.
-   Pruebas manuales en Chrome y Edge.
-   Verificar fallback en navegadores sin WebHID.
-   Comprobar responsive.
-   Revisar accesibilidad y contraste.
-   Configurar build de producción.
-   Publicar mediante HTTPS.

## 3. Entregable

**Entregable:** primera versión pública estable.

## 4. Dependencias

Requiere las Fases 1 a 4: las pruebas, la verificación del fallback sin WebHID y la publicación cubren los criterios del MVP (PLAN.md §11), que incluyen WebHID.

## 5. Principios aplicables

### Principios del producto (PLAN.md §2)

-   **Transparencia técnica:** la interfaz no debe afirmar que ha
    identificado un dispositivo o una tecla defectuosa si el navegador
    no proporciona evidencia suficiente.
-   **Degradación elegante:** si una API no está disponible, el modo
    estándar debe seguir funcionando.
-   **Privacidad local:** los eventos de teclado se procesan en el
    navegador y no se envían a un servidor.
-   **Accesibilidad:** el estado de las teclas no debe comunicarse
    únicamente mediante color.

## 6. Especificación funcional

No aplica en esta fase.

## 7. Arquitectura y archivos

### Stack (PLAN.md §7)

| Área | Tecnología |
|---|---|
| Desarrollo y build | Vite |
| Backend | No requerido para el MVP |

### Archivos (PLAN.md §7, estructura de carpetas)

- `vite.config.ts`
- `package.json`

## 8. Modelo de datos

No aplica en esta fase.

## 9. Diseño visual (DESIGN.md)

- `DESIGN.md` §11 Responsive design
- `DESIGN.md` §12 Accesibilidad
- `DESIGN.md` §14 Criterios de revisión visual

## 10. Criterios de aceptación

### Captura (PLAN.md §11)

-   [ ] Detecta `keydown`.
-   [ ] Detecta `keyup`.
-   [ ] Usa `code` para identificar posiciones.
-   [ ] Distingue teclas izquierda/derecha cuando corresponda.
-   [ ] No duplica el conteo por `repeat`.
-   [ ] Recupera un estado visual seguro al perder foco.
-   [ ] No intercepta indiscriminadamente atajos del navegador.

### Layout (PLAN.md §11)

-   [ ] ANSI 104 completo.
-   [ ] ISO 105 completo.
-   [ ] Selector manual.
-   [ ] Leyendas adaptables cuando exista información del layout.
-   [ ] Geometría física independiente del idioma.

### Interfaz (PLAN.md §11)

-   [ ] Estados visuales diferenciables.
-   [ ] Estadísticas coherentes.
-   [ ] Cobertura calculada sobre el layout activo.
-   [ ] Monitor de eventos.
-   [ ] Reinicio funcional.
-   [ ] Responsive.
-   [ ] Navegación y controles accesibles.

### WebHID (PLAN.md §11)

-   [ ] Detecta soporte de API.
-   [ ] Solicita permisos explícitamente.
-   [ ] Muestra dispositivos autorizados.
-   [ ] Gestiona errores y desconexiones.
-   [ ] No afirma capturar teclas si no recibe reportes utilizables.

## 11. Pruebas

### Pruebas unitarias (PLAN.md §12)

-   Normalización de eventos.
-   Mapeo `code` a definición de tecla.
-   Cálculo de cobertura.
-   Cambio de estados.
-   Reinicio de sesión.
-   Teclas duplicadas.
-   Distribuciones ANSI e ISO.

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
-   Conectar y desconectar dispositivos.

### Compatibilidad (PLAN.md §12)

Probar principalmente Chrome y Edge de escritorio para la fase WebHID.
El modo estándar debe probarse también en otros navegadores modernos.

## 12. Riesgos y mitigaciones

### Riesgos y mitigaciones (PLAN.md §13)

| Riesgo | Mitigación |
|---|---|
| Diferencias entre sistemas operativos | Matriz de compatibilidad y pruebas reales |

## 13. Privacidad y seguridad

### Privacidad y seguridad (PLAN.md §14)

-   No enviar eventos de teclado a servidores.
-   Utilizar HTTPS en producción.

## 14. Fuera de alcance

### Fuera del alcance inicial (PLAN.md §1)

-   Backend, API o base de datos.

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

-   [Vite](https://vite.dev/)
