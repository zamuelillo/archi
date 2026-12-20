# Líneas base de Arquitectura — plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Congelar las vistas aprobadas en una línea base sellada, compararla con el estado actual, verla en solo lectura y exportarla a Excel.

**Architecture:** Un módulo sin DOM `js/lineas-base.js` (foto, proponer, cerrar, verificar, comparar, modeloDe) que guarda un JSON por línea base con `io`; una pantalla `js/lineas-base-ui.js` (tabla, detalle, libro Excel) que `app.js` monta como la de Flujos; el visor reutiliza `dibujarVista` + `montarLienzo` en solo lectura.

**Tech Stack:** JS de navegador (módulos ES), node:test con `IoSimulado`/`KvMemoria`, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-20-fase5-lineas-base-design.md`

## Global Constraints

- Ruta: `carpetaDatos(P, 'arquitectura') + '/lineas-base/<id>.json'`; `formato: 'vertice-arq-linea-base'`, `version: 1`.
- `id` = nombre normalizado (como `slug` de `requisitos/js/baselines.js`) + `-AAAAMMDD`.
- Hash: `sha256(canon({ vistas, elementos, relaciones, trazas }))` con `canon`/`sha256` de `app/motor/util.js`.
- Roles: proponer/regenerar = `resp` o `admin`; cerrar = `resp`. Comprobado al ejecutar (`exige`).
- Sin trazas leídas (`X.trazasOk !== true`) no se propone ni se cierra; mensaje «No se han podido leer las trazas a requisitos; vuelve a intentarlo».
- No tocar `app/motor/`, `app/vendor/`, páginas del motor ni `app/modulos/requisitos/`. Sin bibliotecas nuevas. Texto pintado escapado con `esc`.

## Review Focus

- Fichero cerrado editado a mano → «ALTERADA» en la tabla, nunca «Íntegra».
- Una vista de la línea base borrada o retirada en el modelo → aparece como eliminada en la comparación, no rompe.
- Un elemento de la foto borrado en el modelo actual → «quitado», y el visor congelado lo sigue dibujando.
- Dos responsables cierran a la vez → el segundo recibe error, el fichero queda como lo cerró el primero.
- Nombre con caracteres raros (`../`, `<script>`) → id seguro y texto escapado.

---

### Task 1: `lineas-base.js` — foto, proponer, cerrar, verificar, listar

**Files:**
- Create: `app/modulos/arquitectura/js/lineas-base.js`
- Test: `tests/arquitectura/lineas-base.test.mjs`

**Interfaces:**
- Produces:
  - `FORMATO_LB = 'vertice-arq-linea-base'`, `rutaLineasBase(P) → string`
  - `foto(M, vistaIds: string[], reqs: Map<id,{refs}>) → { vistas, elementos, relaciones, trazas }` (copias; flujos emitidos/recibidos por nodos incluidos; relaciones con ambos extremos en el conjunto; vistas, elementos y relaciones ordenados por id)
  - `listar(io, P) → Promise<LB[]>` (más reciente primero; ignora ficheros ajenos o dañados)
  - `proponer(io, P, M, { nombre, descripcion, por, reqs }) → Promise<LB>`
  - `cerrar(io, P, M, id, { por, comentario, reqs }) → Promise<LB>`
  - `verificar(lb) → Promise<boolean>`

- [ ] **Step 1: tests** (modelo a mano como en `flujos.test.mjs`): 
  - `foto` incluye flujo IE de un nodo de la L3 y su `emite`/`recibe`; excluye elementos y relaciones fuera; trazas solo de elementos incluidos.
  - `proponer` recoge vistas no retiradas; id `nombre-normalizado-AAAAMMDD`; regenerar con el mismo nombre conserva `creada`.
  - `cerrar` deja solo Aprobadas, `excluidas` con las demás, `hash` presente y `verificar` → true; tocar un nombre en el JSON → `verificar` false.
  - `cerrar` sin aprobadas → error «No hay vistas aprobadas que congelar»; cerrar o proponer sobre una cerrada → error «Esa línea base está cerrada…».
  - Nombre `../<b>x` → id sin `/` ni `<`.
- [ ] **Step 2:** `node --test tests/arquitectura/lineas-base.test.mjs` → FAIL (módulo no existe).
- [ ] **Step 3:** implementar. `cerrar` relee el fichero justo antes de escribir.
- [ ] **Step 4:** mismo comando → PASS.
- [ ] **Step 5:** commit «Arquitectura: líneas base (foto, propuesta, cierre sellado)».

### Task 2: comparar y modelo congelado

**Files:** Modify `js/lineas-base.js`; Test `tests/arquitectura/lineas-base.test.mjs`

**Interfaces:**
- Produces:
  - `comparar(lb, M, reqs) → { vistas: [{id, nombre, cambio: 'eliminada'|'estado'|'cambiada', de?, a?, campos?}], nuevasAprobadas: [{id,nombre}], elementos: { anadidos, quitados, cambiados: [{id, nombre, campos}] }, relaciones: { anadidas, quitadas }, trazas: [{id, anadidas, quitadas}], iguales }`
  - `modeloDe(lb) → { elementos: Map, relaciones: Map, vistas: Map }` (para `dibujarVista`)
  - `CAMPOS_ELEMENTO = ['codigo','nombre','descripcion','capaC3','estado']`; los atributos cambian como `atributos.<clave>`.

- [ ] **Step 1: tests:** sin cambios → `iguales`; cambiar nombre y `atributos.criticidad` → `campos` exactos; borrar vista → `eliminada`; retirar → `eliminada`; aprobar → `estado`; mover cajas → iguales; nueva relación y traza → añadidas; vista aprobada nueva → `nuevasAprobadas`; `dibujarVista(modeloDe(lb), vistaId)` no lanza y contiene el texto de un elemento ya borrado del modelo (usar `dibujo.js` solo si corre en node; si no, comprobar `modeloDe` con `elementosDeVista`/`relacionesDeVista`).
- [ ] **Step 2:** FAIL. **Step 3:** implementar (foto del modelo actual con los ids de vista de la LB que sigan vivos). **Step 4:** PASS.
- [ ] **Step 5:** commit «Arquitectura: comparar una línea base con el estado actual».

### Task 3: pantalla «Líneas base», visor y Excel

**Files:**
- Create: `js/lineas-base-ui.js` (`pintarLineasBase(cont, { lineas, integridad, sel, diff, puede: {proponer, cerrar}, acciones })`, `libroLineaBase(XL, lb, diff)`)
- Modify: `js/app.js` (botón `#btn-lineas`, `X.pantalla = 'lineas'`, carga con `listar` + `verificar`, acciones nueva/regenerar/cerrar/comparar/ver/excel/volver; visor `X.congelada = { lb, vista }` → `montarLienzo(cont, dibujarVista(modeloDe(lb), vista), { editable: false })`), `js/formularios.js` (`formularioLineaBase()` nombre obligatorio + descripción), `css/arquitectura.css`.
- Test: `tests/e2e/arquitectura.test.mjs`

