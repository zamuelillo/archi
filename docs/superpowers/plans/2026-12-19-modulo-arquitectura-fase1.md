# Módulo Arquitectura — Fase 1 (cimientos y vistas generadas) — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Un módulo «Arquitectura» de Vértice, en el repositorio `archi`, con el modelo NAFv4 + C3 guardado en la carpeta compartida, vistas C1, C3, L2/L3, L4, S1, P1/P2 y P3 dibujadas automáticamente en SVG, trazas a los requisitos del módulo Requisitos, validación, matriz de trazabilidad y exportación.

**Architecture:** Réplica exacta del motor de Vértice (Modular 2.0.54) y del módulo Requisitos; el módulo nuevo vive en `app/modulos/arquitectura/` cumpliendo el contrato `modulo.json` v3. La lógica (catálogo, modelo, validación, disposición, matriz, Markdown) son módulos ES puros sin DOM, probados con `node --test`; la página (SVG, panel, formularios) se prueba con Playwright.

**Tech Stack:** JavaScript ES modules sin dependencias de ejecución, SVG, `node --test`, Playwright 1.63.0 (solo pruebas), Python 3 (herramientas de Vértice).

**Spec:** `docs/superpowers/specs/2026-12-19-modulo-arquitectura-design.md`

**Fuera de este plan** (planes posteriores): fase 2 del editor (arrastrar, posiciones guardadas, alinear, deshacer, aviso de presencia «X está editando esta vista»), fase 3 (paleta y relaciones dibujadas en el lienzo) y que el Administrador edite los catálogos de tipos, capas C3 y vistas desde la interfaz (en esta fase el catálogo está en `catalogo.js`).

## Global Constraints

- El motor (`app/motor/`), `app/vendor/`, las páginas del motor y `app/modulos/requisitos/` se copian de Modular commit `07aaee0b2a6aedf86063f591f6ff1f725b2caa9e` (versión 2.0.54) **y no se modifican**. Lo que haga falta en ellos se apunta en `MOTOR-ORIGEN.md`, sección «Cambios pendientes para Modular».
- Arquitectura nunca lee las carpetas de otro módulo: de Requisitos solo usa las trazas del motor (`motor/enlaces.js`, `motor/interfaz/trazas.js`).
- Política de seguridad de contenido de Vértice en todas las páginas (`herramientas/aplicar-csp.py`); ninguna librería ni conexión externa nueva.
- Guardado del modelo solo con `abrirColeccion` (`motor/almacen/coleccion.js`), en `carpetaDatos(P, 'arquitectura')`, colecciones `elementos`, `relaciones`, `vistas`.
- Prefijo de traza `arq`; referencias `arq:<id>` con el id estable (`CAP-0007`), nunca con el código visible.
- Interfaz y textos en español; nombres NAF oficiales en inglés entre paréntesis («Taxonomía de Capacidades (C1 Capability Taxonomy)»).
- Todo texto que venga de la carpeta compartida se escapa al pintarlo en HTML, SVG o Markdown.
- Colores: dos categorías nunca se distinguen solo por el tono; cada tipo lleva además una letra o icono (como `requisitos/js/v-diagrama.js`).

## Review Focus

1. **Borrar un elemento que está en relaciones y vistas** → se avisa de cuántas relaciones y vistas lo usan; al confirmar se borran sus relaciones y se quita de las vistas; ninguna vista falla por un id que ya no existe (Task 3, Task 4, Task 7).
2. **Ciclos en `depende` (C3) o `intercambia` (L3)** → la disposición por capas termina y dibuja todas las aristas; nunca se queda en bucle (Task 6).
3. **Nombres con HTML o comillas** (`<img onerror=…>`, `"`) → se ven como texto en el SVG, el panel y el Markdown; en Mermaid las comillas no rompen la etiqueta (Task 7, Task 11).
4. **Dos arquitectos crean a la vez un elemento del mismo tipo** → no se pisan: el segundo recibe el siguiente id libre (Task 4).
5. **Vista con muchos elementos y nombres largos** (60 elementos, nombres de 120 caracteres) → sin solapes; el nombre se corta con «…» y el completo sale en el título emergente (Task 6, Task 7).

---

### Task 1: Réplica del motor y de Requisitos

