# Arquitectura — Editor fase 2 (edición de la disposición) — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Que en el lienzo de Arquitectura quien edita pueda arrastrar cajas (una o varias), recolocar, alinear, distribuir y deshacer, con las posiciones guardadas en la vista y líneas ortogonales que rodean las cajas.

**Architecture:** La lógica nueva es pura y sin DOM: trazador de rutas (`js/rutas.js`), colocación con posiciones guardadas y recolocación de una selección (`js/disposicion.js`), alinear/distribuir/rejilla (`js/edicion.js`) y fusión de posiciones (`js/modelo.js`). El almacén añade un guardado de disposición que no toca la aprobación y se reintenta solo ante conflictos. El lienzo añade arrastre, selección múltiple y teclado; la página añade la barra y la pila de deshacer de `motor/deshacer.js`.

**Tech Stack:** JavaScript ES modules sin dependencias, SVG, `node --test`, Playwright 1.63.0 global (solo pruebas).

**Spec:** `docs/superpowers/specs/2026-12-19-editor-fase2-design.md` (y su padre `docs/superpowers/specs/2026-12-19-modulo-arquitectura-design.md`, sección 7.3).

## Global Constraints

- No se modifican `app/motor/`, `app/vendor/`, las páginas del motor ni `app/modulos/requisitos/` (copias de Modular 2.0.54). Lo que haga falta en ellos se apunta en `MOTOR-ORIGEN.md`, «Cambios pendientes para Modular».
- Ninguna librería ni conexión externa (CSP de Vértice).
- Opción B del usuario: la disposición (`posiciones`) **no** es contenido revisable. Mover, recolocar, alinear o distribuir no cambia `estado`, `vistoBueno` ni `porUltimo`; sí sube `rev`.
- `vista.posiciones[idElemento] = { x, y, ts }`: esquina superior izquierda en unidades del dibujo (enteros), `ts` ISO de cuándo se movió. Tamaño de caja fijo: 180 × 64 (`MEDIDA_POR_DEFECTO` de `disposicion.js`).
- Rejilla de 8 px, activa por defecto; flechas mueven 8 px (Alt: 1 px). Deshacer: `crearDeshacer` con `max = 20`, claves por caja `<idVista>/<idElemento>`.
- Solo quien puede editar (roles `tec`, `resp`, `admin`) arrastra, usa la barra o deshace; el resto solo desplaza, acerca y selecciona.
- Textos de interfaz en español; todo texto del modelo se escapa (como en la fase 1).
- Rutas: ortogonales, no atraviesan cajas que no sean sus extremos, deterministas; 60 cajas y 90 líneas en < 300 ms en un portátil normal.

## Review Focus

1. **Llega un cambio ajeno (sondeo) a mitad de un arrastre** → el lienzo no se redibuja hasta soltar; al soltar se guardan mis cajas sobre la versión nueva y se conserva lo que movió el otro (Task 1, Task 6).
2. **Caja arrastrada a coordenadas negativas o muy lejos** → el dibujo crece para incluirla, en pantalla y en SVG/PNG (Task 3, Task 4).
3. **Deshacer después de que un compañero movió la misma caja** → avisa y no cambia nada; si movió otra caja de la vista, sí deshace (Task 6).
4. **Deshacer el movimiento de una caja que ya se quitó de la vista** → no la vuelve a meter en la vista ni falla; avisa (Task 6).
5. **El responsable mueve cajas de una vista en revisión que editó otro** → puede seguir aprobándola (mover no le hace «último en editarla»); y mover cajas de una vista aprobada la deja «Aprobado» (Task 1, Task 6).

---

### Task 1: Posiciones como disposición: fusión por caja y guardado que no toca la aprobación

**Files:**
- Modify: `app/modulos/arquitectura/js/modelo.js`, `app/modulos/arquitectura/js/almacen.js`
- Test: `tests/arquitectura/modelo.test.mjs`, `tests/arquitectura/concurrencia.test.mjs`

**Interfaces:**
- Produces:
  - `fusionarPosiciones(actuales: Object, mias: Object) → Object` (modelo.js): por id, gana la de `ts` mayor (empate: la mía); ids solo en una de las dos se conservan.
  - `fusionarVista(actual, mia, existe)` usa `fusionarPosiciones` en lugar de «mis posiciones pisan».
  - `cambiaContenidoVista` / `reabrirSiCambia`: `posiciones` ya no cuenta.
  - `almacen.moverCajas(vistaId: string, posiciones: { [id]: {x, y, ts} }) → Promise<Vista>`: escribe esas posiciones sobre la versión actual de la vista (`fusionarPosiciones`), ignora ids que no están en `vista.elementos`, no toca `estado`/`vistoBueno`/`porUltimo`, sube `rev`. Si hay conflicto (motor o `rev`), sondea (`pollNow`) y reintenta hasta 3 veces; los conflictos de esos intentos **no** llegan a `alConflicto` y su registro en `conflictos/` se borra (mismo mecanismo que `creando`). Tras 3 fallos lanza el error de conflicto (con `conflicto: true`).

