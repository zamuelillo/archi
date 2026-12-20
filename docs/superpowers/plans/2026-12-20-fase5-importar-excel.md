# Arquitectura — Fase 5.1 (importar desde Excel) — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Cargar elementos y relaciones desde un Excel, solo añadiendo, con vista previa y un paso de deshacer.

**Architecture:** `js/importar.js` sin DOM: `plantilla`, `leerLibro`, `analizar` y `ejecutar` (recibe la biblioteca XLSX y el almacén por parámetro). `altas.js` aprende a deshacer un lote cuyas relaciones apuntan a elementos del mismo lote. La página añade el botón, el selector de fichero y el diálogo de vista previa.

**Tech Stack:** JavaScript ES modules, `app/vendor/xlsx.full.min.js` (0.20.3, ya incluido), `node --test`, Playwright 1.63.0.

**Spec:** `docs/superpowers/specs/2026-12-20-fase5-importar-excel-design.md`.

## Global Constraints

- No se modifican `app/motor/`, `app/vendor/`, las páginas del motor ni `app/modulos/requisitos/`.
- Solo añadir: nada del modelo existente se modifica ni se borra.
- Todo entra con `estado: 'Propuesto'`. Solo importan `tec`, `resp`, `admin` (comprobado también al ejecutar con `exige`).
- Hojas «Elementos», «Relaciones», «Valores». Columnas de Elementos: `Tipo`, `Código`, `Nombre`, `Descripción`, `Capa C3`, `Padre`. De Relaciones: `Tipo`, `Origen`, `Destino`.
- Textos en español; la vista previa escapa todo lo que viene del fichero.

## Review Focus

1. **Celdas numéricas o con espacios** (código `1.1` leído como número, `" C1 "`) → se tratan como texto recortado (Task 1).
2. **Un padre que está más abajo en la hoja** → vale igual (Task 1).
3. **Fichero que no es Excel o sin hoja de elementos** → mensaje claro, sin excepción (Task 1).
4. **Deshacer después de que alguien movió o enlazó algo importado** → no se deshace nada y se avisa (Task 2).
5. **Fichero con cientos de filas** → la vista previa lista los errores con tope (primeros 200) y el resumen cuenta todos (Task 3).

---

### Task 1: Leer, analizar y plantilla

**Files:** Create `app/modulos/arquitectura/js/importar.js`; Test `tests/arquitectura/importar.test.mjs` (carga XLSX con `createRequire('../../app/vendor/xlsx.full.min.js')`).

**Interfaces — Produces:**
- `plantilla(XL) → workbook` con las tres hojas; «Valores» lista tipos (clave, nombre, nombre NAF), relaciones (clave, nombre) y capas.
- `leerLibro(XL, datos: ArrayBuffer|Uint8Array) → { elementos: [{fila, tipo, codigo, nombre, descripcion, capa, padre}], relaciones: [{fila, tipo, origen, destino}] }` — `fila` = número de fila de Excel (cabecera = 1); títulos normalizados (minúsculas, sin tildes); todo valor pasa a texto recortado; filas vacías se saltan; lanza `Error('El fichero no tiene una hoja «Elementos» ni «Relaciones»')` si no hay ninguna y no es un libro de una sola hoja; `Error('No se pudo leer el fichero como Excel')` si `XL.read` falla.
- `analizar(M, libro) → { elementos: [{fila, accion: 'nuevo'|'existe'|'error', motivo?, datos: {tipo, codigo, nombre, descripcion, capaC3}}], relaciones: [{fila, hoja: 'Relaciones'|'Elementos', accion, motivo?, tipo, origen, destino}], resumen: { nuevos, existen, errores, relNuevas, relExisten, relErrores } }` — las relaciones del padre van con `hoja: 'Elementos'` y la fila del hijo.
- [ ] Pruebas que fallan (con un modelo de `abrirModelo` sobre `KvMemoria`, o un objeto `{elementos: Map, relaciones: Map}`): plantilla → `leerLibro` la lee vacía sin errores; tipo por clave/nombre/NAF; capa con otras mayúsculas; código existente → `existe`; código repetido en la hoja → la segunda es `error`; padre más abajo → relación `descompone` nueva; padre inexistente → `error`; capacidad con padre servicio → `error` («descompone» no permitido); relación con extremo en error → `error`; relación no permitida → `error` con su motivo; relación ya existente → `existe`; código `1.1` numérico → `'1.1'`; libro de una hoja sin nombre → como Elementos; bytes que no son Excel → `Error` con el texto.
- [ ] FAIL → implementar → `npm run pruebas` PASS → commit `Arquitectura: leer y analizar un Excel para importar`.