**Files:**
- Create: `MOTOR-ORIGEN.md`, `package.json`, `.gitignore`
- Copy (sin cambios) desde Modular `07aaee0b`: `app/motor/`, `app/vendor/`, `app/inicio.html`, `app/usuarios.html`, `app/index.html`, `app/conexiones.html`, `app/demo/`, `app/manuales/` (solo `manual.css`, `manual.js`, `general.*`, `requisitos.*`), `app/modulos/requisitos/`, `app/modulos/package.json`, `herramientas/{indice-modulos.py,nuevo-modulo.py,aplicar-csp.py,empaquetar-demo.py}`, `tests/motor/`, `tests/requisitos/`, `tests/e2e/entorno.mjs`
- Generate: `app/modulos/indice.js`

**Interfaces:**
- Produces: `npm run pruebas` = `node --test tests/motor/*.test.mjs tests/requisitos/*.test.mjs tests/arquitectura/*.test.mjs`; `npm run e2e` = `node --test --test-concurrency=2 tests/e2e/*.test.mjs`; `tests/e2e/entorno.mjs` con `arrancar()` y `pagina(E)`.

- [ ] **Step 1:** Clonar Modular en una carpeta temporal (`git clone https://github.com/zamuelillo/modular /tmp/.../modular && git -C … checkout 07aaee0b`) y copiar la lista de arriba a `archi/` respetando rutas.
- [ ] **Step 2:** `package.json` con `"private": true`, los dos scripts de Interfaces y `devDependencies: { "playwright": "1.63.0" }`. `.gitignore`: `node_modules/`, `dist/`.
- [ ] **Step 3:** `python3 herramientas/indice-modulos.py` → `app/modulos/indice.js` solo con `requisitos`.
- [ ] **Step 4:** Ejecutar `node --test tests/motor/*.test.mjs tests/requisitos/*.test.mjs`. Las pruebas que fallen **solo** porque falta un módulo no copiado (V&V, Planificación, Calificación, Roadmap, Costes, Cuadro, presentación) se mueven a `tests/motor/excluidas/` sin editarlas y se listan en `MOTOR-ORIGEN.md` con el motivo. Cualquier otro fallo se investiga; no se edita el motor.
  Expected: todas las no excluidas en PASS.
- [ ] **Step 5:** `MOTOR-ORIGEN.md`: repositorio, commit, versión 2.0.54, lista de lo copiado, pruebas excluidas, y sección vacía «Cambios pendientes para Modular».
- [ ] **Step 6:** Commit `Replica motor y Requisitos de Vértice 2.0.54`.

### Task 2: Esqueleto del módulo

**Files:**
- Create (con `python3 herramientas/nuevo-modulo.py arquitectura --nombre "Arquitectura" --prefijo arq --icono cubo --descripcion "Arquitectura NAFv4 y Taxonomía C3: capacidades, nodos, actividades, servicios y recursos, con vistas y trazas."`): `app/modulos/arquitectura/{modulo.json,index.html,js/app.js,js/motor.js,js/publico.js,README.md}`
- Modify: `app/modulos/arquitectura/modulo.json`
- Test: `tests/e2e/arquitectura.test.mjs`

**Interfaces:**
- Produces: `modulo.json` con `trazas.objetos` = `{ capacidad: "Capacidad, p. ej. arq:CAP-0001", nodo: "Nodo lógico, p. ej. arq:NOD-0001", actividad: "Actividad lógica, p. ej. arq:ACT-0001", servicio: "Servicio, p. ej. arq:SRV-0001", recurso: "Recurso, p. ej. arq:REC-0001" }`, `marcadores: ["arquitectura/vertice/vistas"]`, `paquete.incluir: ["arquitectura/**"]`, `paquete.documentos: []`.

- [ ] **Step 1: Prueba que falla** — `tests/e2e/arquitectura.test.mjs`, test `el módulo abre desde la pantalla inicial`: `page.modulo(2)` (tecla asignada por el generador; comprobar en `modulo.json`), espera `#vx-buscar`, `assert.match(await page.title(), /Arquitectura/)`, `assert.deepEqual(erroresReales(page), [])`.
- [ ] **Step 2:** `npm run e2e -- tests/e2e/arquitectura.test.mjs` → FAIL (no existe el módulo).
- [ ] **Step 3:** Ejecutar el generador y ajustar `modulo.json` según Interfaces; `python3 herramientas/indice-modulos.py`.
- [ ] **Step 4:** Repetir → PASS. `npm run pruebas` sigue en PASS (incluye `tests/motor/manifiestos.test.mjs`).
- [ ] **Step 5:** Commit `Esqueleto del módulo Arquitectura`.

