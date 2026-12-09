# KEY//TEST --- Plan maestro del proyecto

> **Producto:** KEY//TEST\
> **Tipo:** Aplicación web de diagnóstico y prueba de teclados\
> **Estado:** Plan inicial de producto y desarrollo\
> **Versión del documento:** 1.0\
> **Fecha:** 9 de diciembre de 2026

------------------------------------------------------------------------

## 1. Visión del producto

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

### Objetivos

1.  Detectar pulsaciones y liberaciones de teclas en tiempo real.
2.  Representar visualmente un teclado completo.
3.  Registrar qué teclas han sido probadas durante una sesión.
4.  Mostrar estadísticas de progreso.
5.  Soportar distintos layouts físicos, comenzando por ANSI 104 y
    añadiendo ISO 105.
6.  Incorporar WebHID como capacidad complementaria para consultar
    dispositivos HID compatibles.
7.  Mantener una arquitectura que permita añadir, en una fase posterior,
    un puente nativo para identificar y capturar eventos por dispositivo
    físico.

### Fuera del alcance inicial

-   Crear cuentas de usuario.
-   Backend, API o base de datos.
-   Sincronización en la nube.
-   Historial remoto de pruebas.
-   Actualización de firmware.
-   Configuración o remapeo de teclas.
-   Garantizar identificación individual de varios teclados desde las
    API web estándar.

------------------------------------------------------------------------

## 2. Principios del producto

-   **Primero funcionalidad:** la captura de eventos debe ser fiable
    antes de añadir efectos visuales.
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
-   **Accesibilidad:** el estado de las teclas no debe comunicarse
    únicamente mediante color.

------------------------------------------------------------------------

## 3. Usuarios y casos de uso

### Usuarios principales

-   Personas que comprueban un teclado nuevo o usado.
-   Usuarios que buscan una tecla que no responde.
-   Entusiastas de teclados mecánicos.
-   Técnicos de soporte.
-   Desarrolladores que inspeccionan `KeyboardEvent`.

### Casos de uso

1.  El usuario abre KEY//TEST y empieza a presionar teclas.
2.  La tecla correspondiente se ilumina mientras está presionada.
3.  Al liberarla, queda marcada como probada.
4.  El contador y el porcentaje de cobertura se actualizan.
5.  El usuario consulta el monitor de eventos para ver `code`, `key`,
    `location` y `repeat`.
6.  El usuario cambia el layout si la detección automática no es
    concluyente.
7.  El usuario abre el selector WebHID, concede permiso y consulta los
    dispositivos compatibles que el navegador permita enumerar.
8.  El usuario reinicia la sesión y comienza una prueba nueva.

------------------------------------------------------------------------

## 4. Alcance funcional

### 4.1 Captura estándar de teclado

Usar `keydown` y `keyup` del navegador.

Datos por evento:

-   `code`: identificador de la posición física según el estándar del
    navegador.
-   `key`: valor interpretado de la tecla.
-   `location`: ubicación para teclas duplicadas.
-   `repeat`: indica repetición automática.
-   `timestamp`: momento de recepción.
-   `type`: `keydown` o `keyup`.

Reglas:

-   Usar `code` como clave principal para mapear la posición física.
-   Usar `key` como dato informativo, no como identificador estable de
    posición.
-   Ignorar eventos de composición cuando corresponda (`isComposing`).
-   No aplicar `preventDefault()` globalmente.
-   No asumir que el navegador recibe eventos de todos los teclados
    conectados de forma separada.
-   Mostrar que la fuente de captura es `Browser Input`.

### 4.2 Estado de teclas

Cada tecla representada puede tener estos estados:

  -----------------------------------------------------------------------
  Estado                              Significado
  ----------------------------------- -----------------------------------
  `idle`                              Aún no se ha detectado durante la
                                      sesión

  `pressed`                           Actualmente presionada

  `tested`                            Se detectó y posteriormente se
                                      liberó

  `unavailable`                       La tecla no forma parte del layout
                                      seleccionado o no puede
                                      representarse
  -----------------------------------------------------------------------

No declarar automáticamente una tecla como defectuosa. La ausencia de un
evento no demuestra por sí sola un fallo físico. Si se incorpora una
función para marcar una tecla como defectuosa, será una anotación manual
del usuario y deberá distinguirse de un diagnóstico automático.

### 4.3 Estadísticas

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

### 4.4 Monitor de eventos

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

### 4.5 Reinicio

El control de reinicio debe:

-   Limpiar teclas probadas.
-   Limpiar teclas actualmente presionadas.
-   Limpiar el monitor de eventos.
-   Reiniciar estadísticas.
-   Mantener la configuración de layout y preferencias visuales.

