# Arquitectura — Editor fase 3 (modelado desde el lienzo) — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Que quien edita cree elementos arrastrándolos desde una paleta y relaciones arrastrando entre cajas, con esas altas en la pila de deshacer, más los arreglos pendientes (capas con bucle propio, partir `app.js`, aviso de borrado detallado).

**Architecture:** Lógica pura nueva en `modelo.js` (`relacionesPosibles`, `resumenUsos`) y `disposicion.js` (bucle propio). El almacén añade `restaurar` (alta con id fijo). Un módulo nuevo `js/altas.js` aplica deshacer/rehacer de altas y `crearDisposicion` (barra.js) lo usa para los cambios marcados con `doc`. El lienzo añade el punto de conexión, la línea provisional y la recepción de soltar; `js/paleta.js` pinta la paleta y `js/modelado.js` une todo en la página. La matriz y la exportación salen de `app.js` a `js/salidas.js`.

**Tech Stack:** JavaScript ES modules sin dependencias, SVG, arrastrar y soltar HTML, `node --test`, Playwright 1.63.0 (solo pruebas).

**Spec:** `docs/superpowers/specs/2026-12-19-editor-fase3-design.md` (padre: `2026-12-19-modulo-arquitectura-design.md` §7.3).

## Global Constraints

- No se modifican `app/motor/`, `app/vendor/`, las páginas del motor ni `app/modulos/requisitos/`. Lo necesario en ellos va a `MOTOR-ORIGEN.md`, «Cambios pendientes para Modular».
- Ninguna librería ni conexión externa (CSP).
- Paleta, punto de conexión, soltar y deshacer: solo roles `tec`, `resp`, `admin`; se comprueba también al ejecutar (`exige(puedeEditar())`).
- Tipos de la paleta = `VISTAS[codigoNaf].tipos`. Relaciones ofrecidas = válidas por `relacionPermitida` **y** en `VISTAS[codigoNaf].relaciones`, primero en el sentido dibujado, luego el contrario, sin las ya existentes iguales (`tipo`, `de`, `a`).
- Caja 180 × 64; el elemento soltado queda centrado en el punto (esquina = punto − (90, 32)), ajustada a la rejilla de 8 si está activa.
- Pila de deshacer: la de `crearDisposicion` (`max = 20`). Claves de alta: `rel:<id>` y `elem:<id>`, con `doc: 'relacion' | 'elemento'`.
- Añadir un elemento a la vista la reabre si estaba aprobada (comportamiento actual de `guardarVista`); una relación nueva no toca la vista.
- Textos de interfaz en español; todo texto del modelo se escapa.

## Review Focus

1. **Soltar la línea en el fondo, en la misma caja o pulsar Esc** → no se crea nada ni hay error (Task 5).
2. **Deshacer el alta de un elemento que un compañero ya enlazó o metió en otra vista** → aviso «No se puede deshacer…» y nada cambia (Task 3).
3. **Soltar desde la paleta en una vista sin posiciones guardadas** → las demás cajas se quedan donde se veían (Task 6).
4. **Usuario sin rol de edición** → ni paleta ni punto de conexión; un soltar forzado no crea nada (Task 5, Task 6).
5. **El destino se borra mientras el diálogo de elegir relación está abierto** → aviso del error de `crearRelacion`, nada creado, sin paso de deshacer (Task 5).

---

### Task 1: Lógica pura: bucle propio en capas, relaciones posibles y resumen de usos

**Files:**
- Modify: `app/modulos/arquitectura/js/disposicion.js`, `app/modulos/arquitectura/js/modelo.js`
- Test: `tests/arquitectura/disposicion.test.mjs`, `tests/arquitectura/modelo.test.mjs`

**Interfaces:**
- Produces:
  - `relacionesPosibles(M, codigoNaf: string, deId: string, aId: string) → [{ tipo, nombre, de, a }]` (modelo.js). `[]` si `deId === aId`, si falta un elemento o la vista no existe.
  - `resumenUsos(M, elId) → string` (modelo.js): «Está en N vista(s) (C1 · Nombre, …) y en M relación(es) (descompone: 2, contribuye a: 1).» o «No está en ninguna vista ni relación.» Nombre de vista: `codigoNaf · (nombre || VISTAS[codigoNaf].nombre || id)`.

