# Fase 5.2 · Flujos de información L3/P3 — plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Flujos de información (L3) y conexiones físicas (P3) como elementos propios, con catálogo, cobertura, impacto, bloqueantes y Excel.

**Architecture:** El cálculo va en un módulo sin DOM (`js/flujos.js`) sobre el modelo `M`; las altas, bajas y cambios de asignación pasan por el mismo formato de cambios que deshace `altas.js`, ampliado a bajas. La pantalla «Flujos» se pinta como la Matriz, en `salidas.js`/`flujos-ui.js`.

**Tech Stack:** JavaScript ES modules sin bibliotecas externas (CSP), `node --test`, Playwright, XLSX ya incluido en `app/vendor`.

**Spec:** `docs/superpowers/specs/2026-12-20-fase5-flujos-design.md`

## Global Constraints

- No tocar `app/motor/`, `app/vendor/`, las páginas del motor ni `app/modulos/requisitos/`; lo que necesite el motor va a `MOTOR-ORIGEN.md` «Cambios pendientes para Modular».
- Sin bibliotecas externas. Todo texto que se pinta, escapado con `esc`.
- Nombres y textos de la interfaz en español; nombres NAF en inglés entre paréntesis.
- Valores fijos: criticidad `Baja · Media · Alta · Crítica`; clasificación `SIN CLASIFICAR · DIFUSIÓN LIMITADA · CONFIDENCIAL · RESERVADO · SECRETO`; sentido `unidireccional · bidireccional`; horizonte `Actual · Objetivo · Actual y objetivo` (defecto `Actual y objetivo`).
- Etiquetas fijas: «SIN ASIGNAR», «HUÉRFANO», «1 ruta», «N rutas (redundante)», «Si cae», «Convertir enlaces directos», «Flujos», `flujos-<proyecto>.xlsx`.
- Cada acción que cambia datos deja un único paso de deshacer.
- `npm run pruebas` y `npm run e2e` en verde al cerrar cada tarea que los toque.

## Review Focus

- Datos ya existentes con «se conecta con» directo entre recursos: deben seguir abriéndose, dibujándose y saliendo como aviso «enlace directo sin convertir», nunca como error «relación no permitida» ni como bloqueante.
- Borrar un nodo, un flujo o una conexión con relaciones: las tablas no deben romperse con extremos inexistentes (cuentan como «sin dueño» / «mal formada»).
- Deshacer una asignación o una conversión después de que otro usuario haya cambiado esas relaciones: no se toca nada y se avisa.
- Flujo bidireccional A↔B junto a un unidireccional B→A con la misma información: duplicado.
- Modelo grande (≈300 flujos, 60 conexiones): la pantalla Flujos y los avisos se calculan sin bloquear (prueba de tiempo < 200 ms en el cálculo).

---

### Task 1: Catálogo, atributos y relaciones nuevas

**Files:**
- Modify: `app/modulos/arquitectura/js/catalogo.js`, `js/almacen.js` (`crearElemento`), `modulo.json` (añadir `trazas.objetos.flujo`; la conexión usa la categoría `recurso`, que ya existe)
- Test: `tests/arquitectura/modelo.test.mjs`, `tests/arquitectura/almacen.test.mjs`

**Interfaces:**
- Produces: `TIPOS.informacion` con `nombre: 'Flujo de información'`, `trazable: 'flujo'`; `TIPOS.conexion` con `trazable: 'recurso'`. `RELACIONES.emite` («emite», nodo→informacion), `RELACIONES.recibe` («recibe», informacion→nodo), `RELACIONES.transporta` («transporta», conexion→informacion), `RELACIONES.conecta` («se conecta con»: recurso|plataforma → conexion y conexion → recurso|plataforma). `VISTAS.P3.tipos = ['recurso','plataforma','conexion']`. `export const ATRIBUTOS = { informacion: [...campos], conexion: [...] }` con, por campo, `{ clave, nombre, valores? }`, y `export const HORIZONTES, CRITICIDADES, CLASIFICACIONES, SENTIDOS`. `export const esEnlaceDirecto = (r, M) =>` «conecta» entre dos recursos/plataformas. `crearElemento({ ..., atributos = {} })` guarda `atributos` (objeto, copia).

