# KEY//TEST --- Design System & UI Guidelines

> **Documento:** `DESIGN.md`\
> **Producto:** KEY//TEST\
> **Dirección visual:** Monochrome Brutalism + Electric Purple\
> **Versión:** 1.0\
> **Referencia:** imagen de interfaz APEX compartida durante la
> definición visual.

------------------------------------------------------------------------

## 1. Dirección de diseño

KEY//TEST debe sentirse como una herramienta técnica de diagnóstico, no
como un dashboard SaaS convencional.

La dirección visual combina:

-   Brutalismo digital.
-   Minimalismo monocromático.
-   Interfaces industriales.
-   Tipografía editorial y técnica.
-   Contraste alto.
-   Microinteracciones precisas.
-   Un único color de acento: **Electric Purple**.

La referencia visual principal utiliza superficies negras, grises
neutros, líneas finas, texto blanco y gris, y elementos activos muy
contenidos. Debemos conservar esa sobriedad.

### Palabras clave

`Industrial` · `Monochrome` · `Precise` · `Technical` · `Brutalist` ·
`Minimal` · `Dark`

### Lo que NO debe parecer

-   Un dashboard administrativo genérico.
-   Una interfaz gamer RGB.
-   Una consola futurista llena de neones.
-   Un producto con gradientes multicolor.
-   Una interfaz con tarjetas redondeadas en exceso.
-   Una landing page con efectos decorativos que distraigan del teclado.

------------------------------------------------------------------------

## 2. Paleta de colores

La interfaz utiliza una escala de negros, grises y blancos. Electric
Purple es el único color cromático de acento.

### 2.1 Tokens de color

  Token                       HEX         Uso
  --------------------------- ----------- ----------------------------
  `--color-background`        `#0A0A0A`   Fondo general
  `--color-sidebar`           `#0D0D0D`   Navegación o panel lateral
  `--color-panel`             `#111111`   Paneles principales
  `--color-surface`           `#191919`   Superficies elevadas
  `--color-key`               `#242424`   Teclas sin probar
  `--color-border`            `#383838`   Bordes y separadores
  `--color-muted`             `#777777`   Texto secundario
  `--color-secondary`         `#AAAAAA`   Texto de apoyo e iconos
  `--color-text`              `#F2F2F2`   Texto principal
  `--color-accent`            `#A855F7`   Acento único
  `--color-accent-hover`      `#B96AFF`   Hover del acento
  `--color-accent-contrast`   `#FFFFFF`   Texto sobre acento

### 2.2 Distribución visual

Como orientación:

-   90--95 % de la interfaz debe permanecer en escala monocromática.
-   5--10 % como máximo puede utilizar el acento, y normalmente será
    mucho menos.
-   Electric Purple debe tener significado funcional, no ser decoración
    permanente.

No añadir cian, verde, rojo, naranja ni otros colores cromáticos como
colores de estado. Los estados secundarios se resuelven con diferencias
de luminosidad, bordes, iconos y texto.

### 2.3 CSS tokens

``` css
:root {
  color-scheme: dark;

  /* Backgrounds */
  --color-background: #0A0A0A;
  --color-sidebar: #0D0D0D;
  --color-panel: #111111;
  --color-surface: #191919;

  /* Monochrome */
  --color-key: #242424;
  --color-border: #383838;
  --color-muted: #777777;
  --color-secondary: #AAAAAA;
  --color-text: #F2F2F2;

  /* Accent */
  --color-accent: #A855F7;
  --color-accent-hover: #B96AFF;
  --color-accent-contrast: #FFFFFF;

  /* Keyboard states */
  --key-idle-bg: #242424;
  --key-idle-border: #383838;
  --key-idle-text: #AAAAAA;

  --key-tested-bg: #383838;
  --key-tested-border: #555555;
  --key-tested-text: #F2F2F2;

  --key-pressed-bg: #A855F7;
  --key-pressed-border: #A855F7;
  --key-pressed-text: #FFFFFF;

  /* Effects */
  --accent-glow: 0 0 10px rgba(168, 85, 247, 0.25);

  /* Borders */
  --border-default: 1px solid var(--color-border);
  --border-subtle: 1px solid #242424;
}
```

------------------------------------------------------------------------

## 3. Tipografía