- [ ] **Step 1: Pruebas que fallan**
  - disposicion: en modo `capas`, nodos `A, B, C` con aristas `A→B` y `C→C`: `C` está en la fila final (su `y` es mayor que la de `B`), no en la fila 0.
  - modelo: con una L4 (actividad `A`, capacidad `C`): `relacionesPosibles(M,'L4',A,C)` → `[{tipo:'contribuye', de:A, a:C, …}]`; `relacionesPosibles(M,'L4',C,A)` → la misma (sentido contrario); tras crear esa relación → `[]`; `relacionesPosibles(M,'C1',C,C)` → `[]`; dos capacidades en `C1` → solo `descompone` en ambos sentidos (2 opciones, la dibujada primero); en `C3` → `depende` (2 opciones), sin `descompone`.
  - modelo: `resumenUsos` con un elemento en dos vistas y tres relaciones de dos tipos contiene los dos nombres de vista y `descompone: 2`; sin usos → «No está en ninguna vista ni relación.».
- [ ] **Step 2:** `node --test tests/arquitectura/disposicion.test.mjs tests/arquitectura/modelo.test.mjs` → FAIL.
- [ ] **Step 3:** Implementar. En `disponerCapas`, `conAristas` solo cuenta aristas con `de !== a`.
- [ ] **Step 4:** `npm run pruebas` → PASS.
- [ ] **Step 5:** Commit `Arquitectura: bucle propio en capas, relaciones posibles y resumen de usos`.

### Task 2: Almacén: restaurar con id fijo

**Files:**
- Modify: `app/modulos/arquitectura/js/almacen.js`
- Test: `tests/arquitectura/almacen.test.mjs`

**Interfaces:**
- Produces: `almacen.restaurar(nombre: 'elementos' | 'relaciones', obj) → Promise<obj>`. Bajo el mismo bloqueo de altas que `crear`; si ya hay documento o fichero con `obj.id` lanza `ErrorCambiado('ese identificador ya está ocupado')` (de `motor/deshacer.js`); para una relación, si falta un extremo o `relacionPermitida` falla, `ErrorCambiado('falta un extremo de la relación')`. Escribe `obj` tal cual (mismo id y rev).

- [ ] **Step 1: Pruebas que fallan:** crear y borrar una relación, `restaurar('relaciones', r)` la repone con el mismo id; `restaurar` sobre un id existente rechaza con `name === 'ErrorCambiado'`; restaurar una relación cuyo extremo se borró rechaza; crear y borrar un elemento y restaurarlo deja `M.elementos.get(id)` igual al original.
- [ ] **Step 2:** `node --test tests/arquitectura/almacen.test.mjs` → FAIL.
- [ ] **Step 3:** Implementar (reutilizar el bloqueo y la comprobación de fichero de `intentarAlta`, sin buscar otro id).
- [ ] **Step 4:** `npm run pruebas` → PASS.
- [ ] **Step 5:** Commit `Arquitectura: restaurar elementos y relaciones con su id`.

### Task 3: Deshacer y rehacer altas

**Files:**
- Create: `app/modulos/arquitectura/js/altas.js`
- Modify: `app/modulos/arquitectura/js/barra.js`
- Test: `tests/arquitectura/barra.test.mjs`

**Interfaces:**
- Consumes: `almacen.restaurar` (Task 2), `usosDe` (modelo.js), `iguales`, `ErrorCambiado` (motor/deshacer.js).
- Produces:
  - `aplicarAltas(almacen, cambios, sentido, { quien }) → Promise<void>` (altas.js). Cambio: `{ clave, doc: 'relacion'|'elemento', antes: undefined, despues: obj, vista?, pos? }`. Comprueba todos antes de escribir nada; al deshacer recorre los cambios en orden inverso.
    - relación, deshacer: actual `iguales` a `despues`, si no `ErrorCambiado`; `borrarRelacion`.
    - relación, rehacer: `restaurar('relaciones', despues)`.
    - elemento, deshacer: actual `iguales` a `despues`, sin relaciones y solo en `vista` (si no, `ErrorCambiado('ya se usa en otras vistas o relaciones')`); `borrarElemento`.
    - elemento, rehacer: la vista existe (si no `ErrorCambiado('la vista ya no existe')`); `restaurar('elementos', despues)`; añade el id a `vista.elementos` con `guardarVista({ ...v, elementos: [...], porUltimo: quien() })`; si hay `pos`, `moverCajas(vista, { [id]: { ...pos, ts: ahora } })`.
  - `crearDisposicion({ …, quien })`: su `aplicar` pasa a `aplicarAltas` los cambios con `doc` y trata el resto como hasta ahora; nuevo `anotar(etiqueta, cambios)` (en la cola) que llama a `pila.registrar`; `guardar(vista, pos, etiqueta, { paso = true } = {})` no registra paso si `paso` es `false`.