- [ ] **Step 1: tests** — `relacionPermitida('emite','nodo','informacion')` true y `('emite','informacion','nodo')` false; `('recibe','informacion','nodo')`; `('transporta','conexion','informacion')`; `('conecta','recurso','conexion')` y `('conecta','conexion','plataforma')` true; `('conecta','recurso','recurso')` false; `esEnlaceDirecto` true para una «conecta» recurso→recurso; `crearElemento({tipo:'informacion', ..., atributos:{criticidad:'Alta'}})` devuelve y guarda `atributos.criticidad === 'Alta'`, y sin `atributos` guarda `{}`.
- [ ] **Step 2:** `npm run pruebas` → FAIL en esas pruebas.
- [ ] **Step 3:** implementar. Ruling previsto: «conecta» admite los dos sentidos con la conexión en medio para que la disposición en capas la coloque entre sus extremos (el diseño solo dice «recurso/plataforma → conexión»).
- [ ] **Step 4:** `npm run pruebas` → PASS (las pruebas antiguas que usen «conecta» entre recursos se ajustan a `esEnlaceDirecto`).
- [ ] **Step 5:** commit «Arquitectura: tipos y relaciones de flujos y conexiones».

### Task 2: `js/flujos.js` — catálogo, cobertura, impacto y calidad

**Files:**
- Create: `app/modulos/arquitectura/js/flujos.js`
- Test: `tests/arquitectura/flujos.test.mjs`

**Interfaces:**
- Consumes: Task 1.
- Produces (todas puras sobre `M`):
  - `extremosFlujo(M, flujoId) → { emisores:[id], receptores:[id] }`
  - `needlineDe(M, flujoId) → relId|null` (una «intercambia» entre emisor y receptor en cualquier sentido)
  - `extremosConexion(M, cnxId) → [id]`
  - `catalogoFlujos(M) → [{ id, codigo, nombre, origen, destino, sentido, contenido, needline, criticidad, periodicidad, latencia, volumen, clasificacion, escenario, horizonte }]` (origen/destino: elemento o null; ordenado por código)
  - `coberturaFlujos(M) → [{ flujo, enlaces:[cnx], estado:'SIN ASIGNAR'|'1 ruta'|'N rutas (redundante)' }]` (en el texto, N es el número)
  - `impactoConexiones(M) → { conexiones:[{ conexion, extremos, flujos, huerfano, siCae:[flujo] }], recursosHuerfanos:[el] }` — `siCae`: flujos cuya única ruta es esa conexión, ordenados por criticidad (Crítica primero). `recursosHuerfanos`: recursos/plataformas de alguna vista P3 que no son extremo de ninguna conexión con flujos.
  - `bloqueantes(M) → [{ regla, elemento, texto, nivel:'error', relacionados:[id] }]` con reglas `nodo-aislado`, `flujo-sin-dueno`, `flujo-duplicado`, `flujo-contradictorio`, `horizonte-incoherente`, `conexion-mal-formada`.
  - `enlacesDirectos(M) → [rel]`

- [ ] **Step 1: tests** (modelo construido a mano con un helper como `modelo()` de `importar.test.mjs`):
  - catálogo: un flujo con emisor N1, receptor N2 y atributos → fila con esos valores y `needline` igual a la «intercambia» N2→N1 (sentido inverso también vale); sin needline → `null`.
  - cobertura: 0 enlaces → «SIN ASIGNAR»; 1 → «1 ruta»; 2 → «2 rutas (redundante)».
  - impacto: conexión sin flujos → `huerfano`; flujo Crítico con una sola ruta aparece en `siCae` de esa conexión y no en la otra cuando tiene dos; recurso de una P3 sin conexión con flujos → `recursosHuerfanos`.
  - bloqueantes: nodo de una vista L3 sin needline ni flujo → `nodo-aislado` (un nodo que no está en ninguna L3 no cuenta); flujo sin receptor → `flujo-sin-dueno`; dos receptores → `flujo-sin-dueno`; mismo emisor, receptor, «Órdenes» vs «ordenes» y escenario → `flujo-duplicado`; bidireccional A↔B y unidireccional B→A misma información → `flujo-duplicado`; igual pero distinta clasificación → `flujo-contradictorio` y no `flujo-duplicado`; flujo `Actual` con todas sus conexiones `Objetivo` → `horizonte-incoherente`, y flujo `Objetivo` sobre conexión `Actual` → nada; conexión con un extremo → `conexion-mal-formada`; elementos `Retirado` no cuentan.
  - rendimiento: 300 flujos y 60 conexiones → `catalogoFlujos`+`coberturaFlujos`+`impactoConexiones`+`bloqueantes` en < 200 ms.
- [ ] **Step 2:** `node --test tests/arquitectura/flujos.test.mjs` → FAIL (no existe el módulo).
- [ ] **Step 3:** implementar con índices por relación (Map de/a) construidos una vez por llamada.
- [ ] **Step 4:** PASS; `npm run pruebas` PASS.
- [ ] **Step 5:** commit «Arquitectura: cálculo de flujos, cobertura, impacto y bloqueantes».

### Task 3: Operaciones con deshacer (alta de flujo, asignar, convertir)