### Task 3: Catálogo y modelo (lógica pura)

**Files:**
- Create: `app/modulos/arquitectura/js/catalogo.js`, `app/modulos/arquitectura/js/modelo.js`
- Test: `tests/arquitectura/modelo.test.mjs`

**Interfaces:**
- Produces (`catalogo.js`):
  - `TIPOS: { [tipo]: { prefijo, nombre, nombreNaf, fila: 'C'|'S'|'L'|'P'|'A', trazable: string|null, letra } }` con: `objetivo` (OBJ, Enterprise Goal, C), `capacidad` (CAP, Capability, C, trazable `capacidad`), `fase` (FAS, Enterprise Phase, C), `servicio` (SRV, Service, S, `servicio`), `interfaz` (SIF, Service Interface, S), `nodo` (NOD, Node, L, `nodo`), `actividad` (ACT, Logical Activity, L, `actividad`), `informacion` (INF, Information Exchange, L), `recurso` (REC, Resource, P, `recurso`), `software` (SW, Software, P, `recurso`), `plataforma` (PLT, Platform, P, `recurso`), `rol` (ROL, Role/Personnel, P, `recurso`), `conexion` (CNX, Physical Connection, P), `estandar` (EST, Standard, A).
  - `RELACIONES: { [tipo]: { nombre, permitidas: [[tipoDe, tipoA], …] } }`: `descompone` (mismo tipo), `depende` (capacidad→capacidad), `contribuye` (actividad→capacidad), `soporta` (servicio→actividad), `implementa` (recurso|software|plataforma→servicio), `realiza` (recurso|software|plataforma|rol→actividad), `intercambia` (nodo→nodo), `conecta` (recurso|plataforma→recurso|plataforma), `cumple` (cualquiera→estandar).
  - `CAPAS_C3`: `['Operational Context','Operational Capabilities','User Applications','COI Services','Core Enterprise Services','Communications Services','Information Assurance','SMC']`.
  - `VISTAS: { [codigoNaf]: { nombre, nombreNaf, tipos: [...], relaciones: [...], disposicion: 'arbol'|'capas' } }` para `C1` (objetivo, capacidad; descompone; arbol), `C3` (capacidad; depende; capas), `L2` y `L3` (nodo; intercambia; capas), `L4` (actividad, capacidad; descompone, contribuye; arbol), `S1` (servicio; descompone; arbol), `P1` y `P2` (recurso, software, plataforma, rol; descompone; arbol), `P3` (recurso, plataforma; conecta; capas).
  - `ESTADOS = ['Propuesto','En revisión','Aprobado','Retirado']`.
- Produces (`modelo.js`), todas puras sobre `M = { elementos: Map<id,El>, relaciones: Map<id,Rel>, vistas: Map<id,Vista> }`:
  - `siguienteId(tipoOPrefijo: string, idsExistentes: Iterable<string>): string` → `PREFIJO-NNNN` (4 dígitos, máximo existente + 1). Para relaciones prefijo `REL`, vistas `VIS`.
  - `relacionPermitida(tipoRel, tipoDe, tipoA): boolean`
  - `elementosDeVista(M, vistaId): El[]` (ignora ids inexistentes)
  - `relacionesDeVista(M, vistaId): Rel[]` (tipo admitido por la vista y ambos extremos en la vista)
  - `usosDe(M, elId): { relaciones: Rel[], vistas: Vista[] }`
  - `cadena(M, elId): { arriba: El[], abajo: El[] }` siguiendo `contribuye`, `soporta`, `implementa`, `realiza` (arriba = hacia capacidades, abajo = hacia recursos), sin repetir y tolerando ciclos.
  - `impacto(M, elId): El[]` = todo lo alcanzable por cualquier relación en ambos sentidos, sin el propio.