La tipografía debe reforzar la estética industrial sin sacrificar
legibilidad.

### Familias recomendadas

-   **Titulares:** Space Grotesk o una sans-serif geométrica similar.
-   **Interfaz y cuerpo:** Inter.
-   **Datos técnicos y teclas:** JetBrains Mono.

Utilizar fuentes locales o una estrategia de carga que no bloquee el
contenido. Definir fallbacks del sistema.

### Jerarquía

  Elemento              Tratamiento
  --------------------- ---------------------------------------
  Marca                 Sans geométrica, peso 700
  H1                    32--48 px, peso 600--700
  H2                    20--24 px, peso 600
  Títulos de panel      11--13 px, uppercase, tracking amplio
  Texto principal       14--16 px
  Texto secundario      12--14 px
  Etiquetas de teclas   11--13 px, monoespaciada
  Datos técnicos        12--13 px, monoespaciada

### Reglas

-   Usar mayúsculas en etiquetas técnicas y encabezados pequeños.
-   No convertir todos los textos en mayúsculas.
-   Evitar pesos ultraligeros para información importante.
-   Utilizar `font-variant-numeric: tabular-nums` en contadores.
-   Reservar la tipografía monoespaciada para datos, teclas y eventos.

------------------------------------------------------------------------

## 4. Geometría y superficies

### Bordes

-   Preferir esquinas rectas o radios pequeños.
-   Radio estándar: 2--4 px.
-   Evitar tarjetas tipo píldora.
-   Utilizar líneas finas para separar secciones.
-   Los controles activos pueden tener esquinas rectas y un borde más
    visible.

### Profundidad

La interfaz debe apoyarse más en diferencias de superficie y bordes que
en sombras.

-   Fondo: `#0A0A0A`.
-   Panel: `#111111`.
-   Superficie elevada: `#191919`.
-   Tecla: `#242424`.
-   Borde: `#383838`.

Evitar sombras grandes, blur decorativo y glassmorphism.

### Espaciado

Utilizar una escala consistente basada en múltiplos de 4 px:

`4 / 8 / 12 / 16 / 20 / 24 / 32 / 40 / 48 / 64`

Los paneles deben respirar, pero la matriz del teclado debe conservar
una composición compacta.

------------------------------------------------------------------------

## 5. Composición de la pantalla principal

La pantalla principal debe priorizar el teclado.

### Orden recomendado

1.  Header de aplicación.
2.  Identidad y estado general.
3.  Selector de dispositivo y layout.
4.  Estadísticas de la sesión.
5.  Matriz de teclado.
6.  Leyenda de estados.
7.  Monitor de eventos.
8.  Acciones secundarias.

### Header

Debe ser compacto.

Elementos:

-   Marca `KEY//TEST`.
-   Indicador discreto del estado de la aplicación.
-   Acceso a información o configuración si realmente es necesario.

No incorporar navegación extensa en el MVP.

### Título principal

Ejemplo de dirección:

``` text
KEYBOARD DIAGNOSTICS
INPUT TEST.
```

El título puede tener un tratamiento editorial fuerte, pero no debe
competir con la matriz.

### Estadísticas

Mostrar tres o cuatro valores:

-   Total de teclas.
-   Teclas probadas.
-   Teclas presionadas.
-   Cobertura.

Usar números grandes, etiquetas pequeñas y separadores sutiles. No
convertir cada métrica en una tarjeta de colores.

### Selector de dispositivo

Mostrar claramente:

-   Fuente actual.
-   Estado de compatibilidad.
-   Nombre del dispositivo, si está realmente disponible.
-   Acción de solicitar dispositivos WebHID.

No mostrar una lista ficticia de teclados conectados. El modo estándar
debe identificarse como `Browser Input`.

### Selector de layout

Permitir elegir:

-   Auto.
-   ANSI 104.
-   ISO 105.

Si Auto no puede determinar la geometría, indicar que se necesita
selección manual.

------------------------------------------------------------------------

## 6. Diseño de la matriz de teclado

La matriz es el elemento central de la aplicación y debe recibir la
mayor atención visual.

### Requisitos

-   Teclado completo, incluyendo fila de funciones.
-   Bloque alfanumérico.
-   Teclas modificadoras.
-   Flechas.
-   Bloque de navegación.
-   Teclado numérico.
-   Variantes de tamaño y posición.
-   ANSI 104 como primera implementación.
-   ISO 105 como segundo layout.

