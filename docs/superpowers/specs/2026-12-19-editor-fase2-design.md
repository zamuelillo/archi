# Arquitectura · Editor de diagramas, fase 2: edición de la disposición

Fecha: 2026-12-19 · Estado: aprobado por el usuario (opción B y diseño propuesto)
Parte de: `2026-12-19-modulo-arquitectura-design.md`, sección 7.3 («Fase 2 — Edición de la disposición»).

## 1. Intención

Que el equipo de arquitectos deje los diagramas NAF presentables para documentos y revisiones colocando las cajas a mano,
sin depender de la colocación automática, como harían en EA o Cameo. La fase 1 ya genera, navega y exporta las vistas.

## 2. Objetivos, no objetivos y anti-objetivos

**Objetivos**
- Arrastrar cajas (una o varias) y guardar su posición en la vista.
- Elementos sin posición colocados automáticamente sin mover los demás.
- «Recolocar» automático de la vista entera o de la selección.
- Selección múltiple, alinear, distribuir y rejilla magnética.
- Deshacer y rehacer los cambios de disposición.
- Líneas ortogonales que rodean las cajas en cualquier disposición (resuelve los defectos pendientes de rutas de la fase 1).

**No objetivos (fase 3 o más adelante)**
- Cambiar el tamaño de las cajas.
- Dibujar a mano la ruta de una línea o mover sus quiebros.
- Crear elementos o relaciones desde el lienzo (paleta, arrastrar entre cajas): es la fase 3.

**Anti-objetivos (sería un fracaso aunque funcione)**
- Que mover cajas quite la aprobación de una vista o bloquee a quien las movió para aprobarla.
- Que un arrastre pierda posiciones que otro compañero acaba de guardar en la misma vista.
- Que el sondeo de cambios ajenos redibuje el lienzo a mitad de un arrastre.
- Que el lienzo deje de ser fluido con una vista de 60 elementos.

## 3. Decisiones del usuario

- **Opción B: la disposición no es contenido revisable.** Mover cajas, recolocar, alinear o distribuir no cambia el estado
  de la vista (no la reabre ni quita el visto bueno) y no cuenta como «último en editarla» para la regla de no aprobar lo propio.
  Se aprueba qué elementos y relaciones hay, no dónde están. Coste asumido: el dibujo exportado puede diferir del revisado.
- El diseño propuesto en la conversación (apartado 5) se aprobó tal cual.

## 4. Enfoques considerados

| Enfoque | Qué supone | Elegido |
|---|---|---|
| **Editor propio sobre el lienzo actual** | Ampliar `lienzo.js` y `dibujo.js`; nuevo trazador de rutas puro | **Sí** (sigue la decisión de la fase 1: editor SVG propio, sin dependencias) |
| Librería de diagramas (JointJS, GoJS…) | Rehacer el dibujo encima de una librería | No: la CSP de Vértice no admite librerías externas y se decidió editor propio |
| Disposición solo automática con «pistas» (fijar orden, agrupar) | Menos trabajo | No: no da la libertad de EA/Cameo que se pidió |

## 5. Diseño

### 5.1 Qué ve y hace el usuario
- Quien puede editar (técnico, responsable, administrador) arrastra una caja, o varias seleccionadas. Selección múltiple con
  Mayús+clic o con un rectángulo arrastrado sobre el fondo con Mayús. Sin Mayús, arrastrar el fondo sigue desplazando el lienzo.
- Al soltar, las cajas se ajustan a una rejilla de 8 px (si la rejilla está activa) y la vista se guarda una sola vez.
- Durante el arrastre, las líneas de las cajas movidas se ven como provisionales (rectas); al soltar se trazan de verdad.
- Barra del lienzo (solo para quien edita): «Recolocar» (toda la vista o la selección), «Alinear» (izquierda, centro,
  derecha, arriba, abajo; con 2 o más cajas), «Distribuir» (horizontal, vertical; con 3 o más), interruptor «Rejilla»,
  y «Deshacer» / «Rehacer» (también Ctrl Z / Ctrl Y). Quien no edita solo desplaza, acerca y selecciona.
- Flechas del teclado mueven la selección 8 px (1 px con Alt), como un arrastre.

### 5.2 Posiciones
- `vista.posiciones[idElemento] = { x, y, ts }`: esquina superior izquierda en unidades del dibujo y la hora (ISO) en que se
  movió esa caja. El tamaño sigue siendo el fijo de la fase 1 (no se guarda `w`/`h`).
- Mientras una vista no tenga ninguna posición guardada, se dibuja con la colocación automática de la fase 1.
- **Primer movimiento en una vista**: se guardan las posiciones actuales de todas sus cajas junto con la movida, para que
  mover una no reordene las demás.
- **Elementos sin posición** (añadidos después): se colocan con la colocación automática entre ellos y el bloque resultante
  se pone debajo de las cajas ya colocadas, alineado a la izquierda, sin mover ninguna caja colocada. No se guarda su
  posición hasta que alguien los mueve o recoloca.