- [ ] **Step 1: Pruebas que fallan** en `tests/arquitectura/modelo.test.mjs`:
  - `siguienteId('capacidad', ['CAP-0001','CAP-0007','SRV-0009'])` === `'CAP-0008'`; con lista vacía `'CAP-0001'`.
  - `relacionPermitida('soporta','servicio','actividad')` true; `('soporta','actividad','servicio')` false; `('descompone','capacidad','capacidad')` true; `('descompone','capacidad','servicio')` false.
  - `relacionesDeVista` en C1 con una relación `soporta` presente no la devuelve.
  - `usosDe` de una capacidad con 2 relaciones y 1 vista devuelve longitudes 2 y 1.
  - `cadena(REC→SRV→ACT→CAP)` desde SRV: `arriba` ids `['ACT-…','CAP-…']`, `abajo` `['REC-…']`; con un ciclo `ACT contribuye CAP` + `CAP descompone…` termina.
  - Todo tipo de `VISTAS[*].tipos` existe en `TIPOS`; toda relación de `VISTAS[*].relaciones` existe en `RELACIONES`.
- [ ] **Step 2:** `node --test tests/arquitectura/modelo.test.mjs` → FAIL.
- [ ] **Step 3:** Implementar `catalogo.js` (solo datos) y `modelo.js`.
- [ ] **Step 4:** → PASS.
- [ ] **Step 5:** Commit `Catálogo NAFv4/C3 y operaciones del modelo`.

### Task 4: Almacén del modelo sobre la colección

**Files:**
- Create: `app/modulos/arquitectura/js/almacen.js`
- Test: `tests/arquitectura/almacen.test.mjs`

**Interfaces:**
- Consumes: `abrirColeccion` (motor), `carpetaDatos` (`motor/modulos.js`), `siguienteId`, `usosDe` (Task 3).
- Produces: `abrirModelo(io, P, { quien, cliente, alCambio, alConflicto, sondeoMs }) → Promise<Almacen>` con:
  - `modelo(): M` (copia actual en memoria, Task 3)
  - `crearElemento({ tipo, codigo, nombre, descripcion, capaC3, estado }): Promise<El>` — asigna `id` con `siguienteId`; antes de escribir hace `doc().get()` y, si ya existe, prueba el siguiente (máximo 5 intentos, luego error «No se pudo asignar un identificador»).
  - `guardarElemento(el)`, `crearRelacion({ tipo, de, a, descripcion })` (rechaza con error si `relacionPermitida` es false), `crearVista({ codigoNaf, nombre, proposito })`, `guardarVista(v)`
  - `borrarElemento(id): Promise<{ relaciones: number, vistas: number }>` — borra sus relaciones y lo quita de `elementos` de cada vista.
  - `borrarRelacion(id)`, `borrarVista(id)`, `parar()`
  - Estructura de El: `{ id, tipo, codigo, nombre, descripcion, capaC3, estado }`; Rel: `{ id, tipo, de, a, descripcion }`; Vista: `{ id, codigoNaf, nombre, proposito, elementos: string[], posiciones: {}, supuestos: '', estado }`.

- [ ] **Step 1: Pruebas que fallan** (con `IoSimulado` + `KvMemoria` de `motor/almacen/io.js`, `sondeoMs: 50`):
  - crear dos capacidades → ids `CAP-0001`, `CAP-0002`; releer con un segundo `abrirModelo` sobre el mismo `kv` → 2 elementos.
  - dos clientes sobre el mismo `kv` crean una capacidad a la vez (`Promise.all`) → ids distintos, 2 ficheros.
  - `crearRelacion({ tipo: 'soporta', de: CAP, a: SRV })` rechaza.
  - `borrarElemento` de una capacidad con 1 relación y en 1 vista → devuelve `{ relaciones: 1, vistas: 1 }`; la vista ya no la contiene; la relación no existe.
  - un cliente cambia un elemento leído por otro, el otro guarda su versión → `alConflicto` llamado una vez y el fichero conserva la primera versión.
- [ ] **Step 2:** → FAIL. **Step 3:** implementar. **Step 4:** → PASS.
- [ ] **Step 5:** Commit `Almacén del modelo con la colección del motor`.

### Task 5: Validación

**Files:**
- Create: `app/modulos/arquitectura/js/validacion.js`
- Test: `tests/arquitectura/validacion.test.mjs`

