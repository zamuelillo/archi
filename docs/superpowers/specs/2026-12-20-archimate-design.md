# Arquitectura — ArchiMate: intercambio y notación — Diseño

## Para qué

El equipo viene de Sparx EA, Archi y Cameo. Se quiere **intercambiar modelos con esas herramientas y ver las vistas con
símbolos ArchiMate**, sin dejar de tener un único modelo NAFv4 con trazas a Requisitos (que es lo que da valor a
Vértice). ArchiMate entra como **formato de intercambio y notación**, no como segundo metamodelo.

- **Objetivos:** exportar el proyecto a ArchiMate Open Exchange (`.xml`) con elementos, relaciones, propiedades y vistas
  con sus posiciones, que se abra en Archi y en EA; importar elementos y relaciones de un `.xml` ArchiMate con la misma
  regla que el Excel; selector de notación NAF / ArchiMate en el lienzo.
- **No objetivos:** tipos o vistas ArchiMate propios (capas de negocio/aplicación/tecnología, motivación completa);
  importar diagramas; UML (opción C, más adelante si se baja al diseño de software).
- **Anti-objetivos:** que exportar e importar pierda o deforme el modelo NAF (ida y vuelta Vértice → `.xml` → Vértice
  debe dar lo mismo); que un `.xml` exportado no se abra en Archi por relaciones no válidas en ArchiMate.

## Enfoques considerados

1. **Open Exchange XML propio + reutilizar la tubería de importar Excel (elegido).** Se genera el XML a mano (texto) y se
   lee con `DOMParser` del navegador; lo leído se convierte al mismo «libro» `{elementos, relaciones}` que produce
   `leerLibro`, y de ahí `analizar` / `ejecutar` y el diálogo de importar ya existentes. Sin bibliotecas nuevas (CSP).
2. **CSV de Archi** (tres ficheros: elementos, relaciones, propiedades). Más simple, pero solo lo lee Archi y no lleva
   vistas. Descartado.
3. **Scripts jArchi.** Exige Archi y un plugin en cada puesto. Descartado.

Uso elegido por el usuario: opción A (intercambiar y presentar) con variante 2 (exportar e importar elementos y
relaciones; los diagramas no se importan).

## Equivalencias (fijas, en el catálogo)

| NAF (tipo) | ArchiMate (`xsi:type`) | Al importar también se acepta |
|---|---|---|
| objetivo | Goal | Outcome |
| capacidad | Capability | — |
| fase | Plateau | — |
| servicio | ApplicationService; TechnologyService si su capa C3 es Core Enterprise Services o Communications Services | BusinessService |
| interfaz | ApplicationInterface | TechnologyInterface, BusinessInterface |
| nodo | BusinessActor | — |
| actividad | BusinessFunction | BusinessProcess |
| informacion | relación **Flow** entre sus nodos emisor y receptor (no es elemento) | — |
| software | ApplicationComponent | SystemSoftware |
| recurso | Node | Device |
| plataforma | Equipment | Facility |
| rol | BusinessRole | — |
| conexion | CommunicationNetwork | Path |
| estandar | Constraint | Principle |

Cualquier otro tipo ArchiMate (Requirement, Artifact, Junction, Location, Grouping…) se descarta al importar, con su
motivo en la lista («Requirement: los requisitos van en el módulo Requisitos»; resto: «sin equivalente NAF»).

**Relaciones.** Cada relación NAF se exporta con un tipo ArchiMate **solo si el par de tipos está en la tabla de pares
válidos**; si no, como **Association**. Siempre lleva la propiedad `NAF relación` con la clave NAF (`descompone`,
`realiza`…), que es lo que manda al importar.

| NAF | ArchiMate (si el par es válido) | Pares válidos |
|---|---|---|
| descompone | Composition | mismo tipo en ambos extremos |
| depende | Serving | Capability → Capability |
| soporta | Serving | Application/TechnologyService → BusinessFunction |
| contribuye | Realization | BusinessFunction → Capability |
| implementa | Realization | ApplicationComponent → ApplicationService; Node → TechnologyService |
| realiza | Assignment | BusinessRole → BusinessFunction |
| cumple | Realization | cualquiera → Constraint |
| intercambia, conecta, resto | Association | — |
| emite / recibe / transporta | no se exportan como relación: van dentro del Flow (abajo) | — |

**Flujos de información.** Cada INF se exporta como `Flow` de su emisor a su receptor, con nombre, documentación y
propiedades `NAF código`, sus atributos (Contenido, Sentido, Criticidad…, con el nombre de `ATRIBUTOS`) y
`NAF transportado por` (códigos de las CNX separados por comas). Un INF sin emisor o sin receptor no se puede expresar
como Flow: se exporta como `BusinessObject` con `NAF tipo = informacion` y se avisa en el resumen de exportación.

## Exportar