- [ ] **Step 1: Pruebas que fallan** (modelo.test.mjs):
  - `fusionarPosiciones`: `{A:{x:1,y:1,ts:'2026-01-02'}, B:{x:2,y:2,ts:'2026-01-01'}}` con `{A:{x:9,y:9,ts:'2026-01-01'}, B:{x:8,y:8,ts:'2026-01-03'}, C:{x:3,y:3,ts:'x'}}` → `A` x 1, `B` x 8, `C` presente.
  - `reabrirSiCambia(aprobada, {...aprobada, posiciones:{A:{x:5,y:5,ts:'t'}}})` deja `estado: 'Aprobado'` y el `vistoBueno`.
  - Adaptar la prueba existente de `fusionarVista` (posiciones) al criterio por `ts`.
- [ ] **Step 2: Pruebas que fallan** (concurrencia.test.mjs):
  - `moverCajas` en una vista «Aprobado» con `porUltimo: 'A'` llamado por B: estado y `porUltimo` intactos, `rev` sube, posición guardada.
  - A y B mueven cajas distintas de la misma vista sin sondear entre medias: al final están las dos posiciones y ningún `alConflicto`.
  - `moverCajas` con un id que no está en la vista: no se guarda.
- [ ] **Step 3:** Ejecutar `node --test tests/arquitectura/modelo.test.mjs tests/arquitectura/concurrencia.test.mjs` → FAIL.
- [ ] **Step 4:** Implementar en modelo.js y almacen.js según Interfaces.
- [ ] **Step 5:** `npm run pruebas` → todo PASS.
- [ ] **Step 6:** Commit `Arquitectura: posiciones como disposición (fusión por caja, guardado sin tocar la aprobación)`.

### Task 2: Trazador de rutas ortogonales

**Files:**
- Create: `app/modulos/arquitectura/js/rutas.js`
- Test: `tests/arquitectura/rutas.test.mjs`

**Interfaces:**
- Produces: `trazarRutas({ cajas: Map<id,{x,y,w,h}>, aristas: [{id, de, a}], paso = 8 }) → [{ id, de, a, puntos: [{x,y}] }]` en el orden de `aristas`. Aristas con un extremo sin caja se descartan.

Reglas (spec 5.7): ortogonal; no cruza el interior de ninguna caja que no sea su origen o destino; sale por el lado del origen que mira al destino y llega por el lado del destino que mira al origen (el lado se elige por la mayor diferencia de centros: horizontal → izquierda/derecha, vertical → arriba/abajo); el primer punto está sobre el borde del origen y el último sobre el borde del destino; lazo `de === a`: bucle por la esquina superior derecha, fuera de la caja; varias aristas entre las mismas dos cajas salen y llegan por puntos distintos del lado (separados ≥ `paso`); determinista; si no hay camino, ruta ortogonal simple de 4 puntos (la `rutear` actual) sin colgarse. Enfoque: búsqueda A* en una rejilla de `paso` px sobre el rectángulo envolvente ampliado 2 pasos, con coste = longitud + penalización por quiebro, cajas (salvo extremos) como celdas bloqueadas con un margen de 1 paso; simplificar puntos colineales.

- [ ] **Step 1: Pruebas que fallan** (rutas.test.mjs), con un ayudante `cruzaCaja(puntos, caja)` que comprueba si algún segmento entra en el interior de la caja:
  - Dos cajas en horizontal (A en x 0, B en x 400, misma y): la ruta empieza en el borde derecho de A y acaba en el izquierdo de B; todos los segmentos horizontales o verticales.
  - Una caja C entre A y B: la ruta no cruza C.
  - Lazo A→A: primer y último punto en el borde de A, ningún segmento dentro de A, algún punto a la derecha y por encima de A.
  - Dos aristas A→B: los primeros puntos difieren.
  - Arista hacia un id sin caja: no aparece en el resultado.
  - A encerrada por cuatro cajas pegadas: devuelve una ruta (fallback) sin lanzar.
  - Determinismo: dos llamadas iguales dan JSON idéntico.
  - Rendimiento: 60 cajas en rejilla 10×6 (separación 80 px) y 90 aristas con semilla fija → todas sin cruzar cajas ajenas y en < 1000 ms en la prueba (el objetivo del spec, 300 ms, se mide a mano en el navegador en Task 7).