Solicitar confirmación solo si posteriormente se añade un historial que
pueda perderse.

------------------------------------------------------------------------

## 5. Detección de dispositivos: capacidades y límites

Esta parte debe implementarse con expectativas realistas.

### 5.1 Modo estándar

La API `KeyboardEvent` detecta eventos que llegan al documento. No
expone un identificador fiable del teclado físico que originó cada
evento.

Consecuencia: con dos teclados conectados, el navegador normalmente no
permite atribuir cada pulsación a uno u otro mediante esta API. El
selector de dispositivos no debe simular una capacidad que no existe.

### 5.2 WebHID

WebHID será complementario, no el motor principal de captura de teclas.

Puede permitir:

-   Solicitar acceso a dispositivos HID compatibles.
-   Enumerar dispositivos autorizados mediante la API.
-   Consultar información expuesta por el dispositivo, como fabricante,
    producto y colecciones, cuando esté disponible.
-   Abrir y cerrar conexiones autorizadas.

Limitaciones:

-   Requiere navegador compatible y contexto seguro.
-   Requiere permiso explícito del usuario.
-   Algunos dispositivos o colecciones están restringidos por el
    navegador.
-   No garantiza acceso a los reportes de teclas de un teclado HID
    convencional.
-   No garantiza que todos los teclados aparezcan o puedan utilizarse.

La interfaz debe distinguir claramente entre: - Dispositivo detectado
por WebHID. - Dispositivo autorizado. - Dispositivo abierto. -
Dispositivo compatible con la operación que se intenta realizar.

No presentar un dispositivo como fuente activa de pulsaciones hasta
haber validado que realmente se reciben reportes utilizables.

### 5.3 Puente nativo futuro

Para seleccionar y capturar eventos de teclados físicos individualmente
puede ser necesario un servicio local o aplicación nativa con APIs del
sistema operativo.

Esta fase debe investigarse por separado: - Windows: APIs de entrada de
bajo nivel y mecanismos soportados para identificar dispositivos. -
Linux: interfaces de entrada del sistema, permisos y diferencias entre
distribuciones. - macOS: APIs de entrada y permisos de accesibilidad
correspondientes.

El puente nativo tendrá que definir un protocolo local seguro entre la
aplicación web y el servicio. No se debe asumir que una solución única
funcionará igual en los tres sistemas operativos.

------------------------------------------------------------------------

## 6. Detección y selección de layouts

### Layouts iniciales

1.  ANSI 104: primer layout de implementación.
2.  ISO 105: segundo layout.
3.  Otros layouts: backlog, según demanda y disponibilidad de
    configuraciones.

### Estrategia de resolución

1.  Consultar `navigator.keyboard.getLayoutMap()` cuando exista y el
    navegador lo permita.
2.  Utilizar la información obtenida para mostrar leyendas cuando sea
    posible.
3.  No inferir la geometría física exclusivamente por idioma o leyendas.
4.  Si no se puede determinar el layout físico, mostrar un selector
    manual.
5.  Permitir cambiar el layout sin perder la sesión, pero advertir que
    las estadísticas pueden recalcularse sobre el nuevo conjunto de
    teclas.

Separar dos conceptos:

-   **Geometría física:** ANSI, ISO y variantes.
-   **Mapa lingüístico:** US, ES y otros mapas de caracteres.

La API de layout puede ayudar a obtener etiquetas, pero no garantiza
identificar la geometría física del teclado.

------------------------------------------------------------------------

## 7. Arquitectura propuesta

### Stack

  Área                 Tecnología
  -------------------- ---------------------------------------
  UI                   React
  Lenguaje             TypeScript
  Desarrollo y build   Vite
  Estilos              CSS personalizado
  Iconos               Lucide React
  Captura estándar     KeyboardEvent API
  Layout               Keyboard Map API, con fallback manual
  Dispositivos         WebHID API
  Preferencias         LocalStorage
  Backend              No requerido para el MVP

Usar una versión estable y compatible de React y Vite al iniciar el
repositorio. Registrar versiones exactas en el lockfile.

### Estructura de carpetas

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

### Responsabilidades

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

------------------------------------------------------------------------

## 8. Modelo de datos TypeScript

### Tecla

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

### Evento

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

### Layout

``` ts
export type PhysicalLayout = "ansi-104" | "iso-105";

export interface KeyboardLayout {
  id: PhysicalLayout;
  name: string;
  totalKeys: number;
  keys: KeyboardKeyDefinition[];
}
```

### Estadísticas

