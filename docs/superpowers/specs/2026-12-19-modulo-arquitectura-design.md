# Módulo Arquitectura (NAFv4 + Taxonomía C3) para Vértice — Diseño

Fecha: 2026-12-19 · Estado: borrador para aprobación

## 1. Intención y porqué

El equipo de arquitectos necesita modelar la arquitectura de los proyectos que ya gestiona en Vértice siguiendo **NAFv4.1** y la **Taxonomía C3 de la OTAN**, con trazabilidad y diagramas, sin licencias de Enterprise Architect ni Cameo.

Lo que aportan esas herramientas, y lo que este módulo debe dar, es un **repositorio de modelo**: cada elemento (capacidad, actividad, servicio, recurso…) existe una sola vez y aparece en tantas vistas como haga falta; las vistas y diagramas se generan a partir del modelo, y la trazabilidad se puede consultar en lugar de mantenerla a mano en documentos.

El módulo será un módulo más de Vértice (Modular), porque Vértice ya resuelve el trabajo en equipo sobre una carpeta compartida (SharePoint/OneDrive o red), los roles y la aprobación, las trazas entre módulos y la aplicación de escritorio sin conexión.

## 2. Objetivos

1. Un modelo NAFv4 por proyecto, guardado en la carpeta compartida del proyecto, editable por varios arquitectos a la vez sin pisarse.
2. Un **editor de diagramas propio en SVG** en el que cada vista NAF es un diagrama del modelo.
3. Trazabilidad interna consultable: capacidad (C) ← actividad lógica (L) ← servicio (S) ← recurso (P), con matriz y avisos de huecos.
4. Clasificación de servicios, aplicaciones y recursos en las capas de la Taxonomía C3.
5. Exportar cada vista: SVG/PNG, y Markdown con tablas y Mermaid en el formato de la skill `arquitecto-nafv4-c3`; matriz de trazabilidad a Excel.
6. Al terminar, el módulo se integra en Modular copiando su carpeta, sin reescribirlo.

## 3. No objetivos (por ahora)

- Conexión con los demás módulos de Vértice. Se deja preparada (prefijo de traza `arq:` y API pública), pero no se enlaza con Requisitos ni Roadmap en esta fase.
- UML, SysML, UAF completos, simulación o generación de código.
- Importar/exportar XMI desde EA o Cameo.
- Cargar el catálogo completo oficial de la Taxonomía C3 (se usan las capas; el catálogo detallado se podrá importar después).
- Instaladores de escritorio desde `archi`: se desarrolla y prueba en modo navegador (demostración); la app de escritorio llega con la integración en Modular.

## 4. Anti-objetivos (sería un fracaso aunque funcione)

- Que un diagrama contenga algo que no está en el modelo (cajas o flechas "dibujadas sueltas").
- Que dos arquitectos trabajando a la vez pierdan trabajo sin aviso.
- Que el motor copiado en `archi` se modifique y diverja de Modular.
- Que el módulo no cumpla el contrato de Vértice y haya que rehacerlo para integrarlo.

## 5. Restricciones

- **Contrato de módulo de Vértice (`modulo.json` versión 3)**: carpeta `app/modulos/arquitectura/`, `js/motor.js` (ganchos), `js/publico.js` (API de solo lectura), cabecera, buscador y tutorial comunes, roles estándar (Administrador, Responsable, Técnico, Revisor).
- **Política de seguridad de contenido de Vértice**: sin scripts, estilos ni conexiones externas. Cualquier librería va copiada en `app/vendor/` con su licencia. El editor de diagramas no usa librerías externas.
- **Escrituras simultáneas**: se guarda con las primitivas del motor. Este módulo usa la **colección** (`abrirColeccion`, un sobre JSON por elemento, con versión y conflictos a `conflictos/`).
- **Motor replicado sin cambios**: `app/motor/` se copia de Modular en la versión 2.0.54 (commit `07aaee0b`), anotando el origen en `archi/MOTOR-ORIGEN.md`. Si el módulo necesita algo del motor, se apunta en ese fichero como cambio pendiente para Modular; no se toca la copia.
- Interfaz y textos en español; nombres oficiales NAF en inglés entre paréntesis.