### Task 2: Ejecutar y deshacer en un paso

**Files:** Modify `app/modulos/arquitectura/js/altas.js`, `app/modulos/arquitectura/js/importar.js`; Test `tests/arquitectura/importar.test.mjs`, `tests/arquitectura/barra.test.mjs`.

**Interfaces — Consumes:** Task 1. **Produces:** `ejecutar(almacen, analisis, { vista = null, quien = () => '', progreso = (hechos, total) => {} }) → { cambios: [alta], creados: {elementos, relaciones}, faltan, error? }` — crea los `nuevo` en orden (elementos, luego relaciones), con `estado: 'Propuesto'`; con `vista`, añade a ella (una sola `guardarVista`) los creados cuyo tipo admite `VISTAS[codigoNaf].tipos`; `cambios` en el formato de `altas.js` (`{clave, doc, antes: undefined, despues, vista?}`); si algo falla a mitad devuelve lo creado y `error`.
- `aplicarAltas` al deshacer: las relaciones del mismo lote no cuentan como «uso» de un elemento del lote; un elemento del lote que está en la vista del lote tampoco.
- [ ] Pruebas que fallan: ejecutar 3 elementos + 2 relaciones → existen con `Propuesto`; con vista C1 solo entran objetivo/capacidad; deshacer el lote (con `crearDisposicion().anotar` + `deshacer`) borra todo y saca de la vista; si tras importar alguien enlaza un importado con otro elemento, deshacer falla y no borra nada; rehacer lo repone con los mismos ids; fallo a mitad (`io.caida` tras N escrituras) → `creados` parciales y `error`.
- [ ] FAIL → implementar → `npm run pruebas` PASS → commit `Arquitectura: ejecutar la importación y deshacerla en un paso`.

### Task 3: Página: botón, plantilla y vista previa

**Files:** Modify `app/modulos/arquitectura/js/app.js`, `app/modulos/arquitectura/js/formularios.js`, `app/modulos/arquitectura/css/arquitectura.css`, `app/modulos/arquitectura/js/salidas.js` (exporta `cargarXlsx` y `descargar`); Test `tests/e2e/arquitectura.test.mjs`.

**Interfaces — Produces:** botón `#btn-importar` («Importar Excel…») en la lista de vistas para quien edita; `dialogoImportar(analisis, { vistas, plantilla })` en formularios.js → `{ vista|null } | null`: resumen («12 elementos nuevos · 3 ya existen · 2 con error; 9 relaciones nuevas…»), tabla de errores (fila, hoja, motivo; tope 200), selector «Añadir a la vista» (ninguna o una existente), enlace «Descargar la plantilla» y botón «Importar N elementos y M relaciones» (deshabilitado si no hay nada nuevo). Tras importar: aviso con lo creado y el paso de deshacer «importar Excel» en la vista abierta (si se eligió vista, se abre esa vista antes de anotar).
- [ ] Pruebas e2e que fallan: luis carga un Excel generado en la prueba (con `plantilla` + filas) → vista previa con los números y una fila de error con su motivo; importa en una C1 → las cajas aparecen y el modelo tiene los elementos `Propuesto`; Ctrl+Z los quita; marta no ve `#btn-importar`; «Descargar la plantilla» descarga `plantilla-arquitectura.xlsx`.
- [ ] FAIL → implementar → `npm run pruebas && npm run e2e` PASS → commit `Arquitectura: importar Excel desde la lista de vistas`.

### Task 4: Documentación

**Files:** Modify `app/modulos/arquitectura/README.md` (sección «Importar desde Excel (fase 5.1)», `importar.js` en la tabla), tutorial en `app.js` (mención en «Las vistas»).
- [ ] `npm run pruebas && npm run e2e` PASS → commit `Arquitectura: documentación de la importación`.

## Después del plan

Revisión de la rama, artefacto actualizado, pestaña «Casos fase 5.1» en la hoja de validación y subir a `main` solo con permiso. Luego, diseño de la pieza 2 (flujos de información).
