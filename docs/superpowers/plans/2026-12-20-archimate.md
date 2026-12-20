# ArchiMate: intercambio y notación — plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Exportar e importar el modelo en ArchiMate Open Exchange (`.xml`) y ver las vistas con notación ArchiMate, sin segundo metamodelo.

**Architecture:** `js/archimate.js` (sin DOM) tiene las equivalencias, genera el XML como texto y convierte un árbol XML simple en el mismo «libro» `{elementos, relaciones}` que `leerLibro` del Excel; de ahí `analizar` / `ejecutar` y `dialogoImportar` existentes (generalizados). `dibujo.js` acepta `notacion: 'naf' | 'archimate'`. `app.js` cablea botones, el selector y el `DOMParser`.

**Tech Stack:** JS de navegador (módulos ES), `DOMParser`, node:test, Playwright. Sin bibliotecas nuevas.

**Spec:** `docs/superpowers/specs/2026-12-20-archimate-design.md`

## Global Constraints

- Espacio de nombres `http://www.opengroup.org/xsd/archimate/3.0/`; `xsi` = `http://www.w3.org/2001/XMLSchema-instance`.
- Orden de hijos de `model`: `name`, `elements`, `relationships`, `propertyDefinitions`, `views`. De `element`/`relationship`: `name`, `documentation`, `properties`.
- `identifier` = `'id-' + id` con todo carácter fuera de `[A-Za-z0-9_.-]` cambiado por `_`; nodos de vista `'n-' + vista + '-' + id`, conexiones `'c-' + vista + '-' + id` (mismo saneado).
- Propiedades (nombre exacto): `NAF código`, `NAF tipo`, `NAF relación`, `Estado`, `Capa C3`, `Requisitos`, `NAF transportado por`, y el `nombre` de cada atributo de `ATRIBUTOS` (`Información intercambiada`, `Sentido`, …, `Medio`, `Capacidad`).
- Relación con tipo ArchiMate solo si su par está en `PARES_VALIDOS`; si no, `Association`. Toda relación lleva `NAF relación`.
- Fichero `arquitectura-<proyecto>-archimate.xml`. Notación en `localStorage['arq-notacion']` (`'naf'` por defecto).
- Mensaje de fichero ilegible: «No se pudo leer el fichero como ArchiMate (.xml)».
- No tocar `app/motor/`, `app/vendor/`, páginas del motor ni `app/modulos/requisitos/`.

## Review Focus

- Nombres con `&`, `<`, `>`, comillas y tildes → XML bien formado (sin `parsererror`) y nombres idénticos tras la ida y vuelta.
- Fichero ajeno sin propiedades NAF y con códigos nuevos que chocan con los del modelo → `siguienteId` no repite códigos, ni entre sí ni con el modelo.
- Flow exportado y además la Association `intercambia` del mismo par → al importar, una sola `intercambia` (no «relación repetida»).
- Posiciones negativas guardadas en una vista → `x`/`y` exportados no negativos (se trasladan por `minX`/`minY`).
- Modo ArchiMate con «Color por: Capa C3» elegido → manda la notación (colores ArchiMate) y el selector de color se desactiva.

---

### Task 1: `archimate.js` — equivalencias y exportación

**Files:** Create `app/modulos/arquitectura/js/archimate.js`; Test `tests/arquitectura/archimate.test.mjs`

**Interfaces — Produces:**
- `TIPO_ARCHIMATE: {tipoNaf: xsiType}` (servicio → `'ApplicationService'`; ver `tipoArchimate`), `CAPA_ARCHIMATE: {xsiType: 'estrategia'|'motivacion'|'negocio'|'aplicacion'|'tecnologia'|'implementacion'}`.
- `tipoArchimate(e) → string` (servicio con `capaC3` Core Enterprise Services o Communications Services → `'TechnologyService'`; INF → `'Flow'`).
- `relacionArchimate(r, M) → string` (tabla de la spec y `PARES_VALIDOS`, conjunto de `'<relNaf>|<amDe>|<amA>'`; `descompone` válido si `amDe === amA`; `cumple` válido si `amA === 'Constraint'`).
- `exportarArchimate(M, { proyecto, requisitosDe = () => [] }) → { xml: string, avisos: string[] }`.