**Interfaces:**
- Consumes: `M`, `TIPOS`, `RELACIONES`, `relacionPermitida`.
- Produces: `validar(M, { requisitosDe = () => [], exigirRequisitoEnServicios = false } = {}): Aviso[]`, `Aviso = { regla, elemento, texto, nivel: 'error'|'aviso' }`. Reglas (id de `regla`):
  - `servicio-sin-actividad` (aviso): servicio sin `soporta`.
  - `recurso-sin-servicio` (aviso): recurso/software/plataforma/rol sin `implementa` ni `realiza`.
  - `actividad-sin-capacidad` (aviso): actividad sin `contribuye`.
  - `sin-capa-c3` (aviso): servicio, software, recurso o plataforma sin `capaC3`.
  - `relacion-no-permitida` (error).
  - `codigo-duplicado` (aviso): dos elementos con el mismo `codigo`.
  - `capacidad-sin-requisito` (aviso): `requisitosDe(id)` vacío. `servicio-sin-requisito` solo con `exigirRequisitoEnServicios`.

- [ ] **Step 1:** Una prueba por regla (positivo y negativo), y una que compruebe que un modelo completo y correcto devuelve `[]`.
- [ ] **Step 2–4:** FAIL → implementar → PASS.
- [ ] **Step 5:** Commit `Reglas de validación de la arquitectura`.

### Task 6: Disposición automática

**Files:**
- Create: `app/modulos/arquitectura/js/disposicion.js`
- Test: `tests/arquitectura/disposicion.test.mjs`

**Interfaces:**
- Produces: `disponer({ nodos: [{ id }], aristas: [{ id, de, a, jerarquia: boolean }], modo: 'arbol'|'capas', medida = { w: 180, h: 64, sepX: 40, sepY: 80 } }) → { nodos: Map<id,{x,y,w,h}>, aristas: [{ id, de, a, puntos: [{x,y}] }], ancho, alto }`.
  - `arbol`: usa solo aristas `jerarquia` (padre = `de` en `descompone`, y para L4 `contribuye` con la capacidad como padre); hojas consecutivas en x, padre centrado sobre sus hijos, raíces una al lado de otra; nodos sin padre ni hijos en una fila final.
  - `capas`: ciclos rotos invirtiendo las aristas de retroceso de un DFS en orden de `id`; capa = camino más largo; orden dentro de la capa por baricentro, 4 barridos; nodos aislados en una fila final.
  - Aristas ortogonales: de abajo-centro del origen a arriba-centro del destino, con quiebro a media altura (`puntos` de 4).
  - Determinista: misma entrada → misma salida.

- [ ] **Step 1: Pruebas que fallan:** árbol de 1 raíz y 3 hijos → raíz centrada en x sobre el primero y último hijo, hijos misma y; ningún par de rectángulos se solapa (comprobación genérica `sinSolapes(r)` en el test) para: árbol de 3 niveles, grafo `capas` con ciclo A→B→C→A (termina, 3 aristas dibujadas), 60 nodos aleatorios con semilla fija; dos llamadas con la misma entrada → `JSON` igual.
- [ ] **Step 2–4:** FAIL → implementar → PASS.
- [ ] **Step 5:** Commit `Disposición automática en árbol y por capas`.

### Task 7: Dibujo SVG y lienzo navegable

**Files:**
- Create: `app/modulos/arquitectura/js/dibujo.js`, `app/modulos/arquitectura/js/lienzo.js`, `app/modulos/arquitectura/css/arquitectura.css`
- Test: `tests/e2e/arquitectura.test.mjs` (nuevos tests)

**Interfaces:**
- Consumes: `disponer` (Task 6), `elementosDeVista`, `relacionesDeVista` (Task 3), `TIPOS`, `VISTAS`.
- Produces:
  - `dibujarVista(M, vistaId, { colorPor: 'tipo'|'capa', marcas: Map<id,{ requisitos: number, cambiado: boolean }> }) → SVGSVGElement` — cada caja `<g data-id="<id>">` con rectángulo, letra del tipo, código, nombre cortado a 2 líneas de ~26 caracteres con «…» y `<title>` con el nombre completo; marca de requisitos en la esquina («0» en ámbar si no tiene, «!» si alguno cambió); leyenda `<g class="leyenda">`. Texto siempre con `textContent`, nunca `innerHTML`.
  - `montarLienzo(contenedor, svg, { alSeleccionar(id|null) }) → { ajustar(), zoom(f), seleccionar(id) }` — rueda = zoom centrado en el cursor (0.2–4), arrastrar fondo = desplazar, clic en caja = seleccionar (clase `sel`), `Esc` = deseleccionar, botón «Ajustar».
  - `app.js` mínimo: abre `abrirModelo`, dibuja la vista `?vista=<id>` (o la primera) y, solo fuera de escritorio (`!PR.ESCRITORIO`), expone `window.__arq = { almacen, redibujar }` para las pruebas. Task 8 lo amplía.