### Estados de las teclas

  Estado        Fondo                           Borde       Texto
  ------------- ------------------------------- ----------- -----------
  Idle          `#242424`                       `#383838`   `#AAAAAA`
  Tested        `#383838`                       `#555555`   `#F2F2F2`
  Pressed       `#A855F7`                       `#A855F7`   `#FFFFFF`
  Unavailable   Transparente o no renderizada   `#242424`   `#777777`

No usar color rojo para representar teclas defectuosas. Si se añade una
anotación manual de fallo, diferenciarla con icono, texto y patrón
visual neutro.

### Comportamiento

-   Al recibir `keydown`, la tecla pasa a `pressed`.
-   Mientras se mantenga pulsada, permanece activa.
-   Al recibir `keyup`, pasa a `tested`.
-   Las teclas probadas conservan un estado visual sutil.
-   El reinicio devuelve todas las teclas a `idle`.

### Dimensiones

Las teclas deben mantener proporciones consistentes:

-   Tecla normal: unidad 1u.
-   Teclas especiales: ancho según configuración del layout.
-   Barra espaciadora: ancho proporcional.
-   Separación uniforme entre teclas.
-   No fijar el ancho de cada tecla mediante valores aislados en JSX.

El layout debe ser declarativo y cada tecla debe obtener sus dimensiones
desde su definición.

### Accesibilidad

-   Cada tecla debe tener un nombre accesible.
-   El estado no puede depender exclusivamente del color.
-   Mantener contraste suficiente.
-   El foco de teclado de los controles de la interfaz debe ser visible.
-   No confundir las teclas físicas que se están probando con controles
    interactivos HTML.

------------------------------------------------------------------------

## 7. Monitor de eventos

El monitor debe sentirse como un panel de inspección técnica, no como
una consola de terminal decorativa.

Campos:

-   Event.
-   Code.
-   Key.
-   Location.
-   Repeat.
-   Timestamp.

Ejemplo:

``` text
EVENT       keydown
CODE        KeyA
KEY         a
LOCATION    STANDARD
REPEAT      false
SOURCE      Browser Input
```

### Comportamiento

-   Actualización en tiempo real.
-   Mostrar el evento más reciente primero.
-   Historial limitado.
-   Opción para contraer el panel.
-   Texto monoespaciado.
-   Divisiones horizontales discretas.

No incluir logs extensos por defecto.

------------------------------------------------------------------------

## 8. Iconografía

Utilizar Lucide React.

Estilo:

-   Trazo fino o regular.
-   Tamaño consistente.
-   Sin iconos multicolor.
-   Color secundario por defecto.
-   Electric Purple solo para acciones o estados activos.

Evitar iconos decorativos que no comuniquen una acción o estado.

------------------------------------------------------------------------

## 9. Botones y controles

### Botón primario

-   Fondo Electric Purple.
-   Texto blanco.
-   Bordes rectos.
-   Hover ligeramente más claro.
-   Sin gradiente.

Reservarlo para acciones importantes y puntuales, como solicitar acceso
a dispositivos compatibles.

### Botón secundario

-   Fondo transparente o `#191919`.
-   Borde `#383838`.
-   Texto `#F2F2F2`.
-   Hover con superficie `#242424`.

### Botón de icono

-   Fondo transparente.
-   Icono gris claro.
-   Área interactiva suficiente.
-   Foco visible.

### Selectores

-   Fondo oscuro.
-   Borde fino.
-   Texto claro.
-   Indicador de apertura discreto.
-   Opción seleccionada identificable sin depender exclusivamente del
    morado.

------------------------------------------------------------------------

## 10. Movimiento y microinteracciones

Las animaciones deben comunicar cambios reales de estado.

### Pulsación de tecla

-   Transición de fondo y borde entre 60 y 100 ms.
-   Cambio inmediato a Electric Purple.
-   Posible glow muy sutil.
-   Sin rebotes ni escalados exagerados.

### Liberación

-   Transición rápida al estado `tested`.
-   No mantener un resplandor morado después de liberar la tecla.

### Controles

-   Hover de 100--160 ms.
-   Focus claramente visible.
-   Evitar transiciones que retrasen una acción.

