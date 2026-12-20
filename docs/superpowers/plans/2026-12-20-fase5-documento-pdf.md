# Documento de arquitectura en PDF — plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Generar un PDF técnico de la arquitectura (estado actual o línea base cerrada) con portada, índice, vistas con diagrama y anexos.

**Architecture:** `js/documento.js` (sin DOM) arma el contenido como datos (secciones, tablas de texto); `js/pdf.js` lo pinta con jsPDF + autotable a partir de ese contenido y de las imágenes de los diagramas; `app.js` carga el generador bajo demanda, pide el origen, dibuja cada vista a PNG con `dibujarVista` + `svgAPng` y descarga.

**Tech Stack:** jsPDF y jspdf-autotable de `app/vendor/`, node:test, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-20-fase5-documento-pdf-design.md`

## Global Constraints

- Orden de vistas C, S, L, P, A y luego código NAF e id (como `proyectoMarkdown`).
- Origen línea base: todo desde `modeloDe(lb)` y `lb.trazas`; nada del modelo actual.
- Texto pasa por `pdfTexto(s)`: «→» → «->», y cualquier carácter fuera de WinAnsi → «?».
- Fichero `arquitectura-<proyecto>.pdf` o `arquitectura-<proyecto>-<id>.pdf`.
- No tocar `app/motor/`, `app/vendor/`, páginas del motor ni `app/modulos/requisitos/`.

## Review Focus

- Vista sin elementos o con un diagrama muy alto/ancho → cabe en la página (escalado), no se corta.
- Textos largos (descripción, supuestos) → saltan de línea y de página, no se salen.
- Nombre con «→», comillas, emojis → el PDF se genera y el texto es legible.
- Proyecto sin vistas aprobadas → aviso, sin descarga.
- Línea base con un elemento ya borrado del modelo actual → aparece en el documento.

---

### Task 1: `documento.js` — contenido del documento

**Files:** Create `js/documento.js`; Test `tests/arquitectura/documento.test.mjs`

**Interfaces — Produces:**
- `pdfTexto(s) → string`
- `contenidoDocumento(M, { reqs, proyecto, origen: { tipo: 'actual' } | { tipo: 'linea', lb }, autor, fecha }) → { portada: { titulo, proyecto, origen, fecha, autor }, vistas: [{ id, titulo, proposito, elementos: [[...5 celdas]], trazabilidad: [[...5 celdas]], supuestos, avisos: [string] }], anexos: [{ titulo, cabecera, filas }] }` (con `tipo: 'linea'` usa `modeloDe(lb)` y `lb.trazas`; anexo D solo con línea base).

- [ ] Step 1: tests: orden C,S,L,P; solo aprobadas (actual); línea base usa el modelo congelado (elemento borrado en el actual sigue apareciendo; elemento nuevo en el actual no aparece); anexos A–C (y D con línea base, con las excluidas); `pdfTexto('A → B 😀')` = `'A -> B ?'`; sin aprobadas → `vistas: []`.
- [ ] Step 2: FAIL. Step 3: implementar reutilizando `elementosDeVista`, `cadena`, `validar`, `filasMatriz`/`celdasDeFila`/`COLUMNAS`, `tablasFlujos`. Step 4: PASS. Step 5: commit.

### Task 2: `pdf.js`, botón y diálogo

**Files:** Create `js/pdf.js` (`pintarPdf(jsPDF, contenido, imagenes: Map<vistaId,{datos,ancho,alto}>) → doc`); Modify `js/salidas.js` (`cargarPdf()` como `cargarXlsx`, carga `jspdf.umd.min.js` y luego `jspdf.plugin.autotable.min.js`), `js/app.js` (`#btn-doc-pdf`, diálogo de origen con `select[name=origen]`, generación), `js/formularios.js` (`dialogoDocumento(lineas)`); Test: e2e.

- [ ] Step 1: e2e «documento PDF: estado actual y línea base»: con una vista aprobada, «Documento PDF…» → «Estado actual» descarga `arquitectura-<p>.pdf` que empieza por `%PDF`, contiene el nombre de la vista y «Página 1 de»; con una línea base cerrada y un elemento renombrado después, el PDF de la línea base contiene el nombre antiguo y no el nuevo; sin vistas aprobadas → toast «No hay vistas aprobadas…» y sin descarga.
- [ ] Step 2: FAIL. Step 3: implementar (índice: se pinta una página reservada al final con los números ya conocidos). Step 4: PASS y `npm run pruebas` verde. Step 5: commit.

### Task 3: tutorial, README y cierre

Paso de tutorial (sel `#btn-doc-pdf`), sección README «Documento de arquitectura (fase 5.4)» y fila de ficheros; `npm run pruebas` y `npm run e2e` verdes; push de la rama; artefacto actualizado (el PDF no funcionará allí); pestaña «Casos fase 5.4» en la hoja.