- Botón **«Exportar ArchiMate (.xml)»** junto a «Exportar proyecto (Markdown)»; descarga `<proyecto>-archimate.xml`.
- Formato: ArchiMate Model Exchange File Format 3.x, espacio de nombres `http://www.opengroup.org/xsd/archimate/3.0/`.
  - `model` con `name` del proyecto; `identifier` de cada objeto = `id-` + id interno (válido como `xsd:ID`).
  - `propertyDefinitions`: NAF código, NAF tipo, NAF relación, Estado, Capa C3, Requisitos, NAF transportado por, y los
    atributos de flujos y conexiones.
  - Propiedades por elemento: NAF código, NAF tipo, Estado, Capa C3 (si tiene), atributos (si tiene) y **Requisitos**
    (ids de requisito trazados, separados por comas; solo informativo).
  - `views/diagrams`: una `view` por vista NAF (nombre «L3 · Conectividad de nodos — <nombre>»), con un `node` por
    caja en las **posiciones guardadas** (o las calculadas si no hay) y un `connection` por relación de la vista que
    se haya exportado como relación (no las que van dentro de un Flow).
- Elementos Retirados también se exportan (con su Estado); la vista solo lleva lo que tiene.

## Importar

- Botón **«Importar ArchiMate…»** junto a «Importar Excel…», mismo permiso (quien puede editar) y **mismo diálogo**:
  resumen, lista de errores, vista opcional de destino, un paso de deshacer.
- Se lee con `DOMParser`; un fichero que no es XML o no tiene `model` ArchiMate da «No se pudo leer el fichero como
  ArchiMate (.xml)».
- Conversión a libro: cada elemento con equivalente es una fila de «Elementos» (Tipo, Código, Nombre, Descripción, Capa
  C3, atributos); cada relación una fila de «Relaciones». Luego `analizar` y `ejecutar` sin cambios de regla:
  **solo añade**, lo que ya existe por código no se toca, lo nuevo entra como Propuesto.
- Código: la propiedad `NAF código` si viene; si no, el siguiente libre del prefijo del tipo (`siguienteId`) contando
  los del modelo y los ya asignados en el fichero.
- Tipo de relación: la propiedad `NAF relación` si viene; si no, la primera relación NAF cuyo tipo ArchiMate y par de
  tipos NAF coinciden (Composition/Aggregation entre mismo tipo → descompone); si ninguna, se descarta con motivo.
- `Flow` entre dos nodos → un INF (código de `NAF código` o nuevo; nombre del Flow, o «Flujo <origen> → <destino>» si
  no tiene) + `emite`, `recibe` e `intercambia` si falta; `NAF transportado por` → `transporta`. Un Flow entre otros
  tipos se descarta («Flow solo entre nodos»).
- Las trazas a requisitos **no se importan** (la propiedad Requisitos es informativa): las trazas se crean en Vértice.
- La «fila» de cada error es el orden en el fichero y la «hoja» es «ArchiMate (elementos)» / «ArchiMate (relaciones)»;
  el motivo lleva el nombre del objeto.

## Notación

- Selector **«Notación: NAF / ArchiMate»** en la barra del lienzo. Es de cada persona (se guarda en el navegador), no
  cambia el modelo ni la vista; vale para todas las vistas.
- En ArchiMate, cada caja usa el color de relleno de su capa ArchiMate (Estrategia/motivación, Negocio, Aplicación,
  Tecnología, Implementación) y lleva el icono ArchiMate de su tipo, pequeño, en la esquina superior derecha. Código,
  nombre, marcas de aviso y de trazas no cambian. Las líneas se dibujan con el estilo de su relación ArchiMate
  (Composition con rombo relleno, Realization discontinua con punta hueca, Serving con punta abierta, Assignment con
  punto y punta, Association línea simple, Flow discontinua con punta rellena).
- Exportar SVG / PNG de la vista sale con la notación en uso. El documento PDF y el Markdown siguen en NAF.

## Calls del implementador (decididas por el diseñador, no por el usuario)

- Colores de capa: los habituales de ArchiMate (Negocio `#ffffb5`, Aplicación `#b5ffff`, Tecnología `#c9e7b7`,
  Estrategia `#f5deaa`, Motivación `#ccccff`, Implementación `#ffe0e0`).
- La conversión XML ↔ libro va en `js/archimate.js` sin DOM: la exportación produce el texto; la importación recibe un
  árbol simple `{nombre, atributos, hijos, texto}` que el navegador obtiene del `DOMParser`. Así se prueba en node;
  la ida y vuelta completa se prueba en e2e con el `DOMParser` real.
- La tabla de pares válidos puede ampliarse si el constructor confirma otros pares en la norma; la regla (si no está en
  la tabla, Association + `NAF relación`) no cambia.

## Pruebas clave

- Ida y vuelta: proyecto demo → exportar → importar en un modelo vacío → mismos elementos (tipo, código, nombre, capa,
  atributos), mismas relaciones y mismos flujos con sus conexiones.
- Todo `xsi:type` de relación exportado está en la tabla de pares válidos o es Association.
- Importar un `.xml` ajeno (sin propiedades NAF) con tipos con y sin equivalente: lo mapeable entra, lo demás sale en
  la lista con su motivo; códigos nuevos sin choques.
- El XML es bien formado (`DOMParser` sin `parsererror`), con caracteres especiales en nombres (`&`, `<`, comillas, tildes).
- Notación: cambiar el selector repinta con colores e iconos ArchiMate y persiste al recargar.