- [ ] **Step 2:** `node --test tests/arquitectura/rutas.test.mjs` → FAIL.
- [ ] **Step 3:** Implementar `trazarRutas` en `js/rutas.js` (exportar también `rutaSimple(o, d)` = la de 4 puntos, para el fallback y para Task 3).
- [ ] **Step 4:** `node --test tests/arquitectura/rutas.test.mjs` → PASS.
- [ ] **Step 5:** Commit `Arquitectura: trazador de rutas ortogonales que rodean las cajas`.

### Task 3: Colocación con posiciones guardadas, recolocar selección, alinear y distribuir

**Files:**
- Modify: `app/modulos/arquitectura/js/disposicion.js`
- Create: `app/modulos/arquitectura/js/edicion.js`
- Test: `tests/arquitectura/disposicion.test.mjs`, `tests/arquitectura/edicion.test.mjs`

**Interfaces:**
- Consumes: `trazarRutas`, `rutaSimple` (Task 2).
- Produces:
  - `disponer(...)` igual que hoy pero con rutas de `trazarRutas` (la prueba «aristas de 4 puntos» pasa a comprobar rutas ortogonales con extremos en los bordes).
  - `colocarVista({ nodos, aristas, modo, posiciones = {}, medida }) → { nodos: Map, aristas, minX, minY, ancho, alto }`: sin ninguna posición = `disponer`. Con posiciones: las cajas con posición van en ella; las demás se disponen entre sí con `disponer` (su `modo`) y el bloque se pone con su esquina en `(minX de las colocadas, maxY de las colocadas + sepY)`; rutas con `trazarRutas` sobre todas. `minX/minY` (pueden ser negativos) y `ancho/alto` describen el rectángulo que lo contiene todo.
  - `recolocarSeleccion({ nodos, aristas, modo, cajas: Map, seleccion: [id] }) → { [id]: {x, y} }`: `disponer` solo con los seleccionados y sus aristas entre ellos, desplazado a la esquina superior izquierda que tenía la selección.
  - edicion.js: `ajustarARejilla(v, paso = 8) → number`; `alinear(cajas: Map, ids, modo: 'izquierda'|'centro'|'derecha'|'arriba'|'medio'|'abajo') → { [id]: {x, y} }`; `distribuir(cajas: Map, ids, eje: 'horizontal'|'vertical') → { [id]: {x, y} }` (deja fijas las dos extremas por su centro y reparte las demás con huecos iguales entre bordes); `moverSeleccion(cajas: Map, ids, dx, dy, rejilla: boolean) → { [id]: {x, y} }` (desplaza y, con rejilla, ajusta la esquina de cada caja). Ninguna devuelve ids que no estén en `cajas`.

- [ ] **Step 1: Pruebas que fallan** (disposicion.test.mjs):
  - `colocarVista` sin posiciones = mismas cajas que `disponer`.
  - Con posiciones de A y B y C sin posición: A y B donde se dijo; C por debajo de max(y+h) de A y B; nada solapa.
  - Posición negativa (`x: -300`): `minX` ≤ -300 y `ancho` la incluye.
  - `recolocarSeleccion` de [B, C] (relación B→C) con A fuera: solo devuelve B y C; su esquina superior izquierda conjunta es la que tenían.
- [ ] **Step 2: Pruebas que fallan** (edicion.test.mjs): `ajustarARejilla(13) === 16`, `ajustarARejilla(-3) === 0`; `alinear` izquierda → todas con la x mínima, centro → mismo centro horizontal; `distribuir` horizontal de 3 cajas con x 0, 50, 400 → la del medio queda con huecos iguales; `moverSeleccion` con rejilla redondea; ids desconocidos ignorados.
- [ ] **Step 3:** Ejecutar ambas → FAIL.
- [ ] **Step 4:** Implementar.
- [ ] **Step 5:** `npm run pruebas` → PASS (incluida la adaptación de la prueba de 4 puntos y las de orden/determinismo existentes).
- [ ] **Step 6:** Commit `Arquitectura: colocación con posiciones guardadas, recolocar, alinear y distribuir`.

### Task 4: Dibujo con posiciones y rutas nuevas

**Files:**
- Modify: `app/modulos/arquitectura/js/dibujo.js`
- Test: `tests/e2e/arquitectura.test.mjs`