- [ ] **Step 1: tests** (modelo pequeño construido en el test, como en `documento.test.mjs`):
  - `tipoArchimate` de cada tipo de la tabla, servicio por capa.
  - `relacionArchimate`: descompone CAP→CAP = `Composition`; descompone OBJ→CAP = `Association`; realiza ROL→ACT = `Assignment`; realiza REC→ACT = `Association`; contribuye = `Realization`; cumple X→EST = `Realization`.
  - XML: empieza por `<?xml`, tiene el espacio de nombres, un `element` por elemento no INF, un `relationship` `Flow` por INF con emisor y receptor (`source`/`target` = ids de los nodos) y propiedades `NAF código`, atributos y `NAF transportado por`; ninguna relación `emite`/`recibe`/`transporta`.
  - INF sin receptor → `element` `BusinessObject` con `NAF tipo` = `informacion` y un aviso.
  - Nombre `A & <B> "c"` aparece escapado (`&amp;`, `&lt;`, `&gt;`, `&quot;`).
  - Vista con posición guardada `{x:-40, y:-10}` → su `node` tiene `x="0"`, `y="0"`; `connection` solo para relaciones exportadas como `relationship`.
  - `Requisitos` = lo que devuelve `requisitosDe(id)` unido por `, `.
- [ ] **Step 2:** `npm run pruebas` → FAIL (módulo no existe).
- [ ] **Step 3:** implementar. Posiciones con `colocarVista(entradaDisposicion(M, vistaId))` (`dibujo.js` / `disposicion.js`), restando `minX`/`minY`. Orden de vistas como `proyectoMarkdown`. Nombre de vista `«<codigoNaf> · <VISTAS[c].nombre> — <vista.nombre>»`.
- [ ] **Step 4:** PASS.
- [ ] **Step 5:** commit «Arquitectura: exportar a ArchiMate (equivalencias y XML)».

### Task 2: `archimate.js` — importación al libro del Excel

**Files:** Modify `js/archimate.js`, `js/importar.js`; Test `tests/arquitectura/archimate.test.mjs`, `tests/arquitectura/importar.test.mjs`

**Interfaces:**
- Consumes: `analizar(M, libro)`, `ejecutar(...)` de `importar.js`; `siguienteId` de `modelo.js`.
- Produces:
  - `arbolDeDocumento(doc) → { nombre, atributos, hijos, texto }` (DOM → árbol; `nombre` = `localName`; atributos por `localName`, así `xsi:type` queda en `atributos.type`). Solo la usa el navegador; en node los tests construyen el árbol a mano.
  - `libroDeArchimate(arbol, M) → { elementos: [fila], relaciones: [fila] }` con las filas que espera `analizar` (`fila`, `tipo`, `codigo`, `nombre`, `descripcion`, `capa`, `at:<clave>`; relaciones `tipo`, `origen`, `destino` por código) y además `hoja` y, en filas descartadas, `motivo`. Lanza el mensaje de fichero ilegible si la raíz no es `model`.
  - En `importar.js`: `analizar` respeta `f.motivo` (la fila sale como error con ese motivo) y copia `f.hoja` a la fila de resultado (elementos y relaciones). Sin `hoja`, como hoy.

- [ ] **Step 1: tests:**
  - Ida y vuelta: `exportarArchimate(M)` → árbol (con `xmlAArbol(texto)`, helper solo del test: tokenizador de etiquetas y atributos para XML bien formado propio, que decodifica `&amp; &lt; &gt; &quot; &apos;`) → `libroDeArchimate` → `analizar(modeloVacio, libro)` → mismos tipos, códigos, nombres, capas y atributos; relaciones `descompone`, `realiza`, `intercambia`, `emite`, `recibe`, `transporta`, `conecta`, `cumple` presentes; `relErrores` 0.
  - Ajeno sin propiedades NAF: `Capability` sin código → código `CAP-000N` siguiente a los del modelo; dos nuevos no se repiten; `Requirement` → error «Requirement: los requisitos van en el módulo Requisitos»; `Artifact` → «Artifact: sin equivalente NAF»; `Composition` Capability→Capability → `descompone`; `Flow` entre dos `BusinessActor` → INF + emite + recibe + intercambia; `Flow` entre `Node`s → error «Flow solo entre nodos».
  - Flow + Association `intercambia` del mismo par → una sola fila `intercambia`.
  - `analizar` con `f.motivo` → error con ese motivo; `hoja` se conserva.
  - Raíz que no es `model` → lanza «No se pudo leer el fichero como ArchiMate (.xml)».
- [ ] **Step 2:** FAIL. **Step 3:** implementar. **Step 4:** `npm run pruebas` PASS (las del Excel siguen verdes).
- [ ] **Step 5:** commit «Arquitectura: importar ArchiMate (al libro del Excel)».

### Task 3: botones, diálogo y e2e de intercambio

