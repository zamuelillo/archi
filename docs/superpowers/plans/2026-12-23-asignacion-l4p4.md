# Asignación lógico → físico, vista L4-P4 y «externo»: plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** asignar actividades y nodos a recursos, ver los huecos y dibujar la vista L4-P4.

**Architecture:** los tipos, relaciones y atributos son datos de `catalogo.js`. `js/asignacion.js`, sin DOM, calcula matrices y huecos y hace las escrituras, como `flujos.js`; `js/asignacion-ui.js` solo pinta, como `flujos-ui.js`. `app.js` las une.

**Tech Stack:** módulos ES del navegador, SheetJS (ya en `app/vendor/`), `node:test`, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-23-asignacion-l4p4-design.md`

## Global Constraints

- Sin librerías nuevas. No se toca ningún fichero copiado de Modular; `node herramientas/origen.mjs comprobar` debe decir «Todo cuadra».
- Textos visibles en castellano y escapados con `esc`. Nada de identificadores de modelo en código ni en commits.
- Los avisos nuevos llevan `nivel: 'aviso'`.
- Cada commit termina con las líneas `Co-Authored-By` y `Claude-Session` de la sesión.
- Rama `claude/trusting-feynman-7n1m3n`. A `main`, solo con permiso.

## Review Focus

1. Función compartida por dos recursos y dos actividades: desmarcarla no cambia otra celda (Task 2).
2. Ciclo de «descompone» creado por dos usuarios a la vez: los huecos terminan (Task 2).
3. Otro usuario quita la misma asignación con el diálogo abierto: no hay error ni relación duplicada (Task 2).
4. ArchiMate ajeno con Business Process sin propiedades: sigue siendo actividad (Task 1).
5. Relación con un extremo retirado: ni cuenta como asignación ni sale en la matriz (Task 2).

---

### Task 1: Modelo, vista L4-P4 y notación

**Files:**
- Modify: `js/catalogo.js`, `js/modelo.js` (`TIPOS_CADENA` + `ejecuta`), `js/archimate.js`, `js/plantuml.js`, `js/dibujo.js`, `js/importar.js` (rótulo de la hoja «Valores») y `css/arquitectura.css`, todo en `app/modulos/arquitectura/`
- Test: `tests/arquitectura/{modelo,archimate,plantuml,plantuml-real,importar}.test.mjs`, `tests/e2e/arquitectura.test.mjs`

**Interfaces:**
- Produces: `TIPOS.funcion` (`'FUN'`, «Función de recurso», «Resource Function», fila P, trazable `recurso`, letra `U`); `RELACIONES.ejecuta`, `RELACIONES.asigna` («se asigna a»), y `realiza` con `['funcion', 'actividad']`; `VISTAS['L4-P4']`, disposición `capas`; `ATRIBUTOS.funcion = [capaFuncion]` con `CAPAS_FUNCION = ['Tecnología', 'Aplicación', 'Negocio']`; `ambito` `['Propio', 'Externo']` en los cinco tipos; `esExterno(e) → boolean`.

- [ ] **Step 1: Pruebas que fallan.**

```js
test('la cadena sube del recurso a la capacidad por la función', …);         // REC-1 → FUN-1 → ACT-1 → CAP-1
test('función: su capa decide el Process y su especialización', …);          // sin atributo → TechnologyProcess, '# Technology Process'
test('ejecuta es Assignment si casan las capas y Association si no; función → actividad es Serving; nodo → recurso, Association', …);
test('ida y vuelta: función con su capa, ejecuta, asigna y ámbito', …);
test('sin «NAF tipo»: Application/Technology Process → función con su capa; Business Process → actividad', …);
test('PlantUML: L4-P4 en las dos notaciones y «(externo)» en la etiqueta', …);
test('importar Excel: función con «Capa de la función» y relación «se asigna a»', …);
```

- [ ] **Step 2:** `node --test tests/arquitectura/` → fallan las nuevas y ninguna otra.
- [ ] **Step 3: Implementar.** `REL_ARCHIMATE.realiza` necesita dos tipos: cada valor de la tabla pasa a ser una lista de `[tipo, pares]`, y `PARES_VALIDOS` no cambia de forma. En `inferir`, Assignment hacia `funcion` → `ejecuta`. En `dibujo.js`: iconos de Application y Technology Process, clase `externo` en la caja y su entrada en la leyenda.
- [ ] **Step 4:** las del Step 2 → PASS. `plantuml-real` dibuja una L4-P4 con las tres capas.
- [ ] **Step 5: e2e** «L4-P4: se crea, se dibuja y un recurso externo lleva borde discontinuo». Mirar la captura en NAF y en ArchiMate.
- [ ] **Step 6: Commit** «Arquitectura: función de recurso, vista L4-P4, nodo → recurso y marca externo».

### Task 2: Matrices, huecos y operaciones

**Files:**
- Create: `app/modulos/arquitectura/js/asignacion.js`; Test: `tests/arquitectura/asignacion.test.mjs`
- Modify: `js/validacion.js`, `js/flujos.js` (`coberturaFlujos`; exportar `indice`, `alta` y `baja`); Test: `validacion.test.mjs`, `flujos.test.mjs`

**Interfaces:**
- Consumes: el catálogo de la Task 1.
- Produces:
  - `matrizActividades(M) → { recursos: El[], filas: [{ actividad, celdas: [{ funciones: El[], directa: boolean, servicios: El[] }], hueco: boolean }] }`
  - `matrizNodos(M) → { recursos: El[], filas: [{ nodo, celdas: boolean[], hueco: boolean }] }`
  - `huecos(M) → [{ regla, elemento, texto, nivel: 'aviso' }]`, reglas `actividad-sin-recurso`, `nodo-sin-recurso`, `recurso-sin-servicio`, `funcion-incompleta`, `realizacion-directa`, `flujo-no-llega`
  - `opcionesCelda(M, actividadId, recursoId) → { directa, funciones: [{ funcion, marcada, otrasActividades: El[], otrosRecursos: El[], fija: boolean }] }`; `fija` = marcada y compartida por los dos lados
  - `asignarActividad(almacen, { actividad, recurso, funciones: string[], nueva: { nombre, capaFuncion } | null, directa }) → { cambios }`
  - `alternarNodo(almacen, { nodo, recurso }) → { cambios }`

- [ ] **Step 1: Pruebas que fallan.**

```js
test('celda: función, directa y servicio a la vez; lo retirado no cuenta', …);
test('cada hueco salta en su caso y calla en el contrario', …);               // una pareja por regla
test('sin recursos en el modelo no hay avisos de actividades ni de nodos', …);
test('descomposición: el padre no se comprueba, el hijo hereda y un ciclo termina', …);
test('nodo y recurso externos no son huecos', …);
test('flujo que no llega: con salto y con componente del conjunto, sí llega', …);
test('INTERNO solo sin conexiones y con un recurso común', …);
test('desmarcar: quita «ejecuta», o «realiza», o nada si es compartida; la función sigue', …);
test('asignar dos veces, o quitar lo que otro ya quitó, no duplica ni falla', …);
test('función nueva: una alta de elemento y dos de relación en los mismos cambios', …);
test('los huecos no bloquean la revisión', …);                                // bloqueantesDeVista(…) → []
```

- [ ] **Step 2:** `node --test tests/arquitectura/asignacion.test.mjs` → FAIL, no existe `asignacion.js`.
- [ ] **Step 3: Implementar.** Las dos operaciones empiezan con `almacen.pollNow()`, como `asignarConexiones`. «Flujo que no llega»: recorrido desde los recursos del emisor por las conexiones asignadas; al alcanzar un recurso se alcanzan también los que lo contienen y los que contiene. `validar` sustituye su regla `recurso-sin-servicio` por `...huecos(M)`.
- [ ] **Step 4:** `npm run pruebas` → PASS. La prueba de `validacion` de recurso suelto sigue dando solo `recurso-sin-servicio`.
- [ ] **Step 5: Commit** «Arquitectura: matrices de asignación, huecos y flujos internos».

### Task 3: Pantalla «Asignación»

**Files:**
- Create: `app/modulos/arquitectura/js/asignacion-ui.js`
- Modify: `js/app.js` (botón `#btn-asignacion`, `pintarPantallaAsignacion`, teclado, paso del tutorial), `js/formularios.js` (`dialogoAsignar`), `js/flujos-ui.js` (INTERNO sin color de aviso), `js/panel.js` (nodo: «Asignado a»; recurso: «Nodos que aloja»), `css/arquitectura.css`
- Test: `tests/e2e/arquitectura.test.mjs`