**Files:**
- Modify: `app/modulos/arquitectura/js/altas.js`; Create: operaciones en `js/flujos.js` (o `js/flujos-ops.js` si `flujos.js` pasa de ~250 líneas)
- Test: `tests/arquitectura/flujos.test.mjs` (con `IoSimulado` + `abrirModelo` + `crearDisposicion`, como `importar.test.mjs`)

**Interfaces:**
- Consumes: Task 1, `crearDisposicion().anotar/deshacer/rehacer`.
- Produces:
  - Formato de cambio de **baja**: `{ clave, doc, antes: obj, despues: undefined }`. `aplicarAltas` lo deshace restaurando `antes` (`almacen.restaurar`) y lo rehace borrando; comprueba antes de escribir que el documento sigue como estaba (deshacer: no existe; rehacer: igual a `antes`) y si no, `ErrorCambiado`. En un lote, altas y bajas se aplican en el orden que toque (deshacer en orden inverso).
  - `crearFlujo(almacen, { datos, emisor, receptor, quien }) → { flujo, cambios }`: crea el elemento `informacion`, «emite», «recibe» y, si no hay needline, una «intercambia» emisor→receptor.
  - `asignarConexiones(almacen, flujoId, cnxIds) → { cambios }`: crea las «transporta» que faltan y borra las que sobran.
  - `convertirEnlacesDirectos(almacen, { quien }) → { creados, cambios }`: por cada enlace directo A→B crea una conexión `CNX-n` (n siguiente libre entre los códigos CNX-), «conecta» A→CNX y CNX→B, la mete en las vistas P3 donde estaban A y B, y borra la directa.
- [ ] **Step 1: tests** — crear flujo sin needline crea 4 documentos y deshacer los quita todos; con needline previa crea 3; asignar [c1,c2] y luego [c2] borra la de c1, deshacer la repone con el mismo id; rehacer la vuelve a borrar; si otro usuario borra a mano la «transporta» de c2 después, deshacer no toca nada (`false`); convertir 2 enlaces directos deja 2 conexiones con 2 extremos cada una, 0 enlaces directos, y deshacer devuelve las relaciones directas con sus ids y quita las conexiones de la vista.
- [ ] **Step 2:** FAIL. **Step 3:** implementar. **Step 4:** `npm run pruebas` PASS. **Step 5:** commit «Arquitectura: alta de flujos, asignación y conversión con deshacer».

### Task 4: Validación y bloqueo de revisión/aprobación

**Files:**
- Modify: `js/validacion.js`, `js/app.js` (`v-revision`, `v-aprobar`)
- Test: `tests/arquitectura/validacion.test.mjs`, e2e en `tests/e2e/arquitectura.test.mjs`

**Interfaces:**
- Consumes: `bloqueantes`, `enlacesDirectos`, `esEnlaceDirecto`.
- Produces: `validar` añade los bloqueantes (nivel `error`) y un aviso `enlace-directo` («El enlace REL-x entre A y B es directo: conviértelo en conexión física») y deja de dar `relacion-no-permitida` para los enlaces directos. `export function bloqueantesDeVista(M, vistaId, avisos) → [aviso]`: los de nivel `error` de reglas de flujos cuyo `elemento` o `relacionados` está en la vista, solo para L3 y P3.
- [ ] **Step 1: tests** — enlace directo → aviso `enlace-directo`, no `relacion-no-permitida`; flujo sin receptor → error `flujo-sin-dueno`; `bloqueantesDeVista` de una L3 con ese emisor lo devuelve y el de una C1 devuelve `[]`. E2e: con un flujo sin receptor en la L3 abierta, «Enviar a revisión» no cambia el estado y el aviso dice «No se puede enviar a revisión: 1 bloqueante» y lo lista.
- [ ] **Step 2:** FAIL. **Step 3:** implementar (el botón sigue visible; al pulsarlo, si hay bloqueantes, `toast` de error y nada cambia; lo mismo en «Aprobar»). **Step 4:** PASS. **Step 5:** commit «Arquitectura: bloqueantes de flujos en Avisos y en la aprobación».

### Task 5: Formularios y fichas

**Files:**
- Modify: `js/formularios.js` (`formularioElemento` con atributos por tipo; nuevo `formularioFlujo`; nuevo `dialogoAsignar`), `js/panel.js`
- Test: e2e