``` ts
export interface KeyboardStats {
  totalKeys: number;
  testedKeys: number;
  pressedKeys: number;
  coverage: number;
}
```

------------------------------------------------------------------------

## 9. Diseño de interacción

### Pantalla principal

Orden recomendado:

1.  Header con marca y estado de la aplicación.
2.  Título y descripción breve.
3.  Panel de dispositivo y selector de layout.
4.  Indicadores de estadísticas.
5.  Teclado completo.
6.  Leyenda de estados.
7.  Monitor de eventos, contraíble.
8.  Acciones de reinicio y ayuda.

### Comportamiento

-   `keydown`: marcar la tecla como presionada.
-   `keyup`: liberar la tecla y marcarla como probada.
-   `blur`: limpiar estados visuales presionados para evitar teclas
    atascadas en pantalla.
-   `visibilitychange`: recuperar un estado visual seguro cuando se
    vuelve a la pestaña.
-   `reset`: limpiar la sesión de prueba.
-   Cambio de layout: recalcular el conjunto de teclas y estadísticas.
-   WebHID: solicitar permisos solo después de una acción explícita del
    usuario.

------------------------------------------------------------------------

## 10. Plan de desarrollo por fases

### Fase 0 --- Preparación

-   Crear repositorio.
-   Inicializar React, TypeScript y Vite.
-   Configurar linting y formato.
-   Crear estructura base.
-   Incorporar tokens visuales.
-   Definir convenciones de nombres y componentes.

**Entregable:** aplicación ejecutable con estructura limpia.

### Fase 1 --- Motor de captura

-   Implementar `useKeyboard`.
-   Capturar `keydown` y `keyup`.
-   Mantener un conjunto de teclas presionadas.
-   Mantener un conjunto de teclas probadas.
-   Gestionar `blur` y cambios de visibilidad.
-   Implementar reinicio.
-   Probar teclas duplicadas y eventos repetidos.

**Entregable:** motor de captura independiente de la UI.

### Fase 2 --- Configuración de teclado

-   Definir ANSI 104.
-   Crear el renderer basado en configuración.
-   Mapear `KeyboardEvent.code`.
-   Soportar teclas de diferente ancho.
-   Diferenciar teclas duplicadas mediante `code` y `location`.
-   Añadir ISO 105.
-   Añadir selección manual.

**Entregable:** teclado completo y reutilizable.

### Fase 3 --- Dashboard e interacción

-   Crear header.
-   Crear selector de layout.
-   Crear estadísticas.
-   Crear leyenda.
-   Crear monitor de eventos.
-   Conectar estados del motor con el teclado visual.
-   Implementar animaciones de pulsación.

**Entregable:** MVP funcional con identidad visual completa.

### Fase 4 --- WebHID

-   Detectar disponibilidad de `navigator.hid`.
-   Implementar solicitud de dispositivos.
-   Enumerar dispositivos autorizados.
-   Mostrar fabricante, producto y estado cuando estén disponibles.
-   Implementar apertura y cierre seguro.
-   Manejar permisos denegados y desconexiones.
-   Investigar compatibilidad de los reportes de teclado.
-   No habilitar selección individual de entrada hasta validar la
    captura real.

**Entregable:** panel WebHID honesto y funcional para dispositivos
compatibles.

### Fase 5 --- Calidad y publicación

-   Pruebas unitarias del mapeo y estadísticas.
-   Pruebas de integración de eventos.
-   Pruebas manuales en Chrome y Edge.
-   Verificar fallback en navegadores sin WebHID.
-   Comprobar responsive.
-   Revisar accesibilidad y contraste.
-   Configurar build de producción.
-   Publicar mediante HTTPS.

**Entregable:** primera versión pública estable.

### Fase 6 --- Investigación de captura por dispositivo

-   Investigar APIs nativas por sistema operativo.
-   Prototipar identificación de dispositivos.
-   Probar captura individual.
-   Diseñar protocolo local seguro.
-   Definir instalador y distribución.
-   Integrar el puente con la web.

**Entregable:** propuesta técnica validada para una versión híbrida.

------------------------------------------------------------------------

## 11. Criterios de aceptación del MVP

### Captura

-   [ ] Detecta `keydown`.
-   [ ] Detecta `keyup`.
-   [ ] Usa `code` para identificar posiciones.
-   [ ] Distingue teclas izquierda/derecha cuando corresponda.
-   [ ] No duplica el conteo por `repeat`.
-   [ ] Recupera un estado visual seguro al perder foco.
-   [ ] No intercepta indiscriminadamente atajos del navegador.

### Layout

