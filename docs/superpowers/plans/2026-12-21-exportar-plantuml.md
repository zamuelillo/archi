# Ventana «Exportar» y exportación a PlantUML: plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Objetivo:** sacar las vistas de Arquitectura como texto PlantUML (`.puml`) y reunir todas las exportaciones del módulo en una sola ventana «Exportar».

**Arquitectura:**
- Un módulo nuevo `js/plantuml.js`, sin DOM, genera el texto. Reutiliza `tipoArchimate` y `relacionArchimate` de `archimate.js`, y `elementosDeVista` y `relacionesDeVista` de `modelo.js`.
- `salidas.js` añade la descarga.
- `formularios.js` añade `dialogoExportar`. `app.js` cambia los botones sueltos por dos «Exportar…» que abren esa ventana.

**Tecnologías:** JavaScript ES módulos del navegador, `node:test`, Playwright (e2e) y PlantUML 1.2025.4 con Java. PlantUML y Java solo se usan en las pruebas.

**Diseño:** `docs/superpowers/specs/2026-12-21-exportar-plantuml-design.md`

## Restricciones globales

- No se añaden librerías a la app (CSP). No se tocan `app/motor/`, `app/vendor/` ni `app/modulos/requisitos/`.
- Nada de identificadores de modelo en commits ni en ficheros. Los commits terminan con:
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`
  `Claude-Session: https://claude.ai/code/session_01KUWta2Bg3f5RYg8uLr7EBc`
- Todos los textos visibles van en castellano.
- Nombres de fichero:
  - Vista: `vista-<NAF>-<id>.puml`, como hoy (`nombreFichero`).
  - Proyecto: `arquitectura-<código>.puml`.
- Las descargas pasan por `descargar()`, que ya sirve para el navegador, el escritorio y Android.
- Comandos de prueba:
  - Unitarias: `npm run pruebas`.
  - e2e: `npm run e2e`.
  - Antes de terminar, las dos suites completas en verde.

## Puntos de revisión

1. **Una etiqueta hostil.** Un nombre con `"`, un salto de línea, `\r`, un tabulador y `!include /etc/passwd` debe quedar en una sola línea, entre comillas y sin ninguna línea que empiece por `!` (Tarea 1, prueba «saneado»).
2. **Un id con caracteres raros** (`VIS 1/ñ`, guiones). El id PlantUML debe ser `[A-Za-z0-9_]+` y dos ids distintos no deben colisionar tras sanearlos: se añade un sufijo `_2` si colisionan (Tarea 1, prueba «ids»).
3. **Un flujo sin receptor dentro de una vista L3.** Debe salir como caja y dar el aviso, sin romper el diagrama (Tarea 1).
4. **Abrir la ventana sin vista activa** (en Matriz). «Vista actual» debe estar deshabilitado y Proyecto elegido (Tarea 2, e2e).
5. **Cancelar el PDF.** Elegir «Documento PDF», cambiar a otro formato y exportar no debe pedir el origen; el selector solo se ve con PDF (Tarea 2, e2e).

---

### Tarea 1: `js/plantuml.js`, el texto PlantUML

**Ficheros:**
- Crear: `app/modulos/arquitectura/js/plantuml.js`
- Crear: `tests/arquitectura/plantuml.test.mjs`
- Crear: `tests/arquitectura/plantuml-real.test.mjs`
- Modificar: `.gitignore` (añadir `tests/.cache/`)

**Interfaces:**
- Usa:
  - `tipoArchimate(e)` y `relacionArchimate(r, M)` de `archimate.js`.
  - `elementosDeVista(M, id)` y `relacionesDeVista(M, id)` de `modelo.js`.
  - `VISTAS` y `TIPOS` de `catalogo.js`. `TIPOS[t].fila` da la fila NAF.
- Produce: `exportarPlantuml(M, { vistas = null, notacion = 'naf', proyecto = '', fecha = '', requisitosDe = () => [] }) → { texto, avisos }`.
  - `vistas`: lista de ids, o `null` para todas en orden `porVista`.
  - `requisitosDe(id)`: lista de textos.