## 6. Enfoques considerados

| Enfoque | Qué es | Por qué sí / no |
|---|---|---|
| A. Diagramas automáticos (Mermaid) | Se generan del modelo, sin edición manual | Rápido, pero ilegible a partir de ~30 cajas y sin control de la disposición. Descartado como editor; se mantiene **solo como exportación**. |
| **B. Editor propio en SVG, por fases** | Colocación automática primero, luego edición manual con posiciones guardadas | **Elegido por el usuario.** Da la experiencia de EA/Cameo, sin dependencias, en la línea del diagrama de Requisitos (`requisitos/js/v-diagrama.js`). Más trabajo, repartido en fases. |
| C. Librería de edición de grafos | Integrar un editor existente | Editor completo antes, pero dependencia grande, licencia y estilo a vigilar. Descartado. |

Sobre dónde desarrollarlo: el usuario eligió **replicar el motor en el repositorio `archi`** y montar el módulo aislado, para resolver primero el diagramado sin afectar a Modular.

## 7. Diseño

### 7.1 Estructura del repositorio `archi`

```
archi/
  MOTOR-ORIGEN.md            versión y commit de Modular copiados; cambios pendientes para el motor
  app/
    inicio.html, usuarios.html, index.html     copiados de Modular
    motor/                   copia exacta de Modular
    vendor/                  copia exacta de Modular (jsPDF, xlsx…)
    modulos/
      indice.js              generado solo con «arquitectura»
      arquitectura/          EL MÓDULO (lo único que se integra después)
  herramientas/              indice-modulos.py, nuevo-modulo.py, aplicar-csp.py, empaquetar-demo.py (copiados)
  tests/motor/               copiados (deben seguir pasando)
  tests/arquitectura/        pruebas de lógica del módulo
  tests/e2e/                 pruebas en navegador del módulo
  .claude/skills/arquitecto-nafv4-c3/   (ya existe)
```

El módulo se crea con `python3 herramientas/nuevo-modulo.py arquitectura --nombre "Arquitectura" --prefijo arq --icono cubo` y se amplía desde ahí.

### 7.2 Modelo (metamodelo NAFv4 reducido + C3)

Tres tipos de objeto, cada uno en su sobre de la colección:

**Elemento** — `elementos/<id>.json`

| Campo | Contenido |
|---|---|
| `id` | Identificador estable, asignado al crear, nunca cambia (p. ej. `CAP-0007`). Es lo que usan relaciones, vistas y trazas (`arq:CAP-0007`). |
| `codigo` | Código visible y editable (p. ej. `C1-1.2`). |
| `tipo` | Uno del catálogo de tipos (abajo). |
| `nombre`, `descripcion` | Texto. |
| `capaC3` | Capa de la Taxonomía C3 (para servicios, aplicaciones y recursos; opcional en el resto). |
| `estado` | Propuesto, En revisión, Aprobado, Retirado. |
| `por`, `ts` | Autor y fecha (los pone la colección). |

**Relación** — `relaciones/<id>.json`: `id`, `tipo`, `de`, `a` (ids de elemento), `descripcion`.

**Vista** — `vistas/<id>.json`: `id`, `codigoNaf` (C1, C3, L2, L4, S1, P2…), `nombre`, `proposito`, `elementos` (lista de ids incluidos), `posiciones` (`{id: {x, y, w, h}}`, vacía hasta la fase 2), `supuestos`.

Catálogo inicial de tipos (configurable en un fichero de configuración del módulo):

