# Arquitectura · Ventana «Exportar» y exportación a PlantUML — diseño

Fecha: 2026-12-21 · Estado: propuesto

## Intención

El equipo documenta y comparte en wikis, GitLab, Confluence y documentos que ya usan PlantUML. Quiere sacar las vistas de Arquitectura como texto `.puml` que pueda pegar y retocar a mano. Con PlantUML, el módulo tendría ocho formatos de salida repartidos por la pantalla, así que todas las exportaciones se reúnen en una sola ventana «Exportar».

## Objetivos

1. **Exportar a PlantUML** una vista o el proyecto entero.
2. **Una ventana «Exportar»** que reúne todas las salidas del módulo. Sustituye a los botones sueltos.

## No objetivos

- Dibujar PlantUML dentro de la app: haría falta Java, una librería externa o un servidor externo.
- Importar PlantUML.
- Conservar las posiciones del lienzo: PlantUML coloca las cajas por su cuenta.
- Recordar el último formato elegido.

## Lo que no puede pasar (anti-objetivos)

- Que un nombre o una descripción del modelo meta órdenes de PlantUML en el fichero, por ejemplo `!include` de ficheros locales de quien lo dibuja. Las etiquetas van en una sola línea, entre comillas y saneadas.
- Que un `.puml` generado no se dibuje en PlantUML.
- Perder una salida que existe hoy.

## Enfoques considerados

1. **Solo exportar texto `.puml`** (elegido por el usuario). Es barato, sin dependencias, y reutiliza la tabla NAF→ArchiMate.
2. Importar PlantUML: frágil, y nadie trae diagramas PlantUML. Descartado.
3. Dibujar PlantUML en la app: necesita Java o un servidor; la CSP y la confidencialidad lo impiden. Descartado.

Para la ventana: botones sueltos más uno nuevo (descartado a petición del usuario: demasiados formatos) frente a una ventana única con alcance y formato (elegido).

## La ventana «Exportar»

Se abre desde dos sitios:
- **Barra lateral:** «Exportar…» sustituye a «Exportar proyecto (Markdown)», «Exportar ArchiMate (.xml)» y «Documento PDF…». Abre con alcance *Proyecto*.
- **Barra de la vista:** «Exportar…» sustituye a los botones SVG, PNG y Markdown. Abre con alcance *Vista actual*.

```
┌ Exportar ───────────────────────────────────────┐
│ Alcance  (•) Vista actual: C1 · Mapa de capac.  │
│          ( ) Proyecto completo                  │
│                                                 │
│ Formato  (•) Imagen SVG                         │
│          ( ) Imagen PNG                         │
│          ( ) Markdown                           │
│          ( ) PlantUML (.puml)                   │
│                                                 │
│ Notación: NAF (la del selector de la barra)     │
│                          [Cancelar] [Exportar]  │
└─────────────────────────────────────────────────┘
```

Formatos según el alcance:

| Alcance | Formato | Qué hace (igual que hoy salvo PlantUML) |
|---|---|---|
| Vista actual | Imagen SVG | `exportarVista('svg')` |
| Vista actual | Imagen PNG | `exportarVista('png')` |
| Vista actual | Markdown | `exportarVista('md')` |
| Vista actual | PlantUML (.puml) | **nuevo**: `vista-<NAF>-<id>.puml` |
| Proyecto | Markdown (vistas aprobadas) | `exportarProyecto()` |
| Proyecto | ArchiMate (.xml) | `exportarArchimate()` y su aviso |
| Proyecto | PlantUML (.puml), todas las vistas | **nuevo**: `arquitectura-<código>.puml` |
| Proyecto | Documento PDF | al elegirlo aparece el selector «Origen» (estado actual o línea base cerrada) del diálogo actual; luego `generarDocumento` |
| Proyecto | Matriz de trazabilidad (Excel) | `exportarExcel()` |

Reglas de la ventana:
- **Sin vista abierta** (en Matriz, Flujos o Líneas base), «Vista actual» aparece deshabilitada y se elige Proyecto.
- **Notación:** la línea «Notación» solo se ve con SVG, PNG o PlantUML. Dice cuál se usará (la del selector `#sel-notacion`). El PDF siempre sale en NAF, como hoy.
- **Avisos:** los de ArchiMate y PlantUML (flujos sin emisor o receptor) se muestran en un toast, como hoy.
- **Lo que se queda:** el botón «Exportar a Excel» de la pantalla Matriz sigue ahí, porque es contextual. La ventana también lo ofrece.
- **Tutorial:** los pasos que señalaban `#btn-exp-proyecto` y `#btn-doc-pdf` pasan a señalar el nuevo botón de la barra lateral.

## PlantUML

### Ficheros

- Una vista: un bloque `@startuml <id-saneado>` … `@enduml`.
- Proyecto: todas las vistas, en el orden de la NAF Grid (`porVista`), una tras otra en el mismo fichero. PlantUML dibuja cada bloque como un diagrama aparte. Se exportan todas, no solo las aprobadas, igual que ArchiMate, y el título de cada una dice su estado.
- Cabecera de cada bloque: `title <NAF> · <nombre de la vista NAF> — <nombre> (<estado>)` y una línea de comentario con el proyecto y la fecha.