**Interfaces:**
- Consumes: todo lo que produce la Task 2.
- Produces: `pintarAsignacion(cont, { M, estado: { pestana }, puede, acciones: { pestana, celda, nodo, ir, excel } })`; `libroAsignacion(XL, M)`, hojas «Actividades», «Nodos» y «Huecos»; `dialogoAsignar({ actividad, recurso, opciones }) → Promise<{ funciones, nueva, directa } | null>`.

- [ ] **Step 1: e2e que fallan.**

```js
test('asignación: función nueva desde la celda, deshacer y rehacer', …);      // «●», «—», «●»
test('asignación: una función compartida por los dos lados sale fija y explica por qué', …);
test('asignación: nodo × recurso se alterna y Cobertura dice INTERNO', …);
test('asignación: el revisor ve las matrices sin botones', …);
test('asignación: Excel con sus tres hojas', …);
```

- [ ] **Step 2:** ejecutarlas por nombre → FAIL, no existe `#btn-asignacion`.
- [ ] **Step 3: Implementar.** Cada celda editable es un `<button>` con `aria-label` «<actividad> × <recurso>: <estado>». Primera columna y cabecera fijas al desplazarse.
- [ ] **Step 4:** PASS. Mirar capturas a 1280 y a 390 px.
- [ ] **Step 5: Commit** «Arquitectura: pantalla Asignación con sus matrices y huecos».

### Task 4: Ejemplo, documentación y cierre

**Files:**
- Modify: `js/demo.js`, `tests/arquitectura/demo.test.mjs`, `README.md` del módulo, `modulo.json` si cambia su descripción

- [ ] **Step 1: Prueba que falla:** la demo trae 7 vistas; en la L4-P4, una actividad con función, una directa y una solo por servicio; el MCC y su buque son externos; J2 queda sin recurso a propósito; siguen los mismos bloqueantes, y ningún `flujo-no-llega`.
- [ ] **Step 2: Implementar la demo** y actualizar los supuestos de sus vistas.
- [ ] **Step 3: README:** apartado «Asignación», tabla de ficheros, equivalencias ArchiMate y quitar «no hay relación nodo–recurso».
- [ ] **Step 4:** `npm run pruebas`, la suite e2e completa en partes en paralelo y `origen.mjs comprobar` → todo en verde.
- [ ] **Step 5:** autorrevisión de la rama contra el diseño y Review Focus. Commit «Arquitectura: ejemplo y documentación de la asignación» y push a la rama.