Ids: tabla `#tabla-lb`, filas `[data-lb=<id>]`, botones `#btn-nueva-lb`, `[data-regenerar]`, `[data-cerrar]`, `[data-comparar]`, `[data-excel-lb]`, `[data-ver-vista]`, `#btn-volver-lb`, detalle `#lb-detalle`, comparación `#lb-cambios`. Integridad: «Íntegra» / «ALTERADA» (clase `aviso-fl`).

- [ ] **Step 1: e2e** «líneas base: el responsable propone y cierra, se compara, se ve congelada y se exporta»: como eva (resp) en la demo, aprobar no hace falta (la demo ya trae vistas aprobadas; si no, aprobar una como en otras pruebas), Nueva propuesta «Hito 1» → fila «propuesta»; Cerrar → «cerrada», «Íntegra»; renombrar un elemento de una vista incluida → Comparar muestra el cambio con el campo «nombre»; Ver → cabecera «solo lectura» con el nombre antiguo, sin `.editable`; Volver; Excel descarga `linea-base-<id>.xlsx` con las 5 hojas. Segunda prueba: luis (tec) no ve «Nueva propuesta» ni «Cerrar»; marta tampoco; ambos pueden Comparar y Ver.
- [ ] **Step 2:** `npx playwright test tests/e2e/arquitectura.test.mjs -g "líneas base" --trace off` → FAIL.
- [ ] **Step 3:** implementar. **Step 4:** PASS, y `npm run pruebas` verde.
- [ ] **Step 5:** commit «Arquitectura: pantalla Líneas base con visor congelado y Excel».

### Task 4: tutorial, README y cierre

- Paso de tutorial «Líneas base» (sel `#btn-lineas`) en `app.js`; sección README «Líneas base (fase 5.3)» y fila en la tabla de ficheros.
- `npm run pruebas` y `npm run e2e` completos en verde; commit; push de la rama; actualizar el artefacto; pestaña «Casos fase 5.3» en la hoja.