**Files:** Modify `js/app.js`, `js/salidas.js`, `js/formularios.js`; Test `tests/e2e/arquitectura.test.mjs`

**Interfaces:**
- `dialogoImportar({ vistas, vista, leerFichero, plantilla, titulo = 'Importar desde Excel', etiqueta = 'Fichero Excel (.xlsx o .xls)', accept = <el de hoy> })`: sin `plantilla`, no se muestra el enlace; la columna «Hoja» usa `x.hoja || 'Elementos'`.
- `crearSalidas` añade `exportarArchimate()` (descarga `arquitectura-<codigo>-archimate.xml`, `application/xml;charset=utf-8`; si hay avisos, `toast` con el primero y cuántos más).
- Botones en la lista de vistas: `#btn-exp-archimate` «Exportar ArchiMate (.xml)» tras «Exportar proyecto (Markdown)»; `#btn-importar-archimate` «Importar ArchiMate…» tras «Importar Excel…» (solo `ed`). Importar = `importarExcel` con `leerFichero` que hace `texto → DOMParser('application/xml')` (si hay `parsererror` o raíz no `model`, el mensaje de fichero ilegible) `→ arbolDeDocumento → libroDeArchimate → analizar`; paso de deshacer «importar ArchiMate».
- Tutorial: añadir a los pasos «Las vistas» y «Exportar» una frase con los dos botones.

- [ ] **Step 1: e2e** `'archimate: exportar e importar en un proyecto vacío da el mismo modelo'`: demo → exportar (capturar la descarga) → validar con `DOMParser` en la página (sin `parsererror`, raíz `model`) → proyecto vacío → importar el fichero → mismos códigos y número de relaciones; Ctrl+Z deshace la importación.
- [ ] **Step 2:** FAIL. **Step 3:** implementar. **Step 4:** PASS (y la e2e del Excel sigue verde).
- [ ] **Step 5:** commit «Arquitectura: botones de exportar e importar ArchiMate».

### Task 4: notación ArchiMate en el lienzo

**Files:** Modify `js/dibujo.js`, `js/app.js`, `js/salidas.js`, `css` del módulo; Test `tests/e2e/arquitectura.test.mjs` (`dibujarVista` no se prueba en node: usa el DOM)

**Interfaces:**
- `dibujarVista(M, vistaId, { colorPor, marcas, notacion = 'naf' })`. Con `'archimate'`: relleno de la caja con el color de `CAPA_ARCHIMATE[tipoArchimate(e)]` (estrategia `#f5deaa`, motivación `#ccccff`, negocio `#ffffb5`, aplicación `#b5ffff`, tecnología `#c9e7b7`, implementación `#ffe0e0`); icono del tipo (`g.icono-am`, 16×16, a la izquierda de la marca de requisitos) en lugar del círculo con letra; aristas con clase `am-<Tipo>` de `relacionArchimate` y sus marcadores (Composition rombo relleno al origen; Realization discontinua y punta hueca; Serving punta abierta; Assignment punto al origen y punta; Association sin punta; Flow discontinua y punta rellena); leyenda con los tipos ArchiMate presentes.
- `X.notacion` desde `localStorage['arq-notacion']`; selector `#sel-notacion` («Notación» NAF / ArchiMate) junto a «Color por»; en ArchiMate, `#sel-color` deshabilitado. Se pasa en todas las llamadas a `dibujarVista` del lienzo, del visor de línea base y de exportar SVG/PNG; **no** en el PDF.

- [ ] **Step 1: tests e2e** (en la página, con `__arq`): con `notacion: 'archimate'`, una caja de Capability tiene relleno `#f5deaa` y un `g.icono-am`; una arista `descompone` CAP→CAP tiene clase `am-Composition`; con `'naf'` todo como hoy. e2e `'notación ArchiMate: el selector repinta y se recuerda al recargar'`.
- [ ] **Step 2:** FAIL. **Step 3:** implementar. **Step 4:** PASS.
- [ ] **Step 5:** commit «Arquitectura: notación ArchiMate en el lienzo».

### Task 5: README y cierre

- [ ] README del módulo: sección «ArchiMate» (exportar, importar, notación, equivalencias en una tabla corta, límites: diagramas y trazas no se importan).
- [ ] `npm run pruebas` y `npm run e2e` completos en verde.
- [ ] Commit «Arquitectura: README de ArchiMate».

## Comprobación final

- Abrir el `.xml` exportado del demo con `DOMParser` en Chromium: sin `parsererror`.
- Ninguna relación exportada con `xsi:type` fuera de `PARES_VALIDOS` salvo `Association` y `Flow` (test de Task 1).