-   [ ] ANSI 104 completo.
-   [ ] ISO 105 completo.
-   [ ] Selector manual.
-   [ ] Leyendas adaptables cuando exista información del layout.
-   [ ] Geometría física independiente del idioma.

### Interfaz

-   [ ] Estados visuales diferenciables.
-   [ ] Estadísticas coherentes.
-   [ ] Cobertura calculada sobre el layout activo.
-   [ ] Monitor de eventos.
-   [ ] Reinicio funcional.
-   [ ] Responsive.
-   [ ] Navegación y controles accesibles.

### WebHID

-   [ ] Detecta soporte de API.
-   [ ] Solicita permisos explícitamente.
-   [ ] Muestra dispositivos autorizados.
-   [ ] Gestiona errores y desconexiones.
-   [ ] No afirma capturar teclas si no recibe reportes utilizables.

------------------------------------------------------------------------

## 12. Estrategia de pruebas

### Pruebas unitarias

-   Normalización de eventos.
-   Mapeo `code` a definición de tecla.
-   Cálculo de cobertura.
-   Cambio de estados.
-   Reinicio de sesión.
-   Teclas duplicadas.
-   Distribuciones ANSI e ISO.

### Pruebas manuales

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

### Compatibilidad

Probar principalmente Chrome y Edge de escritorio para la fase WebHID.
El modo estándar debe probarse también en otros navegadores modernos.

------------------------------------------------------------------------

## 13. Riesgos y mitigaciones

  -----------------------------------------------------------------------
  Riesgo                              Mitigación
  ----------------------------------- -----------------------------------
  El navegador no identifica el       Explicar la limitación y reservar
  teclado de origen                   selección individual para el puente
                                      nativo

  WebHID bloquea colecciones de       Utilizarlo como complemento, no
  teclado                             como dependencia

  Layout automático ambiguo           Fallback manual

  Tecla queda visualmente presionada  Limpiar estado al perder foco y al
                                      volver a la pestaña

  Diferencias de layouts              Configuraciones independientes

  Atajos del navegador                No bloquear eventos globalmente

  Diferencias entre sistemas          Matriz de compatibilidad y pruebas
  operativos                          reales
  -----------------------------------------------------------------------

------------------------------------------------------------------------

## 14. Privacidad y seguridad

-   No enviar eventos de teclado a servidores.
-   No registrar texto escrito en formularios ajenos a la aplicación.
-   No solicitar permisos WebHID al cargar la página.
-   Mostrar qué permiso se solicita y por qué.
-   Cerrar conexiones HID al desmontar o abandonar el flujo
    correspondiente.
-   Mantener los datos de sesión en memoria.
-   Guardar únicamente preferencias no sensibles, si el usuario lo
    permite.
-   Utilizar HTTPS en producción.

------------------------------------------------------------------------

## 15. Definición de terminado

Una tarea se considera terminada cuando:

1.  Cumple sus criterios de aceptación.
2.  Está separada en la capa que le corresponde.
3.  No introduce dependencias innecesarias.
4.  Maneja errores y estados no compatibles.
5.  Tiene pruebas adecuadas.
6.  Respeta `DESIGN.md`.
7.  No presenta capacidades que el navegador realmente no ofrece.

------------------------------------------------------------------------

## 16. Referencias técnicas

-   [MDN ---
    KeyboardEvent](https://developer.mozilla.org/en-US/docs/Web/API/KeyboardEvent)
-   [MDN ---
    KeyboardEvent.code](https://developer.mozilla.org/en-US/docs/Web/API/KeyboardEvent/code)
-   [MDN --- Keyboard
    API](https://developer.mozilla.org/en-US/docs/Web/API/Keyboard)
-   [MDN ---
    KeyboardLayoutMap](https://developer.mozilla.org/en-US/docs/Web/API/KeyboardLayoutMap)
-   [MDN --- WebHID
    API](https://developer.mozilla.org/en-US/docs/Web/API/WebHID_API)
-   [Chrome for Developers ---
    WebHID](https://developer.chrome.com/docs/capabilities/hid)
-   [React](https://react.dev/)
-   [Vite](https://vite.dev/)
-   [TypeScript](https://www.typescriptlang.org/)

------------------------------------------------------------------------

## 17. Nota final

KEY//TEST debe construirse primero como una aplicación web de prueba de
teclado fiable. La detección estándar es la base; WebHID amplía la
información disponible cuando el hardware y el navegador lo permiten; la
selección y captura individual por teclado físico queda condicionada a
una futura integración nativa validada.

La prioridad es entregar una herramienta sencilla, rápida, precisa y
honesta sobre sus capacidades.