- [ ] **Paso 1: escribir las pruebas que fallan** (`plantuml.test.mjs`). Reutilizan el `modelo()` de `archimate.test.mjs`, copiado a la prueba: CAP-1 se llama `A & <B> "c"`, VIS-1 es C1 y VIS-2 es L3. Pruebas:
  - `'una vista: bloque, título y cajas NAF'`. Con `exportarPlantuml(M, { vistas: ['VIS-1'] })`:
    - el texto empieza por `@startuml VIS_1\n` y acaba en `@enduml\n`;
    - contiene `title C1 · ` y `(Aprobado)`;
    - contiene `rectangle "C-1\nA & <B> 'c'" <<capacidad>> as e_CAP_1`;
    - contiene `e_CAP_1 *-- e_CAP_2 : descompone`;
    - contiene `skinparam rectangle<<capacidad>>` con `BackgroundColor #2f7fd8`.
  - `'saneado: una etiqueta no puede inyectar órdenes'`. Un elemento con nombre `x"\r\n!include /etc/passwd\tz`:
    - ninguna línea cumple `/^\s*!/` en notación NAF;
    - en ArchiMate, la única línea que empieza por `!` es `!include <archimate/Archimate>`.
  - `'ids: saneados y sin colisión'`. Dos elementos con ids `A-1` y `A_1`: sus ids PlantUML son distintos, y los dos cumplen `/^e_[A-Za-z0-9_]+$/`.
  - `'requisitos como comentario'`. Con `requisitosDe: id => id === 'CAP-1' ? ['REQ-1', 'REQ-2'] : []`, el texto contiene la línea `' C-1: REQ-1, REQ-2`.
  - `'flujos: con emisor y receptor es flecha; sin ellos, caja y aviso'`. Se añaden NOD-1 y NOD-2, INF-1 e INF-2 a VIS-2.
    - NAF: contiene `e_NOD_1 --> e_NOD_2 : X-1 Nombre X-1`, y no contiene `as e_INF_1`.
    - ArchiMate: contiene `Rel_Flow(e_NOD_1, e_NOD_2,`.
    - INF-2 sale como caja (`as e_INF_2` en NAF).
    - `avisos` tiene una entrada que cumple `/X-2/`.
  - `'notación ArchiMate: include, macros por capa y relaciones'`:
    - contiene `!include <archimate/Archimate>`, `Strategy_Capability(e_CAP_1, "C-1\nA & <B> 'c'")` y `Rel_Composition(e_CAP_1, e_CAP_2, "descompone")`;
    - en una vista con REC-1 (Node) y EST-1, contiene `Technology_Node(` y `Motivation_Constraint(`.
  - `'vista vacía y proyecto completo'`:
    - una vista sin elementos contiene `note "Vista sin elementos" as N1`;
    - `exportarPlantuml(M)` tiene tantos `@startuml` como vistas, con C1 antes que L3;
    - la primera línea tras cada `@startuml` es el `title`.

- [ ] **Paso 2: ejecutar.** `node --test tests/arquitectura/plantuml.test.mjs`. Esperado: falla porque el módulo no existe.

- [ ] **Paso 3: implementar `exportarPlantuml`** en `plantuml.js`.
  - Etiqueta: `"<código>\n<nombre>"`. Saneado: `[\r\n\t]` pasa a espacio, `"` pasa a `'` y se quitan los controles `[\u0000-\u001f\u007f]`.
  - Id: `e_` + id con `[^A-Za-z0-9_]` cambiado a `_`, más `_2`, `_3`… si colisiona dentro del bloque. El nombre del bloque se sanea igual, sin `e_`.
  - Cabecera:
    - `title <NAF> · <VISTAS[c].nombre> — <nombre> (<estado>)`;
    - `' <proyecto> · <fecha>` si hay proyecto.
  - Orden de los elementos: `porCodigo`.
  - Flujos: igual que `exportarArchimate` (líneas 87-94): emisor y receptor de tipo nodo, y las relaciones `emite`, `recibe` y `transporta` del flujo no se emiten. El aviso usa el mismo texto que ArchiMate, con «PlantUML» en vez de «Business Object»: `El flujo X no tiene emisor y receptor: se exporta como caja.`
  - NAF:
    - Un `skinparam rectangle<<tipo>> { BackgroundColor <COLOR_FILA de su fila> FontColor #ffffff }` por tipo usado. `COLOR_FILA` se exporta desde `dibujo.js`.
    - `descompone` usa `*--`; el resto, `-->`. La etiqueta es el nombre del tipo de relación (`r.tipo`).
  - ArchiMate:
    - Macro de elemento: una tabla fija tipo ArchiMate → macro, con los nombres comprobados en el diseño:
      - Capability → `Strategy_Capability`
      - Goal → `Motivation_Goal`; Constraint → `Motivation_Constraint`
      - BusinessActor/Role/Function/Object → `Business_Actor/Role/Function/Object`
      - ApplicationComponent/Service/Interface → `Application_Component/Service/Interface`
      - Node → `Technology_Node`; TechnologyService → `Technology_Service`; CommunicationNetwork → `Technology_CommunicationNetwork`
      - Equipment → `Physical_Equipment`; Plateau → `Implementation_Plateau`
      - cualquier otro → `Grouping`
    - Relación: `Rel_<relacionArchimate>`.