- [ ] **Step 1: Pruebas que fallan (e2e; los datos se crean con `page.evaluate` sobre `window.__arq.almacen` y luego `redibujar()`):** una C1 de 1 objetivo y 3 capacidades pinta 4 `g[data-id]`; un nombre `<img src=x onerror=alert(1)>` aparece como texto y no crea `img`; un clic en una caja deja `.sel` en ella; rueda sobre el lienzo cambia el `viewBox`.
- [ ] **Step 2–4:** FAIL → implementar → PASS.
- [ ] **Step 5:** Commit `Dibujo SVG de las vistas y lienzo navegable`.

### Task 8: Página del módulo: vistas, panel y formularios

**Files:**
- Modify: `app/modulos/arquitectura/js/app.js`, `app/modulos/arquitectura/index.html`
- Create: `app/modulos/arquitectura/js/panel.js`, `app/modulos/arquitectura/js/formularios.js`
- Test: `tests/e2e/arquitectura.test.mjs`

**Interfaces:**
- Consumes: `abrirModelo` (Task 4), `dibujarVista`, `montarLienzo` (Task 7), `cadena`, `usosDe`, `validar`.
- Produces: disposición de la página — barra izquierda con lista de vistas agrupada por fila NAF (C, L, S, P) y botón «Nueva vista»; centro el lienzo; derecha el panel del elemento seleccionado (datos, «Editar», cadena arriba/abajo con enlaces que seleccionan, contenedor `#vx-trazas` vacío para Task 9, «Borrar»). Panel inferior plegable «Avisos (n)» con `validar`. En modo demostración expone `window.__arq = { almacen }` para las pruebas.
  - `formularioElemento(el|null, { tiposPermitidos }) → Promise<El|null>` (modal; campos tipo, código, nombre, descripción, capa C3 solo para tipos de fila S y P, estado).
  - `formularioRelacion({ de }) → Promise<Rel|null>` (solo ofrece tipos con `relacionPermitida` y destinos del tipo válido).
  - `formularioVista() → Promise<Vista|null>` (código NAF entre los de `VISTAS`, nombre, propósito).
  - En la vista: «Añadir elemento nuevo» y «Añadir existente…» (buscador común con los elementos de los tipos de la vista); «Quitar de la vista» en el panel (no borra del modelo).
  - Borrar del modelo: confirmación con el texto «Se usa en N relaciones y M vistas. ¿Borrar?».
  - Permisos: sin rol = solo lectura (botones de edición ocultos); Técnico, Responsable y Administrador editan; Revisor no edita.
  - Estado de la vista en su cabecera: Técnico la pasa a «En revisión»; Revisor anota «Visto bueno» (campo `vistoBueno: { por, ts }`); solo Responsable la pasa a «Aprobado», y no si fue el último en editarla (`porUltimo` en la vista).
  - Selector «Color por: tipo | capa C3» sobre el lienzo.
  - Botón «Impacto» en el panel: resalta en la vista los elementos de `impacto(M, id)` y lista los que están fuera de ella.
  - Conflictos: `alConflicto` muestra un aviso y lo añade a una sección «Conflictos» del panel de avisos con «Aplicar mi versión» (vuelve a guardar `mia`) y «Descartar»; las copias de `estado.copias` se listan como «Copia en conflicto de OneDrive».
  - Buscador (Ctrl K): elementos por código y nombre; abrir = seleccionar en la vista actual si está, si no mostrar su ficha en el panel.
