# Fase 6 --- Investigación de captura por dispositivo

> **Producto:** KEY//TEST\
> **Documento fuente:** `PLAN.md` §10 — Fase 6 (versión 1.0, 9 de diciembre de 2026)\
> **Alcance:** extracto autocontenido; ante cualquier discrepancia prevalece `PLAN.md`.

## 1. Contexto

### Visión del producto (PLAN.md §1, párrafo 1)

KEY//TEST será una aplicación web para probar teclados físicos desde el
navegador. Su función principal es mostrar una representación visual del
teclado y reflejar en tiempo real las teclas que el usuario presiona y
libera.

### Objetivos (PLAN.md §1, objetivo 7)

- Mantener una arquitectura que permita añadir, en una fase posterior,
  un puente nativo para identificar y capturar eventos por dispositivo
  físico.

### Nota final (PLAN.md §17, párrafos 1 y 2)

KEY//TEST debe construirse primero como una aplicación web de prueba de
teclado fiable. La detección estándar es la base; WebHID amplía la
información disponible cuando el hardware y el navegador lo permiten; la
selección y captura individual por teclado físico queda condicionada a
una futura integración nativa validada.

La prioridad es entregar una herramienta sencilla, rápida, precisa y
honesta sobre sus capacidades.

## 2. Tareas

### Fase 6 --- Investigación de captura por dispositivo (PLAN.md §10)

-   Investigar APIs nativas por sistema operativo.
-   Prototipar identificación de dispositivos.
-   Probar captura individual.
-   Diseñar protocolo local seguro.
-   Definir instalador y distribución.
-   Integrar el puente con la web.

## 3. Entregable

**Entregable:** propuesta técnica validada para una versión híbrida.

## 4. Dependencias

Posterior al MVP: PLAN.md §1 (objetivo 7) la sitúa «en una fase posterior» y §17 la condiciona a «una futura integración nativa validada». La tarea «Integrar el puente con la web» requiere el motor de captura de la Fase 1.

## 5. Principios aplicables

### Principios del producto (PLAN.md §2)

-   **Separación de responsabilidades:** captura, interpretación del
    layout, estado de prueba y renderizado deben ser módulos
    independientes.
-   **Transparencia técnica:** la interfaz no debe afirmar que ha
    identificado un dispositivo o una tecla defectuosa si el navegador
    no proporciona evidencia suficiente.
-   **Degradación elegante:** si una API no está disponible, el modo
    estándar debe seguir funcionando.
-   **Privacidad local:** los eventos de teclado se procesan en el
    navegador y no se envían a un servidor.

## 6. Especificación funcional

### Detección de dispositivos: capacidades y límites (PLAN.md §5)

Esta parte debe implementarse con expectativas realistas.

### 5.1 Modo estándar (PLAN.md §5.1)

La API `KeyboardEvent` detecta eventos que llegan al documento. No
expone un identificador fiable del teclado físico que originó cada
evento.

Consecuencia: con dos teclados conectados, el navegador normalmente no
permite atribuir cada pulsación a uno u otro mediante esta API. El
selector de dispositivos no debe simular una capacidad que no existe.

### 5.3 Puente nativo futuro (PLAN.md §5.3)

Para seleccionar y capturar eventos de teclados físicos individualmente
puede ser necesario un servicio local o aplicación nativa con APIs del
sistema operativo.

Esta fase debe investigarse por separado:

-   Windows: APIs de entrada de bajo nivel y mecanismos soportados para identificar dispositivos.
-   Linux: interfaces de entrada del sistema, permisos y diferencias entre distribuciones.
-   macOS: APIs de entrada y permisos de accesibilidad correspondientes.

El puente nativo tendrá que definir un protocolo local seguro entre la
aplicación web y el servicio. No se debe asumir que una solución única
funcionará igual en los tres sistemas operativos.

## 7. Arquitectura y archivos

No aplica en esta fase.

## 8. Modelo de datos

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

No aplica en esta fase.

## 11. Pruebas

No aplica en esta fase.

## 12. Riesgos y mitigaciones

### Riesgos y mitigaciones (PLAN.md §13)

| Riesgo | Mitigación |
|---|---|
| El navegador no identifica el teclado de origen | Explicar la limitación y reservar selección individual para el puente nativo |
| Diferencias entre sistemas operativos | Matriz de compatibilidad y pruebas reales |

## 13. Privacidad y seguridad

### Privacidad y seguridad (PLAN.md §14)

-   No enviar eventos de teclado a servidores.
-   No registrar texto escrito en formularios ajenos a la aplicación.
-   Mostrar qué permiso se solicita y por qué.

## 14. Fuera de alcance

### Fuera del alcance inicial (PLAN.md §1)

-   Actualización de firmware.
-   Configuración o remapeo de teclas.

## 15. Definición de terminado

### Definición de terminado (PLAN.md §15, ítems 2, 3, 4, 5, 7)

Una tarea se considera terminada cuando:

- Está separada en la capa que le corresponde.
- No introduce dependencias innecesarias.
- Maneja errores y estados no compatibles.
- Tiene pruebas adecuadas.
- No presenta capacidades que el navegador realmente no ofrece.

## 16. Referencias técnicas

No aplica en esta fase.