- [ ] **Paso 4: ejecutar.** `node --test tests/arquitectura/plantuml.test.mjs`. Esperado: pasa.

- [ ] **Paso 5: prueba con PlantUML real** (`plantuml-real.test.mjs`).
  - Jar: `process.env.PLANTUML_JAR`, o `tests/.cache/plantuml-1.2025.4.jar`, que se descarga con `curl -sfL` desde `https://repo1.maven.org/maven2/net/sourceforge/plantuml/plantuml/1.2025.4/plantuml-1.2025.4.jar` si falta.
  - Si no hay `java` o la descarga falla: `t.skip('sin Java o sin PlantUML')`.
  - Prueba `'PlantUML dibuja la demo en las dos notaciones'`:
    - siembra la demo como `demo.test.mjs` (IoSimulado, `sembrarDemo`, `abrirModelo`);
    - escribe `exportarPlantuml(M, { notacion })` en un directorio temporal;
    - ejecuta `java -jar <jar> -Playout=smetana -tsvg -failfast2 <fichero>`;
    - comprueba que sale con código 0 y que hay tantos `.svg` como vistas (6).

- [ ] **Paso 6: ejecutar.** `node --test tests/arquitectura/plantuml-real.test.mjs`, y después `npm run pruebas`. Esperado: todo pasa. La prueba real no puede salir omitida en este entorno.

- [ ] **Paso 7: commit.** «Arquitectura: exportación a PlantUML (texto .puml)».

### Tarea 2: ventana «Exportar», que sustituye a los botones sueltos

**Ficheros:**
- Modificar: `app/modulos/arquitectura/js/formularios.js` (`dialogoExportar`)
- Modificar: `app/modulos/arquitectura/js/app.js` (botones, tutorial, `abrirExportar`)
- Modificar: `app/modulos/arquitectura/js/salidas.js` (`generarDocumento` sigue en app.js; aquí solo `exportarPlantuml`)
- Modificar: `tests/e2e/arquitectura.test.mjs`, `tests/e2e/android.test.mjs`
- Modificar: `app/modulos/arquitectura/README.md`

**Interfaces:**
- Usa: `exportarPlantuml` de la Tarea 1; `exportarVista`, `exportarProyecto`, `exportarArchimate` y `exportarExcel` de `salidas.js`; `generarDocumento` de `app.js`.
- Produce:
  - `dialogoExportar({ vista: {codigoNaf, nombre} | null, alcance: 'vista' | 'proyecto', notacion: 'naf' | 'archimate', lineas: [{id, nombre}] }) → Promise<{ alcance, formato, origen? } | null>`.
    - Valores de `formato`: `svg | png | md | puml` (vista) y `md | archimate | puml | pdf | excel` (proyecto).
    - `origen` solo con `pdf`.
  - En `salidas.js`: `exportarPlantuml(alcance: 'vista' | 'proyecto') → Promise<avisos[]>`.
  - `generarDocumento(origen)` recibe el origen ya elegido y deja de abrir `dialogoDocumento`. `dialogoDocumento` se borra si nadie más lo usa.