| Fila NAF | Tipos de elemento |
|---|---|
| C – Concepts | Objetivo (Enterprise Goal), Capacidad (Capability), Fase (Enterprise Phase) |
| S – Service Specifications | Servicio (Service), Interfaz de servicio (Service Interface) |
| L – Logical Specifications | Nodo lógico (Node), Actividad lógica (Logical Activity), Intercambio de información (Information Exchange) |
| P – Physical Resource Specifications | Sistema/Recurso (Resource), Software, Plataforma, Rol/Personal, Conexión física |
| A – Architecture Meta-Data | Estándar (Standard) |

Relaciones iniciales: `descompone` (padre–hijo, mismo tipo), `depende` (C3), `contribuye` (actividad → capacidad), `soporta` (servicio → actividad), `implementa` (recurso → servicio), `realiza` (recurso → actividad), `intercambia` (nodo → nodo, con información), `conecta` (recurso → recurso), `cumple` (elemento → estándar).

Capas C3 (lista fija editable): Operational Context, Operational Capabilities, User Applications, COI Services, Core Enterprise Services, Communications Services, Information Assurance (transversal), SMC (transversal).

**Definición de vista como datos**: cada código NAF admitido declara qué tipos de elemento y de relación muestra y su disposición automática por defecto. Así añadir una vista nueva es añadir una entrada de configuración, no código:

| Vista | Tipos mostrados | Relaciones | Disposición automática |
|---|---|---|---|
| C1 Capability Taxonomy | Objetivo, Capacidad | descompone | Árbol |
| C3 Capability Dependencies | Capacidad | depende | Capas (grafo dirigido) |
| L2 Logical Scenario / L3 Node Interactions | Nodo | intercambia | Capas |
| L4 Logical Activities | Actividad, Capacidad | descompone, contribuye | Árbol + capas |
| S1 Service Taxonomy | Servicio | descompone | Árbol, agrupado por capa C3 |
| P1/P2 Resource Types/Structure | Recursos | descompone | Árbol |
| P3 Resource Connectivity | Recursos | conecta | Capas |

### 7.3 Editor de diagramas SVG, por fases

Separado en dos piezas: **disposición** (lógica pura, sin DOM, probada con `node --test`) y **dibujo/interacción** (SVG en la página).

**Fase 1 — Vistas generadas y navegables**
- Disposición automática propia: árbol (para taxonomías) y por capas tipo Sugiyama simplificado (para grafos dirigidos), con conectores ortogonales.
- Zoom, desplazamiento, selección de un elemento → panel lateral con sus datos y sus relaciones de traza (arriba y abajo de la cadena C←L←S←P).
- Color por tipo o por capa C3, con leyenda; nunca se distinguen dos cosas solo por un tono parecido (igual que Requisitos).
- Crear y editar elementos y relaciones desde formularios y desde el panel (todavía no arrastrando en el lienzo).
- Exportar SVG y PNG.

**Fase 2 — Edición de la disposición**
- Arrastrar cajas; las posiciones se guardan en la vista. Elementos nuevos sin posición se colocan automáticamente.
- "Recolocar automáticamente" para toda la vista o la selección.
- Selección múltiple, alinear y distribuir; rejilla magnética.
- Deshacer/rehacer (usando `motor/deshacer.js`).

**Fase 3 — Modelado desde el lienzo**
- Paleta con los tipos admitidos por la vista: arrastrar al lienzo crea el elemento en el modelo.
- Dibujar una relación entre dos cajas: solo ofrece los tipos de relación válidos entre esos tipos de elemento.
- Añadir a la vista un elemento existente (buscador) y quitarlo de la vista sin borrarlo del modelo; borrar del modelo avisa de en qué vistas y relaciones aparece.

### 7.4 Trazabilidad y validación

- **Matriz de trazabilidad**: filas = servicios/recursos, columnas = actividad (L4) y capacidad (C1) a las que llegan; exportable a Excel.
- **Reglas de validación** (las de la skill), con un panel de avisos:
  - Todo servicio soporta al menos una actividad lógica.
  - Todo recurso implementa un servicio o realiza una actividad.
  - Toda actividad contribuye a al menos una capacidad.
  - Todo servicio, aplicación y recurso tiene capa C3.
  - Relaciones solo entre tipos permitidos.