- [ ] **Step 1: Pruebas que fallan** (con `preparar()` de barra.test):
  - alta de relación anotada: deshacer la borra; rehacer la repone con el mismo id; estado de la pila «crear relación».
  - alta de elemento con `vista` y `pos`: deshacer lo borra y lo quita de la vista; rehacer lo devuelve a la vista con esa posición.
  - otro crea una relación hacia el elemento antes de deshacer: deshacer avisa con «No se puede deshacer» y el elemento sigue.
  - `guardar(..., { paso: false })` guarda la posición sin dejar nada que deshacer.
- [ ] **Step 2:** `node --test tests/arquitectura/barra.test.mjs` → FAIL.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** `npm run pruebas` → PASS.
- [ ] **Step 5:** Commit `Arquitectura: deshacer y rehacer altas de elementos y relaciones`.

### Task 4: Partir app.js: matriz y exportación a js/salidas.js

**Files:**
- Create: `app/modulos/arquitectura/js/salidas.js`
- Modify: `app/modulos/arquitectura/js/app.js`
- Test: e2e existentes (matriz, exportación, demo)

**Interfaces:**
- Produces: `crearSalidas(ctx) → { pintarMatriz(), exportarExcel(), exportarVista(formato), exportarProyecto() }`, con `ctx = { $, modelo, vistaActual, reqs: () => Map, colorPor: () => string, io: () => io, P: () => string, falla }`. `descargar(blob, nombre)` vive en salidas.js (sigue siendo el único punto que cambiará con el guardado de escritorio; actualizar esa línea del README).
- [ ] **Step 1:** `npm run e2e` antes de tocar nada → PASS (línea base; guardar el resumen).
- [ ] **Step 2:** Mover el código sin cambiar comportamiento.
- [ ] **Step 3:** `npm run pruebas && npm run e2e` → PASS, mismo número de pruebas.
- [ ] **Step 4:** Commit `Arquitectura: matriz y exportación fuera de app.js`.

### Task 5: Lienzo: punto de conexión y dibujar relaciones

**Files:**
- Modify: `app/modulos/arquitectura/js/lienzo.js`, `app/modulos/arquitectura/js/formularios.js`, `app/modulos/arquitectura/js/app.js`, `app/modulos/arquitectura/css/arquitectura.css`
- Create: `app/modulos/arquitectura/js/modelado.js`
- Test: `tests/e2e/arquitectura.test.mjs`

**Interfaces:**
- Consumes: `relacionesPosibles` (Task 1), `X.disp.anotar` (Task 3).
- Produces:
  - `montarLienzo(…, { alEnlazar(deId, aId), alSoltarTipo(tipo, {x, y}) })`; devuelve además `aModelo(clientX, clientY) → {x, y}` (unidades de las cajas, sin el desplazamiento de `g.mundo`) y `centroVisible() → {x, y}`.
  - Con `editable` y exactamente una caja seleccionada, `circle.conector` (r 6) en el borde derecho de esa caja. `pointerdown` en él inicia el modo `enlace`: `line.enlace-prov` hasta el puntero; al soltar sobre otra `g.caja[data-id]` llama `alEnlazar`; en el fondo, en la misma caja o con Esc, nada. `ocupado()` es verdadero mientras dura.
  - `elegirRelacion(opciones, M) → Promise<opción|null>` (formularios.js): un `select name="opcion"` con «Nombre de · verbo · Nombre a».
  - `crearModelado(ctx) → { enlazar(deId, aId), soltarTipo(tipo, punto|null), nuevoElemento(), relacionPanel(e), borrar(e) }` (modelado.js). `enlazar`: `exige(puedeEditar())`; 0 opciones → toast «No hay ninguna relación válida en esta vista entre X e Y» o «Ya existe esa relación»; 1 → crear; varias → `elegirRelacion`. Tras crear, `anotar('crear relación', [{ clave: 'rel:'+id, doc: 'relacion', despues: r }])`. El formulario del panel (`accionesPanel.relacion`) también anota.
- [ ] **Step 1: Pruebas e2e que fallan:**
  - C1 con objetivo y capacidad: seleccionar el objetivo, arrastrar `circle.conector` hasta la capacidad → una `path.arista` más y la relación `descompone` en el modelo; Ctrl+Z la quita; Ctrl+Y la repone con el mismo id.
  - L4 con actividad y capacidad, arrastrar de la capacidad a la actividad → se crea `contribuye` de la actividad a la capacidad.
  - C1 con dos capacidades → diálogo con 2 opciones; elegir la segunda crea esa.
  - soltar en el fondo y en la misma caja: ninguna relación nueva, sin errores.
  - usuario `marta`: ningún `circle.conector`.
  - el destino se borra con el diálogo abierto: toast de error, ninguna relación ni paso nuevo.
