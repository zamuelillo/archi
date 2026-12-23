# Paquete de diseño, NAFv4.1 y trazabilidad con Modular: plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** exportar las vistas elegidas en un ZIP (PDF, `.puml` y `.md` por vista), alinear nombres y needlines con NAFv4.1 y vigilar los cambios en lo copiado de Modular.

**Architecture:** `js/paquete.js`, sin DOM, da la lista de ficheros de texto; `app.js` añade el PDF y JSZip los empaqueta. Lo de NAFv4.1 son datos de `catalogo.js` y una fila de la tabla de `archimate.js`. La guarda de Modular es un JSON de huellas, un script de Node y una prueba.

**Tech Stack:** módulos ES del navegador, JSZip 3.10.1 (ya en `app/vendor/`), `node:test`, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-23-paquete-diseno-naf41-design.md`

## Global Constraints

- Sin librerías nuevas. No se toca ningún fichero copiado de Modular.
- Textos visibles en castellano. Nada de identificadores de modelo en el código ni en los mensajes de commit.
- Cada commit termina con las líneas `Co-Authored-By` y `Claude-Session` de la sesión.
- Descargas siempre por `descargar()` de `salidas.js`.
- Rama `claude/trusting-feynman-7n1m3n`. A `main`, solo con permiso.
- Antes de terminar: `npm run pruebas` y `npm run e2e` completas en verde.

## Review Focus

1. Vistas llamadas `../../x`, `Año/1`, vacía, o dos iguales salvo mayúsculas: carpetas seguras y distintas (Task 4).
2. Línea base cuyo modelo difiere del actual: fichas, `.puml` y PDF salen del congelado (Tasks 4 y 5).
3. ArchiMate ajeno con Association entre nodos sin propiedades: sigue dando needline aunque la exportación ya use Flow (Task 2).
4. Cambiar de origen con vistas marcadas: no se exportan ids del origen anterior (Task 5).
5. Fichero copiado que se cambia otra vez después de anotarlo: la prueba falla (Task 1).

---

### Task 1: Guarda de lo copiado de Modular

**Files:**
- Create: `herramientas/origen.mjs`, `herramientas/origen.json`
- Modify: `MOTOR-ORIGEN.md`
- Test: `tests/arquitectura/origen.test.mjs`

**Interfaces:**
- Produces: `comprobar(raiz, origen, md) → string[]` (vacío = todo cuadra); `anotar(raiz, origen, md, fichero, motivo, { llevar = true }) → { origen, md }` (no escribe); `parche(raiz, origen) → string`.
- `origen.json`: `{ repositorio, commit, version, carpetas: string[], ficheros: { [ruta]: sha256 }, cambios: [{ fichero, sha256, motivo, llevar }] }`. `sha256: null` = borrado.

- [ ] **Step 1: Pruebas que fallan.** En una carpeta temporal con `app/motor/a.js` y un `origen` a mano:

```js
test('sin cambios, no hay nada que decir', () => assert.deepEqual(comprobar(raiz, origen, ''), []));
test('un cambio, un borrado y un fichero nuevo sin anotar se dicen por su ruta', …);   // 3 mensajes, cada uno con su ruta
test('anotado, cuadra; si vuelve a cambiar, falla', …);
test('anotar exige motivo y deja el fichero y el motivo en el md', …);                 // motivo '' → throws /motivo/
test('un cambio anotado que falta en MOTOR-ORIGEN.md se dice', …);
test('el repositorio cuadra con su origen', () => assert.deepEqual(comprobar(RAIZ, leer('herramientas/origen.json'), leerTexto('MOTOR-ORIGEN.md')), []));
```

- [ ] **Step 2:** `node --test tests/arquitectura/origen.test.mjs` → FAIL, no existe `origen.mjs`.
- [ ] **Step 3: Implementar** las tres funciones y la línea de órdenes (`comprobar`, `anotar`, `parche`).
  - `carpetas` (se buscan ficheros nuevos): `app/motor`, `app/vendor`, `app/demo`, `app/modulos/requisitos`, `app/modulos/vv`, `tests/requisitos`. En `escritorio` y `motor` no: `target/` y `gen/` son generados.
  - `parche`: por cada cambio con `llevar`, `git diff <commit que añadió el fichero> -- <fichero>`; un fichero nuevo, contra el árbol vacío.
- [ ] **Step 4: Generar `origen.json`** con las huellas del commit `07aaee0b2a6aedf86063f591f6ff1f725b2caa9e` de Modular (`git show <commit>:<ruta>`), no con las de aquí. `tests/motor/excluidas/X` se compara con `tests/motor/X`. Anotar `escritorio/src-tauri/tauri.conf.json` con `--no-llevar` y el motivo «Nombre e identificador propios de la app».
- [ ] **Step 5: `MOTOR-ORIGEN.md`:** apartado «Cambios hechos aquí» (lo escribe `anotar`) y tres líneas de uso. «Cambios pendientes para Modular» se queda como está.
- [ ] **Step 6:** la prueba del Step 2 → PASS. Añadir un espacio a `app/motor/proyecto.js`, comprobar que falla diciendo la ruta, y deshacerlo.
- [ ] **Step 7: Commit** «Guarda de lo copiado de Modular: huellas, anotación y parche».

### Task 2: Nombres NAFv4.1 y needline como Flow

**Files:**
- Modify: `app/modulos/arquitectura/js/catalogo.js`, `js/archimate.js`, `js/app.js` (tutorial y cabecera de Flujos), `README.md` del módulo
- Modify: `.claude/skills/arquitecto-nafv4-c3/SKILL.md` y `references/naf-grid.md`, `examples/C1-capability-taxonomy-c2-fuerza-desplegada.md`
- Test: `tests/arquitectura/modelo.test.mjs`, `archimate.test.mjs`, `plantuml.test.mjs`

**Interfaces:**
- Produces: `relacionArchimate` da `'Flow'` para `intercambia` entre `BusinessActor` y `BusinessActor`.

- [ ] **Step 1: Pruebas que fallan.**

```js
assert.deepEqual(['C3', 'L2', 'L3', 'P1', 'P3'].map(c => VISTAS[c].nombreNaf),
  ['C3 Capability Dependencies', 'L2 Logical Structure', 'L3 Logical Interactions', 'P1 Resource Taxonomy', 'P3 Resource Interactions']);