- [ ] **Step 1: Pruebas que fallan (e2e):** crear vista C1, añadir objetivo y dos capacidades con `descompone` desde formularios → 3 cajas y 2 aristas; recargar la página → siguen; borrar una capacidad con relación → mensaje con «1 relaciones y 1 vistas» y queda 2 cajas; usuario demo sin rol no ve «Nueva vista»; el Técnico no ve «Aprobar»; «Impacto» sobre el objetivo resalta las dos capacidades.
- [ ] **Step 2–4:** FAIL → implementar → PASS.
- [ ] **Step 5:** Commit `Página de Arquitectura: vistas, panel y formularios`.

### Task 9: Trazas a requisitos de Vértice

**Files:**
- Modify: `app/modulos/arquitectura/js/motor.js`, `app/modulos/arquitectura/js/panel.js`, `app/modulos/arquitectura/js/app.js`
- Test: `tests/arquitectura/trazables.test.mjs`, `tests/e2e/arquitectura.test.mjs`

**Interfaces:**
- Consumes: `montarTrazas`, `datosTrazas` (`motor/interfaz/trazas.js`), `leerEnlaces`, `trazasDe`, `trazaCambiada` (`motor/enlaces.js`).
- Produces:
  - En `motor.js`: `objetosTrazables(io, P) → [{ ref: 'arq:'+id, tipo: TIPOS[t].trazable, etiqueta: codigo, titulo: nombre, sub: nombreNaf + ' · ' + estado, version: 'v'+versión del sobre, estado }]` solo para tipos con `trazable`.
  - `requisitosPorElemento(enlaces, objetos) → Map<id, { refs: string[], cambiado: boolean }>` en `app.js` (o fichero propio si pasa de ~30 líneas), alimenta `marcas` de `dibujarVista` y `requisitosDe` de `validar`. No cuenta requisitos con `estado` `Rechazado`.
  - Panel: `montarTrazas(el, { io, P, ref: 'arq:'+id, con: ['requisitos'], puedeEditar, autor, perfil: 'arquitectura', base: '../../', titulo: 'Requisitos', alCambiar: recargarMarcas })`.
  - `?ir=arq:<id>` abre el módulo con ese elemento seleccionado (en la primera vista que lo contenga).
  - Conmutador «Resaltar sin requisito» sobre el lienzo: atenúa las cajas de tipos trazables que sí tienen requisito.
- [ ] **Step 1: Pruebas que fallan:** unitaria de `objetosTrazables` (solo capacidad/servicio/… y ref con id, no con código); e2e: en la demo, seleccionar una capacidad, «Añadir traza…», teclear `EPS-L1-001`, Enter → aparece en el panel y la marca de la caja pasa a «1»; abrir `modulos/requisitos/index.html?ir=req:EPS-L1-001` → `#vx-trazas` contiene el código de la capacidad; cambiar el requisito en Requisitos (editar título y guardar) → volver a Arquitectura: aviso «Ha cambiado desde que se enlazó» y marca «!»; capacidad sin requisitos aparece en Avisos con `capacidad-sin-requisito`.
- [ ] **Step 2–4:** FAIL → implementar → PASS.
- [ ] **Step 5:** Commit `Trazas de la arquitectura a los requisitos`.

### Task 10: Matriz de trazabilidad

**Files:**
- Create: `app/modulos/arquitectura/js/matriz.js`
- Modify: `app/modulos/arquitectura/js/app.js`
- Test: `tests/arquitectura/matriz.test.mjs`

**Interfaces:**
- Consumes: `cadena` (Task 3), `requisitosPorElemento` (Task 9).
- Produces: `filasMatriz(M, reqs) → [{ elemento: El, capaC3, actividades: El[], capacidades: El[], requisitos: string[] }]` para servicios y tipos de fila P, ordenadas por `codigo`; vista «Matriz» en la barra izquierda con una tabla (columnas: Elemento, Tipo, Capa C3, Actividad (L4), Capacidad (C1), Requisitos; celdas vacías en ámbar); botón «Exportar a Excel» con `app/vendor/xlsx.full.min.js` siguiendo cómo lo carga `app/modulos/vv/js/24-matriz.js` (no está copiado: leerlo en Modular).
- [ ] **Step 1:** Prueba: modelo REC→SRV→ACT→CAP con 1 requisito en CAP → fila de SRV con actividades `[ACT]`, capacidades `[CAP]`; fila de REC llega a la misma capacidad.
- [ ] **Step 2–4:** FAIL → implementar → PASS. Comprobar a mano que el `.xlsx` se abre.
- [ ] **Step 5:** Commit `Matriz de trazabilidad con exportación a Excel`.