- [ ] **Paso 1: escribir las e2e que fallan.**
  - Un ayudante `exportar(page, { desde: 'nav' | 'vista', alcance, formato, origen })`:
    1. pulsa `#btn-exportar` (barra lateral) o `#btn-exportar-vista` (barra de la vista);
    2. marca `input[name="alcance"][value=…]` y `input[name="formato"][value=…]`;
    3. elige `select[name="origen"]` si hace falta;
    4. pulsa `#f-ok` y devuelve la descarga.
  - Las pruebas que pulsaban `#btn-exp-svg`, `#btn-exp-png`, `#btn-exp-md`, `#btn-exp-proyecto`, `#btn-exp-archimate` y `#btn-doc-pdf` (líneas 375-386, 538, 1404, 1457, 1475, 1720-1728 y android.test.mjs:21) pasan por el ayudante. Sus comprobaciones no cambian.
  - Pruebas nuevas:
    - `'exportar: la ventana abre con el alcance de donde se pulsa'`. Desde la vista, `alcance=vista` está marcado y el texto incluye `C1`. Desde la barra lateral, el alcance es `proyecto`.
    - `'exportar: sin vista abierta, Vista actual está deshabilitado'`. Tras `#btn-matriz`, `input[value=vista]` está `disabled` y `proyecto` marcado.
    - `'exportar: el origen solo aparece con PDF'`. `select[name="origen"]` está oculto con `md`, visible con `pdf`, y oculto otra vez al volver a `md`. Exportar `md` descarga `.md` sin pedir el origen.
    - `'exportar: la línea Notación solo con SVG, PNG y PlantUML, y dice cuál'`. Con `#sel-notacion` en archimate, el texto contiene `ArchiMate`.
    - `'exportar: PlantUML de la vista y del proyecto'`:
      - vista: nombre `vista-C1-<id>.puml`, el texto empieza por `@startuml`, y en notación ArchiMate contiene `!include <archimate/Archimate>`;
      - proyecto: nombre que cumple `/^arquitectura-.+\.puml$/`, con un `@startuml` por vista.
    - `'exportar: matriz Excel desde la ventana'`: el nombre acaba en `.xlsx`.
  - Comprobar que ya no existen `#btn-exp-svg`, `#btn-exp-proyecto` ni `#btn-doc-pdf`.

- [ ] **Paso 2: ejecutar.** `node --test --test-name-pattern="exportar|exportación|archimate|documento|android" tests/e2e/*.test.mjs`. Esperado: falla porque falta `#btn-exportar`.

- [ ] **Paso 3: implementar.**
  - `dialogoExportar` con `dialogo()`:
    - Dos grupos de radios `alcance` y `formato`. La lista de formatos se repinta al cambiar el alcance.
    - Etiquetas:
      - SVG: «Imagen SVG»;
      - PNG: «Imagen PNG»;
      - md de vista: «Markdown»;
      - md de proyecto: «Markdown (vistas aprobadas)»;
      - archimate: «ArchiMate (.xml)»;
      - puml de vista: «PlantUML (.puml)»;
      - puml de proyecto: «PlantUML (.puml), todas las vistas»;
      - pdf: «Documento PDF»;
      - excel: «Matriz de trazabilidad (Excel)».
    - `select[name="origen"]` con las opciones actuales de `dialogoDocumento`, visible solo con `pdf`.
    - `<p class="small muted" id="f-notacion">Notación: NAF</p>` (o `ArchiMate`), visible solo con svg, png y puml.
    - El botón dice «Exportar».
  - En `app.js`:
    - `#btn-exportar` sustituye a los tres botones de la barra lateral (título «Exportar la vista o el proyecto»).
    - `#btn-exportar-vista` sustituye a SVG, PNG y Markdown de la barra de la vista.
    - Los dos llaman a `abrirExportar(alcance)`: calcula las líneas cerradas e íntegras como hace hoy `generarDocumento`, abre la ventana y reparte el resultado. Los avisos de ArchiMate y PlantUML van al toast, igual que en `app.js:176`.
    - Los pasos del tutorial que señalaban `#btn-exp-proyecto` y `#btn-doc-pdf` pasan a `#btn-exportar`, con el texto adaptado.
  - En `salidas.js`, `exportarPlantuml(alcance)`:
    - usa `requisitosDe` como en `exportarArchimate`, `notacion()`, el título del proyecto y la fecha `YYYY-MM-DD`;
    - descarga con el tipo `text/plain;charset=utf-8`.
  - README: la sección de exportación describe la ventana y PlantUML.

- [ ] **Paso 4: ejecutar** el mismo comando que en el paso 2, y después `npm run e2e` y `npm run pruebas`. Esperado: todo pasa.

- [ ] **Paso 5: commit.** «Arquitectura: ventana Exportar con todas las salidas y PlantUML».