- Quitar un elemento de la vista quita su posición (como ya hace el borrado).

### 5.3 Aprobación (opción B)
- `posiciones` deja de contar como contenido revisable en `reabrirSiCambia`/`cambiaContenidoVista`.
- Los guardados de disposición no cambian `porUltimo` ni `estado` ni `vistoBueno`.
- Siguen subiendo el `rev` de la vista (detección de ediciones desfasadas de la fase 1).

### 5.4 Guardado y trabajo en equipo
- Un guardado de disposición escribe solo las posiciones de las cajas movidas sobre la versión actual de la vista.
- Si choca con otro cambio (conflicto del motor o `rev` desfasado), se relee la carpeta y se aplica de nuevo sobre la
  versión nueva, como ya hace añadir o quitar cajas; el conflicto resuelto así no se lista.
- Al fusionar (reintento o «Aplicar mi versión»), cada caja conserva la posición con el `ts` más reciente. Así se respeta
  lo que movió cada uno, y si dos movieron la misma caja gana el último.
- Mientras dura un arrastre no se redibuja por cambios ajenos; el redibujo pendiente se hace al soltar.

### 5.5 Deshacer y rehacer
- Con `motor/deshacer.js` (`crearDeshacer`), con `max = 20`.
- Un paso = un guardado de disposición: las cajas que cambió, cada una con su posición antes y después.
  Clave por caja (`<vista>/<elemento>`), de modo que deshacer no choca con cambios ajenos en otras cajas.
- Si alguna de esas cajas la movió otro después, `comprobar` lo detecta: se avisa y no se deshace nada.
- La pila es de la página y se vacía al cambiar de vista.

### 5.6 Recolocar, alinear y distribuir (lógica pura)
- **Recolocar vista**: la colocación automática de la fase 1 para todas las cajas; se guardan todas.
- **Recolocar selección**: colocación automática solo de las cajas seleccionadas (con las relaciones entre ellas), con el
  bloque puesto donde estaba la esquina superior izquierda de la selección; las demás no se mueven.
- **Alinear**: por el borde o el centro de la caja extrema (izquierda: la x mínima; centro: el centro del conjunto…).
- **Distribuir**: deja fijas las dos cajas extremas y reparte las demás con el mismo hueco entre ellas.
- Ninguna operación deja dos cajas solapadas sin avisar: si el resultado solapa, se aplica igual (es lo que se pidió) y el
  usuario puede deshacer.

### 5.7 Rutas de las líneas (lógica pura)
- Nuevo trazador para cualquier disposición: rutas ortogonales que no atraviesan ninguna caja distinta de sus extremos,
  salen por el lado de la caja de origen que mira al destino y llegan por el lado del destino que mira al origen.
- Búsqueda en una rejilla gruesa (p. ej. 8 px) con coste por longitud y penalización por quiebro, determinista.
- Relación de un elemento consigo mismo: bucle en la esquina superior derecha de su caja.
- Varias líneas entre las mismas dos cajas se separan para que no se superpongan.
- Se usa también para la colocación automática (sustituye a la ruta de 4 puntos de la fase 1).
- Si no encuentra ruta (caja encerrada), cae a la ruta ortogonal simple de la fase 1, sin colgarse.
- Debe trazar las rutas de una vista de 60 cajas y 90 líneas en menos de 300 ms en un portátil normal.

### 5.8 Exportación
- SVG, PNG y el dibujo del Markdown del proyecto usan las posiciones guardadas. El Mermaid del Markdown no cambia.

## 6. Restricciones
- Sin librerías externas (CSP de Vértice). No se tocan los ficheros copiados del motor ni de Requisitos.
- Lógica de colocación, rutas, alinear/distribuir y fusión: pura y probada con `node --test`.
- Interacción en el navegador probada con Playwright (como la fase 1).
- Textos de interfaz en español; nombres de vistas NAF en inglés como en la fase 1.

## 7. Lo que queda al criterio del constructor
- Cómo repartir el código entre `lienzo.js`, `dibujo.js` y ficheros nuevos (p. ej. `rutas.js`, `edicion.js`), y si se
  divide `app.js` (pendiente de la fase 1) al añadir la barra.
- El algoritmo concreto del trazador, mientras cumpla 5.7.
- El aspecto de la barra y del rectángulo de selección, siguiendo el estilo de la fase 1.

## 8. Decisiones mías dentro del diseño aprobado (para revisar)
- Rejilla de 8 px, activa por defecto; flechas del teclado 8 px (Alt: 1 px).
- `ts` por caja para fusionar posiciones (gana la más reciente por caja).
- Primer movimiento fija la disposición de toda la vista.
- Elementos nuevos sin posición: bloque automático debajo de lo colocado, sin guardar hasta moverlos.
- Deshacer de 20 pasos, por caja, solo de disposición (los cambios de contenido siguen sin deshacer).
- Selección por rectángulo con Mayús+arrastre, para no quitar el desplazamiento con arrastre del fondo.