- [ ] **Step 2:** `node --test tests/e2e/arquitectura.test.mjs` → FAIL las nuevas.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** `npm run pruebas && npm run e2e` → PASS.
- [ ] **Step 5:** Commit `Arquitectura: dibujar relaciones entre cajas`.

### Task 6: Paleta, altas de elementos y aviso de borrado

**Files:**
- Create: `app/modulos/arquitectura/js/paleta.js`
- Modify: `app/modulos/arquitectura/js/modelado.js`, `app/modulos/arquitectura/js/app.js`, `app/modulos/arquitectura/css/arquitectura.css`
- Test: `tests/e2e/arquitectura.test.mjs`

**Interfaces:**
- Consumes: `alSoltarTipo`, `centroVisible` (Task 5), `X.disp.guardar(..., { paso: false })`, `anotar` (Task 3), `resumenUsos` (Task 1).
- Produces:
  - `pintarPaleta(cont, { tipos: string[], puede: boolean, acciones: { elegir(tipo) } })` (paleta.js): `#paleta` en `.barra-vista`, un botón `draggable` por tipo con `data-tipo`, letra y nombre; `dragstart` pone el tipo en `application/x-arq-tipo`; clic → `elegir(tipo)`. Oculta sin permiso, en la matriz o sin vista.
  - `soltarTipo(tipo, punto)`: `formularioElemento(null, { tiposPermitidos: [tipo] })` → `crearElemento` → `cambiarElementosVista` → si hay punto, `X.disp.guardar(vista, { [id]: esquina }, 'crear elemento', { paso: false })` → `anotar('crear elemento', [{ clave: 'elem:'+id, doc: 'elemento', vista, pos: esquina|null, despues: elemento }])`. El botón «Añadir elemento nuevo» usa el mismo camino sin punto.
  - Borrar del modelo: `confirmar('Borrar elemento', resumenUsos(M, id) + ' Se borrará del modelo con sus relaciones. ¿Borrar?', …)`.
- [ ] **Step 1: Pruebas e2e que fallan:**
  - C1 vacía de un técnico: la paleta muestra Objetivo y Capacidad; arrastrar Capacidad al lienzo (`page.dragAndDrop` con `targetPosition`) → formulario con el tipo fijo; crear → caja nueva cuya posición guardada está a menos de 16 del punto soltado menos (90, 32); Ctrl+Z la quita del modelo y de la vista.
  - C1 con tres cajas sin posiciones guardadas: soltar una nueva deja las otras tres en las mismas coordenadas que se veían.
  - clic en un tipo de la paleta → caja nueva dentro de lo visible.
  - vista aprobada: crear desde la paleta la reabre («En revisión», regla de la fase 1).
  - `marta`: sin `#paleta` visible.
  - borrar un elemento en dos vistas: el texto del diálogo nombra las dos.
- [ ] **Step 2:** `node --test tests/e2e/arquitectura.test.mjs` → FAIL las nuevas.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** `npm run pruebas && npm run e2e` → PASS.
- [ ] **Step 5:** Commit `Arquitectura: paleta de elementos y aviso de borrado detallado`.

### Task 7: Tutorial, README y cierre

**Files:**
- Modify: `app/modulos/arquitectura/js/app.js` (paso del tutorial «Modelar en el lienzo»), `app/modulos/arquitectura/README.md`
- [ ] **Step 1:** Tutorial: paso sobre `#paleta` («Arrastra un tipo al lienzo para crear un elemento; con una caja seleccionada, arrastra su punto azul hasta otra para relacionarlas. Ctrl+Z deshace»). README: sección «Modelado desde el lienzo (fase 3)»; quitar de «Pendiente» el bucle propio y partir `app.js`; actualizar la línea de `descargar()` a `js/salidas.js`.
- [ ] **Step 2:** `npm run pruebas && npm run e2e` → PASS.
- [ ] **Step 3:** Commit `Arquitectura: tutorial y README de la fase 3`.

## Después del plan (fuera de las tareas)

Revisión final de la rama, artefacto de prueba actualizado (mismo artefacto, nueva versión), pestaña «Casos fase 3» en la hoja de validación, y subir a `main` solo con permiso.