**Interfaces:**
- Produces: `formularioElemento(el, { tiposPermitidos, M })` muestra los campos de `ATRIBUTOS[tipo]` (select si hay `valores`, input si no; escenario con `<datalist>` de los escenarios usados en `M`) y devuelve `atributos`. `formularioFlujo({ M, flujo? }) → { datos, emisor, receptor }|null` (emisor y receptor entre los nodos; obligatorios y distintos). `dialogoAsignar({ M, flujo }) → [cnxId]|null` (casillas con las conexiones, marcadas las actuales).
- Panel: nodo → «Flujos que emite» y «Flujos que recibe»; flujo → atributos, origen, destino, needline, «Transportado por» (+ botón «Asignar» para editores); conexión → atributos, extremos, «Transporta».
- [ ] **Step 1: e2e** — editar una conexión, poner medio «SATCOM» y horizonte «Objetivo», recargar y verlo en la ficha; la ficha de un nodo lista el flujo que emite; «Asignar» en la ficha de un flujo con dos conexiones deja «2 rutas (redundante)» en la ficha y Ctrl+Z lo vuelve a dejar como estaba.
- [ ] **Step 2:** FAIL. **Step 3:** implementar. **Step 4:** PASS. **Step 5:** commit «Arquitectura: atributos de flujos y conexiones en formularios y fichas».

### Task 6: Pantalla «Flujos», etiqueta en L3, P3 con conexiones y Excel

**Files:**
- Create: `js/flujos-ui.js` (pinta las cuatro pestañas y exporta el libro); Modify: `js/app.js` (botón «Flujos», `X.flujos`, botón «Convertir enlaces directos» en la cabecera de P3), `js/dibujo.js` (etiqueta «N flujos» en las «intercambia»), `js/exportar.js` (estilo de la etiqueta en SVG/PNG), `css/arquitectura.css`
- Test: e2e, `tests/arquitectura/exportar.test.mjs` si cambia el SVG

**Interfaces:**
- Consumes: Tasks 2–5, `cargarXlsx`, `descargar`.
- Produces: `pintarFlujos(cont, { M, pestaña, puede, acciones })` con pestañas `#fl-catalogo`, `#fl-cobertura`, `#fl-impacto`, `#fl-calidad`, tablas `#tabla-fl-<pestaña>`; botón `#btn-fl-excel` que baja `flujos-<proyecto>.xlsx` con hojas «Catálogo L3», «Cobertura L3-P3», «Impacto P3-L3», «Calidad». En Catálogo, editores: `#btn-nuevo-flujo`, y en cada fila «Editar», «Asignar» y «Borrar». Filtro por escenario (`select`) y texto.
- [ ] **Step 1: e2e** — luis crea dos nodos y una L3, «Nuevo flujo» N1→N2 «Órdenes» Crítica; el catálogo lo lista con needline creada y la flecha de la L3 dice «1 flujo»; Cobertura dice «SIN ASIGNAR»; crea una P3 con dos recursos y una conexión (paleta), asigna el flujo: Cobertura «1 ruta», Impacto muestra el flujo en «Si cae» en rojo; la descarga se llama `flujos-….xlsx` y tiene las cuatro hojas; con un enlace directo cargado por código, la P3 muestra «Convertir enlaces directos» y al pulsarlo la vista dibuja la caja CNX-1 y Avisos ya no lo lista; marta ve «Flujos» pero no «Nuevo flujo» ni «Convertir enlaces directos».
- [ ] **Step 2:** FAIL. **Step 3:** implementar. **Step 4:** PASS. **Step 5:** commit «Arquitectura: pantalla Flujos, etiquetas en L3 y conexiones en P3».

### Task 7: Demo, tutorial, README y suites

**Files:**
- Modify: `js/demo.js`, `js/app.js` (tutorial), `README.md`, `MOTOR-ORIGEN.md` (solo si Requisitos no acepta la categoría `flujo`)
- Test: `tests/arquitectura/demo.test.mjs`

- [ ] **Step 1: test** — la demo crea una L3 con 4 nodos y 6 flujos y una P3 con 3 recursos, 1 plataforma y 3 conexiones; `coberturaFlujos` tiene exactamente 1 «SIN ASIGNAR» y 1 redundante; `impactoConexiones` tiene 1 huérfana; `bloqueantes` tiene exactamente 1 `flujo-duplicado`.
- [ ] **Step 2:** FAIL. **Step 3:** implementar; tutorial: paso «Flujos» (sel `#btn-flujos`); README: sección «Flujos de información (fase 5.2)» y `js/flujos.js`, `js/flujos-ui.js` en la tabla. Comprobar en el navegador que una traza de un flujo a un requisito se guarda y se ve en Requisitos; si no, ruling y `MOTOR-ORIGEN.md`.
- [ ] **Step 4:** `npm run pruebas && npm run e2e` → todo PASS.
- [ ] **Step 5:** commit «Arquitectura: demo, tutorial y README de flujos».

## Después del plan

Revisión de la rama, actualizar el artefacto «Arquitectura · prueba del módulo», pestaña «Casos fase 5.2» en la hoja, subir la rama; `main` solo con permiso; después, diseño de la pieza 3 (líneas base).