**Interfaces:**
- Consumes: `colocarVista` (Task 3).
- Produces: `dibujarVista(M, vistaId, { colorPor, marcas })` usa `colocarVista` con `vista.posiciones`; el `viewBox` cubre `minX..minX+ancho` y `minY..minY+alto` más el margen (el `mundo` se traslada por `MARGEN - minX`, `MARGEN - minY`); cada `g.caja` lleva `data-x`, `data-y` (posición en unidades del modelo) y cada `path.arista` `data-de` / `data-a` (ids reales) para la vista previa del arrastre. El SVG exportado (SVG, PNG) es este mismo, así que refleja las posiciones.

- [ ] **Step 1: Pruebas e2e que fallan:**
  - Guardar (por `window.__arq.almacen.moverCajas`) la posición de una capacidad en `x: -400, y: 600`: tras `redibujar`, su `g` tiene `data-x="-400"` y el `viewBox` la contiene entera; el SVG de `dibujarVista` exportado también.
  - En una C1 con un elemento añadido sin posición (las demás con posición): la caja nueva queda por debajo de todas.
  - Ningún `path.arista` atraviesa una caja ajena (comprobado con `getBBox` de las cajas y los puntos de `d`).
- [ ] **Step 2:** `node --test --test-name-pattern="posiciones" tests/e2e/arquitectura.test.mjs` → FAIL.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** `npm run e2e` → PASS (todas las de la fase 1 siguen pasando).
- [ ] **Step 5:** Commit `Arquitectura: el dibujo usa las posiciones guardadas y las rutas nuevas`.

### Task 5: Lienzo editable: arrastrar, selección múltiple y teclado

**Files:**
- Modify: `app/modulos/arquitectura/js/lienzo.js`, `app/modulos/arquitectura/css/arquitectura.css`
- Test: `tests/e2e/arquitectura.test.mjs`

**Interfaces:**
- Consumes: `moverSeleccion`, `ajustarARejilla` (Task 3); atributos `data-x`, `data-y`, `data-de`, `data-a` (Task 4).
- Produces: `montarLienzo(cont, svg, { alSeleccionar, estado, editable = false, rejilla = () => true, alMover })`:
  - `alSeleccionar(id|null)` como hoy (id = la última caja pulsada) y `seleccion() → [id]`, `seleccionar(id|[id])`.
  - Con `editable`: arrastrar una caja (o la selección si la caja está en ella) mueve sus `g` en vivo y redibuja como rectas provisionales las líneas con `data-de`/`data-a` de las cajas movidas; al soltar llama una vez a `alMover({ [id]: {x, y} })` con las posiciones finales (con rejilla, ajustadas). Mayús+clic añade o quita de la selección; Mayús+arrastre sobre el fondo dibuja un rectángulo y selecciona las cajas que toca; sin Mayús, arrastrar el fondo desplaza como hoy. Flechas: mueven la selección 8 (Alt: 1) y llaman a `alMover`. Esc deselecciona.
  - Sin `editable`: comportamiento de la fase 1 (arrastrar una caja desplaza el lienzo).
  - `ocupado() → boolean`: true entre el inicio y el final de un arrastre de cajas.
- [ ] **Step 1: Pruebas e2e que fallan** (usuario con rol de edición, sobre una C1 creada en la prueba):
  - Arrastrar una caja 100 px con el ratón: `alMover` recibe su nueva posición, múltiplo de 8, y tras guardar `vista.posiciones[id]` la tiene.
  - Mayús+clic en dos cajas y arrastrar una: se mueven las dos con el mismo desplazamiento.
  - Mayús+arrastre en el fondo alrededor de dos cajas: `seleccion()` las devuelve.
  - Flecha derecha con una caja seleccionada: x sube 8.
  - Usuario sin rol (marta): arrastrar una caja no cambia posiciones.
- [ ] **Step 2:** `node --test --test-name-pattern="arrastr|selección múltiple|flecha" tests/e2e/arquitectura.test.mjs` → FAIL (las pruebas pasan `editable` y `alMover` a través de la página: para este paso basta con que la página pase `editable: puedeEditar()` y `alMover: p => X.almacen.moverCajas(X.vista, conTs(p))`; la primera-vez y el deshacer llegan en Task 6).
- [ ] **Step 3:** Implementar lienzo y el cableado mínimo en `app.js`.
- [ ] **Step 4:** `npm run e2e` → PASS.
- [ ] **Step 5:** Commit `Arquitectura: arrastrar cajas, selección múltiple y teclado en el lienzo`.

### Task 6: Barra de disposición, primer movimiento, deshacer y redibujo diferido

**Files:**
- Modify: `app/modulos/arquitectura/js/app.js` (si crece, extraer la barra y el deshacer a `js/barra.js`), `app/modulos/arquitectura/css/arquitectura.css`
- Test: `tests/e2e/arquitectura.test.mjs`