assert.deepEqual(['L2', 'L3', 'P3'].map(c => VISTAS[c].nombre), ['Estructura Lógica', 'Interacciones Lógicas', 'Interacciones de Recursos']);
// archimate.test.mjs: REL-8 (intercambia) pasa de 'Association' a 'Flow' (Tasks 2 y 3: el par cambia a Grouping|Grouping en la 3)
// plantuml.test.mjs: needline sin flujos, en ArchiMate → Rel_Flow(…, "intercambia")
```

  Prueba nueva de importación, «needline: formato nuevo, antiguo y ajeno dan lo mismo»: Flow con la propiedad, Association con la propiedad y Association sin propiedades dan cada uno una `intercambia` y ningún flujo de información.
- [ ] **Step 2:** `node --test tests/arquitectura/*.test.mjs` → FAIL solo en esas comprobaciones; la importación nueva pasa ya, y debe seguir pasando en el Step 4.
- [ ] **Step 3: Implementar.** Fila `intercambia: ['Flow', ['BusinessActor|BusinessActor']]` en `REL_ARCHIMATE`. En `inferir`, Association entre dos nodos da `intercambia` de forma explícita: antes salía de la tabla. Nombres del diseño en `VISTAS`; `NAFv4` → `NAFv4.1` en los textos del módulo.
- [ ] **Step 4:** el mismo comando → PASS.
- [ ] **Step 5: Documentos.** README (la needline sale como Flow) y ejemplo de C1. En la skill, los nombres de la rejilla, copiados del índice de la guía, y las líneas 11, 16, 17 y 40 de `SKILL.md`. No tocar su `description`.
- [ ] **Step 6: Commit** «Arquitectura: nombres NAFv4.1 y needline como Flow».

### Task 3: Tipos, «#» y protocolos de la guía ArchiMate NAFv4.1

**Files:**
- Modify: `js/catalogo.js`, `js/archimate.js`, `js/plantuml.js`, `js/dibujo.js`, `README.md` (en `app/modulos/arquitectura/`)
- Test: `tests/arquitectura/archimate.test.mjs`, `plantuml.test.mjs`, `modelo.test.mjs`, `plantuml-real.test.mjs`, `tests/e2e/arquitectura.test.mjs`

**Interfaces:**
- Produces: `especialidad(e) → string` en `archimate.js` (`'# Node'`…); `ATRIBUTOS.estandar = [clase: Norma | Protocolo]`; P3 con `estandar` y `cumple`.

- [ ] **Step 1: Pruebas que fallan:** la tabla de §2.1 completa (tipo y especialización); `descompone` entre nodos → Aggregation; `cumple` → Association; XML con «NAF especialización»; ida y vuelta de un protocolo; importar sin propiedades: BusinessActor, BusinessFunction, Node, Constraint, Contract, Realization hacia Constraint → `cumple`, y Grouping descartado; PlantUML con `«# Node»`; P3 con una conexión y su protocolo.
- [ ] **Step 2:** `node --test tests/arquitectura/*.test.mjs` → FAIL por lo nuevo.
- [ ] **Step 3: Implementar.** Iconos de Grouping, BusinessProcess, Device, Contract y Artifact; marcador de rombo hueco para Aggregation.
- [ ] **Step 4:** el mismo comando → PASS, incluido PlantUML real. e2e del lienzo: la caja y la leyenda dicen «# Node» en ArchiMate y no en la notación propia. Captura de L3 y P3 para mirarlas.
- [ ] **Step 5: Commit** «Arquitectura: tipos, especializaciones y protocolos de la guía ArchiMate NAFv4.1».

### Task 4: Contenido del paquete y PDF de vistas elegidas

**Files:**
- Create: `app/modulos/arquitectura/js/paquete.js`
- Modify: `app/modulos/arquitectura/js/documento.js`
- Test: `tests/arquitectura/paquete.test.mjs`, `documento.test.mjs`

**Interfaces:**
- Produces: `ficherosPaquete(M, { vistas: string[], notacion, proyecto, fecha, origen: string, requisitosDe }) → { ficheros: [{ ruta, texto }], avisos: string[] }`, con `LEEME.md` el primero. `requisitosDe` devuelve referencias `req:…`; para PlantUML se les quita el prefijo.
- Produces: `contenidoDocumento(actual, { …, vistas: string[] | null })`. Con `null`, todo como hoy.

- [ ] **Step 1: Pruebas que fallan.**

```js
test('un .puml y un .md por vista elegida, y el índice', …);
// rutas: ['LEEME.md', 'C1-Capacidades/C1-Capacidades.puml', 'C1-Capacidades/C1-Capacidades.md', 'L3-Nodos/…'] en orden NAF Grid aunque se pidan al revés;
// cada .puml tiene un solo @startuml; la vista no elegida no aparece en ningún texto
test('nombres hostiles: rutas seguras y distintas', …);
// '../../x', 'Año/1', '', 'Mando', 'MANDO', 'a'.repeat(300): toda ruta cumple /^[A-Za-z0-9][A-Za-z0-9._-]*\/[A-Za-z0-9][A-Za-z0-9._-]*\.(puml|md)$/,
// sin '..', únicas en minúsculas; 'Año/1' → 'C1-Ano_1'; carpeta ≤ 70 caracteres
test('LEEME: estado de cada vista, origen, notación y enlaces a ficheros que existen', …);  // un '|' en el nombre no rompe la tabla
// documento.test.mjs
test('vistas elegidas: entran sin aprobar, con su estado, en orden; la portada lo dice', …);
// origen 'Estado actual: vistas elegidas'; título acaba en '(Propuesto)'; sin `vistas`, igual que antes
test('vistas elegidas de una línea base: solo esas y del modelo congelado', …);
```

- [ ] **Step 2:** `node --test tests/arquitectura/paquete.test.mjs tests/arquitectura/documento.test.mjs` → FAIL.
- [ ] **Step 3: Implementar** con `exportarPlantuml`, `vistaMarkdown`, `nombreFichero` y `porVista`. Tildes: `normalize('NFD')` y quitar `\p{M}` antes de `nombreFichero`.
- [ ] **Step 4:** el mismo comando → PASS.
- [ ] **Step 5: Commit** «Arquitectura: contenido del paquete de diseño y PDF de vistas elegidas».

### Task 5: El paquete en la ventana «Exportar»

**Files:**
- Modify: `js/formularios.js`, `js/app.js`, `js/salidas.js`, `css/arquitectura.css`, `README.md` (todo en `app/modulos/arquitectura/`)
- Test: `tests/e2e/arquitectura.test.mjs`

**Interfaces:**
- Consumes: `ficherosPaquete` y `contenidoDocumento({ vistas })`.
- Produces: `dialogoExportar({ vista, alcance, notacion, lineas: [{ id, nombre, vistas }], vistas: [{ id, codigoNaf, nombre, estado }] })` → con el paquete, `{ alcance, formato: 'paquete', origen, vistas: string[] }`.
- Produces: en `salidas.js`, `cargarZip()`; `exportarPlantuml()` queda solo para la vista actual. En `app.js`, `crearPdf(lb, vistas) → Blob | null`, que usan `generarDocumento` y `exportarPaquete(lb, vistas)`.

- [ ] **Step 1: Pruebas e2e que fallan.** El ZIP se lee con el JSZip de `app/vendor/` desde Node.
  - «paquete: aprobadas marcadas, Todas y Ninguna, y sin vistas no exporta»: mensaje «Elige al menos una vista» y la ventana sigue abierta.
  - «paquete: el ZIP trae LEEME, PDF y una carpeta por vista elegida»: nombre `/^arquitectura-.+-\d{4}-\d{2}-\d{2}\.zip$/`, `documento.pdf` empieza por `%PDF`, y no está la vista sin marcar.
  - «paquete de una línea base»: cerrar una línea, renombrar un elemento después; el `.puml` y la ficha traen el nombre antiguo. Al cambiar de origen, la lista es la de la línea.
  - Adaptar «PlantUML de la vista y del proyecto…» y «el origen solo con PDF…»: ya no hay `puml` en Proyecto, y origen y notación se ven con el paquete.
- [ ] **Step 2:** `node --test --test-name-pattern="paquete|exportar" tests/e2e/arquitectura.test.mjs` → FAIL.
- [ ] **Step 3: Implementar.** Casillas `input[name="vistas"]` en un `fieldset#f-vistas`, con botones `#f-todas` y `#f-ninguna`; lista con altura máxima y desplazamiento. La etiqueta «Estado actual (vistas aprobadas)» del origen pasa a «Estado actual» con el paquete. ZIP con `generateAsync({ type: 'blob', mimeType: 'application/zip', compression: 'DEFLATE' })`. Con una línea base, los requisitos salen de `lb.trazas`.
- [ ] **Step 4:** el mismo comando → PASS.
- [ ] **Step 5: README** («Exportar y PlantUML») y captura de la ventana a 1280 px y a 390 px para mirar que la lista cabe.
- [ ] **Step 6:** `npm run pruebas` y `npm run e2e` → todo en verde (incluida `android.test.mjs`).
- [ ] **Step 7: Commit** «Arquitectura: paquete de diseño (.zip) con vistas a elegir».