- **Análisis de impacto**: desde un elemento, todo lo que depende de él hacia arriba y hacia abajo.

### 7.5 Trabajo en equipo

- Guardado con la colección del motor: un sobre por elemento, relación y vista. Dos arquitectos que editan elementos distintos no chocan.
- Si dos personas editan la misma vista (posiciones), la segunda ve el conflicto en **Conflictos** (como en V&V) para aplicar o descartar su versión.
- Aviso visible "X está editando esta vista" a partir de un fichero de presencia con caducidad (sin bloquear a nadie).
- Roles: Técnico crea y edita; Revisor revisa y da visto bueno sin editar; Responsable aprueba vistas (el estado de la vista pasa a Aprobada); Administrador configura catálogos (tipos, capas C3, vistas).

### 7.6 Exportación

- Por vista: SVG, PNG, y Markdown en el formato de la skill (cabecera `[Vista XN]`, propósito, tabla de elementos con capa C3, diagrama Mermaid, tabla de trazabilidad, supuestos y huecos).
- Proyecto completo: documento Markdown con todas las vistas aprobadas; matriz de trazabilidad en Excel.

### 7.7 Preparado para integrar (sin conectar todavía)

- `modulo.json` con prefijo de traza `arq` y objetos trazables (`capacidad`, `actividad`, `servicio`, `recurso`).
- `js/publico.js` expone en solo lectura las capacidades (para que Roadmap las tome más adelante) y los elementos trazables.
- Integración futura: copiar `app/modulos/arquitectura/` a Modular, regenerar el índice, pasar las pruebas. Las trazas con Requisitos (`arq:` ↔ `req:`) y que Roadmap consuma las capacidades de Arquitectura son trabajo posterior.

## 8. Pruebas

- `tests/motor/` copiados de Modular siguen pasando sin cambios.
- `tests/arquitectura/`: modelo (crear, relacionar, validar reglas, impacto), disposición automática (sin solapes, orden por capas, estabilidad ante cambios pequeños), exportación Markdown.
- `tests/e2e/` (Playwright): abrir el módulo en modo demostración, crear una C1 con tres niveles, ver el diagrama, exportar SVG/Markdown; dos sesiones editando el mismo elemento acaban en un guardado y un conflicto.
- Datos de demostración: la C1 de ejemplo de `examples/` cargada como proyecto demo.

## 9. Decisiones tomadas en la conversación

- Módulo de Vértice, para los mismos proyectos que ya se gestionan allí.
- Arquitectura es la dueña de las capacidades; Roadmap las tomará de aquí más adelante.
- La PBS de Planificación se queda separada (orientada a ejecución), sin fusionarla con las vistas P.
- Desarrollo en `archi` con réplica del motor, módulo aislado de los demás.
- Editor propio en SVG, por fases.

## 10. Decisiones del diseñador (revisables)

- Identificador estable (`CAP-0007`) separado del código visible (`C1-1.2`), para que renombrar no rompa trazas.
- Un sobre por elemento/relación/vista (colección) en vez de un documento único con bloqueo.
- Posiciones guardadas en la vista (conflicto por vista, no por caja).
- Orden de fases 1 → 2 → 3 y conjunto inicial de vistas de la tabla 7.2.
- Desarrollo y pruebas en modo navegador; escritorio al integrar en Modular.

## 11. Para quien lo construya

- Comprobar al copiar el motor que arranca con un único módulo en el índice: `proyecto.js` y `conflictos.js` nombran `requisitos` y `vv`; si fallan sin esos módulos, anotarlo en `MOTOR-ORIGEN.md` y resolverlo con el mínimo cambio en el índice o la demo, nunca editando el motor.
- Algoritmo concreto de disposición, estilo visual (siguiendo `comun.css`), estructura interna de ficheros JS del módulo.
- Formato exacto del fichero de configuración de tipos, relaciones y vistas.