### Accesibilidad de movimiento

Respetar `prefers-reduced-motion: reduce`.

------------------------------------------------------------------------

## 11. Responsive design

### Desktop

-   Matriz completa centrada.
-   Estadísticas en una fila.
-   Monitor de eventos debajo o en un panel lateral.
-   Selector de dispositivo visible.

### Tablet

-   Reducir espacios y tamaño de teclas proporcionalmente.
-   Mantener legibles las etiquetas.
-   Permitir scroll horizontal del teclado si no cabe.

### Mobile

La experiencia móvil es secundaria porque el objetivo es probar un
teclado físico conectado al equipo.

-   Evitar comprimir la matriz hasta hacer ilegibles las teclas.
-   Permitir desplazamiento horizontal de la matriz.
-   Mantener accesibles las estadísticas y controles.
-   No ocultar información esencial.

No deformar la geometría del teclado para forzar que quepa en cualquier
ancho.

------------------------------------------------------------------------

## 12. Accesibilidad

-   Contraste de texto suficiente.
-   Estados visibles mediante color y otros indicadores.
-   Controles operables por teclado.
-   Foco visible.
-   Etiquetas accesibles para botones e iconos.
-   No bloquear atajos globales indiscriminadamente.
-   Respetar reducción de movimiento.
-   Mantener tamaño adecuado de las áreas interactivas.

------------------------------------------------------------------------

## 13. Reglas de implementación

1.  Todos los colores deben provenir de tokens CSS.
2.  No escribir colores arbitrarios directamente en componentes.
3.  No duplicar estilos de estados de teclas.
4.  La matriz debe renderizarse desde configuraciones de layout.
5.  Los componentes no deben escuchar eventos globales por separado.
6.  Los datos técnicos deben utilizar tipografía monoespaciada.
7.  No añadir librerías visuales grandes sin necesidad.
8.  No incorporar gradientes multicolor.
9.  No añadir un segundo color de acento.
10. La interfaz debe seguir funcionando aunque WebHID no esté
    disponible.

### Ejemplo de estado CSS

``` css
.keyboard-key {
  display: flex;
  align-items: center;
  justify-content: center;

  min-width: 0;
  background: var(--key-idle-bg);
  border: 1px solid var(--key-idle-border);
  color: var(--key-idle-text);

  transition:
    background-color 80ms ease,
    border-color 80ms ease,
    color 80ms ease;
}

.keyboard-key[data-state="tested"] {
  background: var(--key-tested-bg);
  border-color: var(--key-tested-border);
  color: var(--key-tested-text);
}

.keyboard-key[data-state="pressed"] {
  background: var(--key-pressed-bg);
  border-color: var(--key-pressed-border);
  color: var(--key-pressed-text);
  box-shadow: var(--accent-glow);
}

@media (prefers-reduced-motion: reduce) {
  .keyboard-key {
    transition: none;
  }
}
```

------------------------------------------------------------------------

## 14. Criterios de revisión visual

Antes de aprobar una pantalla o componente, comprobar:

-   ¿Predomina claramente el negro y la escala de grises?
-   ¿El morado se utiliza solo para destacar acciones o estados activos?
-   ¿La matriz del teclado es el foco principal?
-   ¿Los bordes y separadores son consistentes?
-   ¿La tipografía distingue datos técnicos y contenido normal?
-   ¿Hay elementos decorativos que no aportan información?
-   ¿Los estados son distinguibles sin depender únicamente del color?
-   ¿La interfaz conserva su legibilidad en diferentes resoluciones?
-   ¿Se respetan los tokens y las reglas de este documento?

------------------------------------------------------------------------

## 15. Referencia visual y criterio final

La imagen de referencia compartida por el usuario debe utilizarse como
orientación para:

-   Superficies casi negras.
-   Paneles ligeramente diferenciados.
-   Bordes grises discretos.
-   Texto blanco y gris.
-   Controles de selección sobrios.
-   Acentos cromáticos muy limitados.

La identidad final de KEY//TEST es:

**Monochrome Brutalism + Electric Purple**

La aplicación debe sentirse precisa, silenciosa y técnica. El morado
aparece cuando sucede algo importante: una tecla se presiona, una acción
está activa o un control necesita llamar la atención. El resto de la
interfaz permanece deliberadamente monocromático.