### Task 11: Exportación de vistas

**Files:**
- Create: `app/modulos/arquitectura/js/exportar.js`
- Modify: `app/modulos/arquitectura/js/app.js`
- Test: `tests/arquitectura/exportar.test.mjs`, `tests/e2e/arquitectura.test.mjs`

**Interfaces:**
- Produces:
  - `vistaMarkdown(M, vistaId, { requisitosDe }) → string` con, en este orden: `## [Vista <codigoNaf>] <nombreNaf> (<nombre en español>)`, `**Propósito:** …`, tabla `| ID | Nombre | Tipo NAF | Capa C3 | Descripción |` (ID = código visible), bloque ```` ```mermaid ```` `flowchart TB` con nodos `n<i>["<código> <nombre>"]` y aristas `-->|<relación>|`, tabla de trazabilidad `| Elemento (S/P) | Capa C3 | Actividad soportada (L4) | Capacidad (C1) | Requisitos |` solo si la vista tiene tipos de fila S o P, y `### Supuestos y huecos` con `supuestos` y los avisos de `validar` de sus elementos.
  - `escaparMermaid(s)`: `"` → `#quot;`, saltos de línea → espacio.
  - `proyectoMarkdown(M, opts) → string`: todas las vistas con `estado === 'Aprobado'`, en orden C, S, L, P, A.
  - Botones en la vista: «SVG» (serializa el SVG con estilos en línea), «PNG» (SVG → `Image` con URL `blob:` → `canvas` a 2×, la política admite `img-src blob:`), «Markdown». En la barra izquierda: «Exportar proyecto (Markdown)» con `proyectoMarkdown`.
- [ ] **Step 1:** Pruebas: Markdown de la C1 de ejemplo empieza por `## [Vista C1] Capability Taxonomy (`, contiene la tabla y un bloque mermaid; un nombre con `"` produce `#quot;`; una vista C1 no lleva tabla de trazabilidad y una S1 sí. E2e: «PNG» descarga un fichero que empieza por la firma PNG.
- [ ] **Step 2–4:** FAIL → implementar → PASS.
- [ ] **Step 5:** Commit `Exportación de vistas a SVG, PNG y Markdown`.

### Task 12: Demo, API pública, tutorial y cierre

**Files:**
- Create: `app/modulos/arquitectura/js/demo.js`
- Modify: `app/modulos/arquitectura/js/motor.js`, `js/publico.js`, `js/app.js`, `README.md`, `modulo.json` (`demo.porCuenta`)
- Test: `tests/e2e/arquitectura.test.mjs`

**Interfaces:**
- Produces:
  - Gancho `sembrarDemo(io, P, usuarios)`: si no hay vistas, carga la C1 de `examples/C1-capability-taxonomy-c2-fuerza-desplegada.md` (16 elementos, ya traducidos a datos en `demo.js`), una L4 con 3 actividades que contribuyen a C1-1.2, una S1 con 3 servicios (mensajería CES, COP COI Service, colaboración CES) y una P1 con 3 recursos que los implementan, y una traza de C1-1.2 a `req:EPS-L1-001`. Roles demo: `DEMO\ana` administrador, uno técnico, uno revisor (según `DEMO_USUARIOS`).
  - `publico.js`: `leerModelo(io, P) → Promise<M>` (solo lectura, sin sondeo) y `capacidades(io, P) → Promise<El[]>`.
  - Tutorial «Primeros pasos»: vistas, lienzo, panel, trazas a requisitos, avisos, exportar.
  - README del módulo: qué hace, ficheros, datos en la carpeta, cómo integrarlo en Modular (copiar carpeta, `indice-modulos.py`, pruebas).
- [ ] **Step 1:** E2e: en un contexto nuevo la demo muestra 4 vistas; la C1 tiene 16 cajas; la matriz no está vacía; `npm run e2e` completo sin `erroresReales`.
- [ ] **Step 2–4:** FAIL → implementar → PASS. `npm run pruebas` y `npm run e2e` completos en PASS.
- [ ] **Step 5:** Commit `Demo, API pública y tutorial de Arquitectura`.