### Contenido de una vista

Son los mismos elementos y relaciones que dibuja el lienzo (`elementosDeVista`, `relacionesDeVista`).
- **Identificadores PlantUML:** `e_` + id saneado a `[A-Za-z0-9_]`.
- **Etiqueta:** `código\nnombre`, entre comillas.
  - Saneado: los saltos de línea y tabuladores pasan a espacio, `"` pasa a `'` y se quitan los caracteres de control.
  - Una etiqueta nunca puede empezar una línea, así que no puede formar una orden de PlantUML.
- **Requisitos trazados:** un comentario `' <código>: REQ-1, REQ-2` antes de cada elemento. No se dibujan.
- **Flujos:**
  - Los flujos (`informacion`) no son cajas de ninguna vista; el lienzo de la L3 los cuenta sobre cada needline. En PlantUML, cada needline (`intercambia`) que lleva flujos se sustituye por una flecha por flujo, del emisor al receptor, con «código nombre» (`Rel_Flow` en ArchiMate). Una needline sin flujos sale como «intercambia». *(Ajustado al implementar: el diseño original suponía flujos dentro de la vista.)*
  - Un flujo sin emisor o receptor no aparece en ningún diagrama y genera el aviso «El flujo X no tiene emisor y receptor: no aparece en ningún diagrama.» cuando el fichero incluye alguna needline.
- **Vista vacía:** un bloque válido con `note "Vista sin elementos" as N1`.

### Notación NAF

- `rectangle "<etiqueta>" <<tipo NAF>> as e_X`.
- Un bloque `skinparam rectangle` por estereotipo, con el color de la fila NAF que usa el lienzo (`COLOR_FILA`): C azul, S morado, L verde, P naranja, A gris.
- Relaciones: `e_A --> e_B : <nombre de la relación NAF>`. `descompone` usa `*--` (composición).

### Notación ArchiMate

- `!include <archimate/Archimate>` (biblioteca estándar incluida en PlantUML).
- **Elementos:** `tipoArchimate(e)` pasado a la macro de su capa: `<Capa>_<Tipo>(e_X, "<etiqueta>")`. Capa según `CAPA_ARCHIMATE`:

  | Capa | Prefijo |
  |---|---|
  | estrategia | `Strategy_` |
  | motivacion | `Motivation_` |
  | negocio | `Business_` |
  | aplicacion | `Application_` |
  | tecnologia | `Technology_` (Equipment pasa a `Physical_Equipment`) |
  | implementacion | `Implementation_` |
  | Grouping | `Grouping` |

  Por ejemplo, Capability pasa a `Strategy_Capability`, BusinessActor a `Business_Actor` y CommunicationNetwork a `Technology_CommunicationNetwork`.
- **Relaciones:** `relacionArchimate(r, M)` pasado a `Rel_<Tipo>(e_A, e_B, "<relación NAF>")`. Los flujos van como `Rel_Flow`.
- Macros comprobadas con PlantUML 1.2025.4: `Strategy_Capability`, `Motivation_Goal`, `Motivation_Constraint`, `Business_Actor/Role/Function/Object`, `Application_Component/Service/Interface`, `Technology_Node/Service/CommunicationNetwork`, `Physical_Equipment`, `Implementation_Plateau`, `Grouping`, `Rel_Composition/Serving/Realization/Assignment/Flow/Association`.

## Restricciones

- No se añaden librerías a la app (CSP). Todo es generación de texto, sin DOM, en un módulo nuevo `js/plantuml.js` con pruebas unitarias en Node.
- No se tocan `app/motor/`, `app/vendor/` ni `app/modulos/requisitos/`.
- Funciona igual en el navegador, en el escritorio (diálogo nativo de guardar) y en Android: reutiliza `descargar()`.

## Verificación

- **Pruebas unitarias** sobre el texto generado:
  - Etiquetas saneadas: un nombre con `"`, un salto de línea y `!include` no produce ninguna línea que empiece por `!`.
  - Identificadores, flujos, vista vacía y comentarios de requisitos.
  - Notación NAF y ArchiMate.
- **Prueba con PlantUML real:** el `.jar` de PlantUML (Maven Central) y Java del entorno de pruebas dibujan sin errores todas las vistas de la demo en las dos notaciones, con `-Playout=smetana` (motor de colocación de PlantUML, sin Graphviz) y `-failfast2` (sale con error si algún diagrama tiene errores). Comprobado a mano el 2026-12-21 con PlantUML 1.2025.4: existen todas las macros de la tabla. Se omite, avisando, si no hay Java o no se puede descargar el `.jar`.
- **e2e:**
  - La ventana abre con el alcance correcto desde los dos botones.
  - Cada formato descarga su fichero, PDF con su origen incluido.
  - Sin vista abierta, «Vista actual» está deshabilitado.
  - Las pruebas que pulsaban los botones antiguos pasan por la ventana.

## Lo que queda al constructor

- Textos exactos de la ventana y su aspecto en el teléfono (usa el `dialogo` de `formularios.js`).
- La elección de macros ArchiMate concretas dentro de la regla anterior.
- El orden de los elementos dentro de cada bloque. Por código, como en ArchiMate.