**Interfaces:**
- Consumes: `moverCajas` (Task 1), `colocarVista`/`recolocarSeleccion` (Task 3), `alinear`/`distribuir` (Task 3), `montarLienzo` editable (Task 5), `crearDeshacer`, `comprobar`, `destino`, `ErrorCambiado` de `motor/deshacer.js`.
- Produces (comportamiento):
  - **Primer movimiento** en una vista sin posiciones: el guardado incluye las posiciones actuales (de `colocarVista`) de todas sus cajas, con el mismo `ts`, más las movidas.
  - **Barra** (solo `puedeEditar()`): «Recolocar vista», «Recolocar selección» (≥ 2 cajas), «Alinear ▾» (izquierda, centro, derecha, arriba, medio, abajo; ≥ 2), «Distribuir ▾» (horizontal, vertical; ≥ 3), casilla «Rejilla» (por defecto activa, se recuerda en `localStorage` `arq-rejilla`), «Deshacer» y «Rehacer» (desactivados sin pasos). Ctrl Z / Ctrl Y (y Ctrl Mayús Z) fuera de campos de texto.
  - **Deshacer**: cada guardado de disposición registra un paso `{ etiqueta, cambios: [{ clave: '<vista>/<id>', antes: {x,y}|undefined, despues: {x,y} }] }`; `aplicar(cambios, sentido)` relee la vista, usa `comprobar` sobre `{x,y}` actuales (sin `ts`) y lanza `ErrorCambiado` si alguna caja cambió; las claves cuya caja ya no está en la vista se avisan y se omiten; escribe con `moverCajas` (`ts` nuevo). `antes: undefined` (caja que no tenía posición) se deshace quitando esa posición. La pila se vacía al cambiar de vista.
  - **Redibujo diferido**: si `X.lienzo.ocupado()`, `programar()` no redibuja; al soltar se redibuja una vez.
- [ ] **Step 1: Pruebas e2e que fallan:**
  - Primer arrastre en una C1 recién creada: `vista.posiciones` tiene todas las cajas.
  - «Recolocar vista» tras desordenar: posiciones = las de `disponer`; «Deshacer» las devuelve; «Rehacer» las repite.
  - Seleccionar 3 cajas y «Alinear ▸ izquierda»: misma x; «Distribuir ▸ horizontal»: huecos iguales.
  - Mover una caja, que «otro usuario» (`moverCajas` desde una segunda pestaña o desde `window.__arq` con otro `ts` posterior) mueva la misma caja, sondear y pulsar «Deshacer»: aviso y la caja sigue donde la dejó el otro. Si el otro movió **otra** caja, «Deshacer» funciona.
  - Una vista «Aprobado»: mover una caja deja «Aprobado» y `porUltimo` sin cambiar.
  - Durante un arrastre (botón pulsado), un cambio ajeno con `pollNow` no reemplaza el `svg` (mismo nodo DOM) hasta soltar.
  - Marta no ve la barra.
- [ ] **Step 2:** Ejecutar esas pruebas → FAIL.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** `npm run pruebas && npm run e2e` → PASS.
- [ ] **Step 5:** Commit `Arquitectura: barra de disposición, deshacer y redibujo diferido`.

### Task 7: Tutorial, README, rendimiento y cierre

**Files:**
- Modify: `app/modulos/arquitectura/js/app.js` (ITINERARIOS), `app/modulos/arquitectura/README.md`
- Test: `tests/e2e/arquitectura.test.mjs`

- [ ] **Step 1:** Prueba e2e de rendimiento: vista con 60 elementos y 90 relaciones con posiciones; medir en la página el tiempo de `dibujarVista` (incluidas rutas) y arrastrar una caja; exigir < 600 ms por dibujo en la prueba (margen sobre el objetivo de 300 ms del spec) y anotar el tiempo medido en el informe.
- [ ] **Step 2:** Tutorial «Primeros pasos»: sustituir el paso «El lienzo» por uno que explique arrastrar, Mayús para seleccionar varias y la barra (Recolocar, Alinear, Distribuir, Rejilla, Deshacer). Prueba e2e existente del tutorial (si la hay) actualizada.
- [ ] **Step 3:** README: quitar de «Pendiente para la fase 2 del editor» lo resuelto (rutas, `fusionarVista` por `ts`) y documentar `posiciones` (`{x, y, ts}`) en «Datos en la carpeta compartida»; dejar «Dividir app.js» si no se hizo.
- [ ] **Step 4:** `npm run pruebas && npm run e2e` → PASS.
- [ ] **Step 5:** Commit `Arquitectura: tutorial y documentación de la fase 2 del editor`.
