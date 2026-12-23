# Arquitectura · Paquete de diseño, nombres NAFv4.1 y trazabilidad con Modular — diseño

Fecha: 2026-12-23 · Estado: aprobado (con las diferencias adicionales de §2.1)

## Intención

- El equipo quiere entregar el diseño repartido en ficheros, eligiendo las vistas, y no un único `.puml` con todo.
- El módulo debe usar los nombres de NAFv4.1 y exportar las needlines como pide la guía ArchiMate de la OTAN.
- Todo cambio que se haga aquí en el motor o en Requisitos debe quedar anotado para poder llevarlo a Modular.

## Decisiones del usuario

- Se empieza por el paquete y la alineación con NAFv4.1; después, el proceso ASR → ADR → ICD → Budgets por fases.
- Un PDF con todas las vistas elegidas, y una ficha `.md` por vista.
- UML o ArchiMate se elegirá **al crear el proyecto**, porque no son equivalentes. Se hace en su propia fase; aquí sigue el selector actual.
- Los cambios en motor y Requisitos quedan trazados.

## No objetivos

- La notación UML, los subtipos de nodo, la relación «especializa», las vistas S2, C1-S1 y L4-P4, y el proceso ASR.
- Orden entre actividades en L4, estructura de nodos dentro de L2 y grupos de capacidades: son datos nuevos del modelo, no notación.
- Importar un Grouping ajeno: en ArchiMate agrupa cualquier cosa; solo se importa como nodo si trae «NAF tipo».
- Imágenes SVG dentro del paquete.
- Cambiar los nombres de vistas ya creadas: su nombre es un dato del usuario.

## Lo que no puede pasar

- Que un nombre de vista se salga de su carpeta en el ZIP (`../`) o que dos vistas se pisen.
- Que un paquete de una línea base mezcle datos del modelo actual.
- Que una vista sin aprobar salga en el PDF sin decir su estado.
- Que un fichero ArchiMate exportado antes de este cambio deje de importarse igual.
- Que se cambie un fichero copiado de Modular sin que las pruebas lo digan.

## Enfoques considerados

**Entrega de varios ficheros:** varias descargas sueltas (los navegadores las bloquean y en Android son incómodas), escribir en una carpeta (solo vale en escritorio) o **un ZIP** (elegido: una descarga, igual en todas partes). JSZip 3.10.1 ya está en `app/vendor/`.

**Trazabilidad con Modular:** solo anotar a mano (se olvida), comparar con el repositorio de Modular (no siempre está a mano) o **guardar la huella de cada fichero copiado** (elegido: se comprueba sin red en cada pasada de pruebas).

## 1. Paquete de diseño (.zip)

En «Exportar…» › Proyecto, el formato **«Paquete de diseño (.zip)»** sustituye a «PlantUML (.puml), todas las vistas». La exportación de la vista actual a `.puml` se mantiene.

```
Formato   (•) Paquete de diseño (.zip): PDF, PlantUML y fichas
Origen    [ Estado actual                      v]
Vistas    [Todas] [Ninguna]
          [x] C1 · Capacidades de mando   Aprobado
          [x] L3 · Nodos del escenario    Aprobado
          [ ] P3 · Enlaces                Propuesto
Notación: NAF (la del selector de la barra)
```

- **Origen:** estado actual o una línea base cerrada e íntegra. Al cambiarlo, la lista muestra las vistas de ese origen.
- **Marcadas al abrir:** las aprobadas del estado actual; todas las de una línea base.
- **Sin ninguna marcada** no se exporta: «Elige al menos una vista».
- **Orden** en la lista, el índice y el PDF: el de la NAF Grid.

Contenido de `arquitectura-<código>[-<línea base>]-<fecha>.zip`:

```
LEEME.md               proyecto, fecha, origen, notación y tabla: vista, estado, ficha y PlantUML
documento.pdf          todas las vistas elegidas y los anexos de siempre
C1-Capacidades_de_mando/
  C1-Capacidades_de_mando.puml
  C1-Capacidades_de_mando.md
```

- **Nombre de carpeta:** `<NAF>-<nombre>` sin tildes, solo `[A-Za-z0-9._-]`, con el nombre recortado a 60 caracteres. Si dos coinciden (sin distinguir mayúsculas), la segunda lleva `_2`.
- **PDF:** incluye las vistas elegidas aunque no estén aprobadas; el título de cada sección acaba con su estado, y la portada dice «Estado actual: vistas elegidas». Los anexos siguen siendo del proyecto entero. El formato «Documento PDF» suelto no cambia: solo las aprobadas.
- **Ficha `.md`:** la que ya genera «Vista actual › Markdown».
- **Avisos:** los flujos sin emisor o receptor se avisan como hoy.

## 2. NAFv4.1

Fuente: «NAFv4.1 ArchiMate Implementation» (OTAN), índice y §7.3, §24.3 y §26.3.

| Vista | Nombre NAF: antes → ahora | Nombre en castellano: antes → ahora |
|---|---|---|
| C3 | Enterprise Capability Dependencies → **Capability Dependencies** | sin cambio |
| L2 | Logical Scenario → **Logical Structure** | Nodos Lógicos → **Estructura Lógica** |
| L3 | Node Interactions → **Logical Interactions** | Conectividad de Nodos → **Interacciones Lógicas** |
| P1 | Resource Types → **Resource Taxonomy** | sin cambio |
| P3 | Resource Connectivity → **Resource Interactions** | Conectividad de Recursos → **Interacciones de Recursos** |

El módulo y su README dicen «NAFv4.1». La skill `arquitecto-nafv4-c3` y el ejemplo de C1 usan los mismos nombres; su rejilla se copia del índice de la guía.

**Needline (`intercambia`) entre nodos:** pasa de Association a **Flow** en el XML ArchiMate, en PlantUML y en el lienzo con notación ArchiMate. El XML conserva la propiedad «NAF relación = intercambia».

**Flujos de información: se quedan como Flow.** La propuesta inicial era convertirlos en objetos asociados a la needline. Se descarta: §26.3 admite las interacciones lógicas como relaciones Flow entre los ejecutantes, que es lo que ya hacemos, y así se conservan el sentido y la compatibilidad al importar.

### 2.1 Diferencias adicionales con la guía ArchiMate (pedidas por el usuario)

| Tipo del modelo | Antes | Ahora | Especialización |
|---|---|---|---|
| nodo | BusinessActor | **Grouping** | # Node |
| actividad | BusinessFunction | **BusinessProcess** | # Operational Activity |
| recurso | Node | **Device** | # Device |
| estándar (norma) | Constraint | **Contract** | # Standard |
| estándar (protocolo) | Constraint | **Artifact** | # Protocol |
| objetivo, capacidad, fase | — | sin cambio | # Goal, # Capability, # Enterprise Phase |
| servicio | — | sin cambio | # Application Service o # Technology Service |
| interfaz | — | sin cambio | # Application Service Interface |
| software, plataforma, rol, conexión | — | sin cambio | # Application, # Equipment, # Post, # Communication Network |
| flujo sin emisor o receptor | — | BusinessObject | # Information Object |

- El recurso pasa a Device porque en NAFv4.1 el Node de ArchiMate es «# Logical Technology», del nivel lógico.
- **Prefijo «#»:** en notación ArchiMate, bajo el código de cada caja del lienzo y en la leyenda; en PlantUML, como `«# Node»` en la etiqueta; en el XML, en la propiedad «NAF especialización». En la notación propia no sale.
- **Un nodo que descompone a otro** es Aggregation (§24.3), no Composition.
- **Protocolos y normas en P3 (§35.3):** el estándar tiene un atributo **Clase** (Norma o Protocolo; vacío = Norma). La vista P3 admite estándares y la relación «cumple»: una conexión física cumple su protocolo y su norma. En ArchiMate «cumple» pasa a Association.
- **Importar ficheros anteriores:** la propiedad «NAF tipo» manda, así que no cambia nada. Sin ella siguen valiendo los tipos antiguos (BusinessActor, BusinessFunction, Node, Constraint) y se añade Contract como estándar. Un Artifact ajeno se sigue descartando con aviso.

**Importación:**

| Llega | Se importa como |
|---|---|
| Flow o Association con «NAF relación = intercambia» | needline |
| Flow entre nodos sin esa propiedad | flujo de información y su needline (como hoy) |
| Association entre nodos sin propiedad | needline (como hoy) |

## 3. Trazabilidad con Modular

Hoy todo lo copiado es idéntico al commit `07aaee0` de Modular, salvo `escritorio/src-tauri/tauri.conf.json`, que cambia el nombre de la app a propósito.

- **`herramientas/origen.json`** guarda el origen (repositorio, commit y versión), la huella SHA-256 **original** de cada fichero copiado y la lista de cambios: `{ fichero, sha256, motivo, llevar }`.
  - La huella original no se actualiza nunca al cambiar un fichero: así siempre se sabe qué difiere de Modular. Solo cambia al volver a copiar desde Modular.
  - `llevar: false` marca lo que es propio de este repositorio.
- **`herramientas/origen.mjs`**:
  - `anotar <fichero> "<motivo>" [--no-llevar]` apunta el cambio en `origen.json` y en `MOTOR-ORIGEN.md`;
  - `parche` escribe por la salida un parche con lo que hay que llevar a Modular, para `git apply`;
  - `comprobar` lista lo que no cuadra.
- **Una prueba** falla si un fichero copiado cambia, desaparece o se añade sin anotar, o si vuelve a cambiar después de anotado.

Cubre `app/motor`, `app/vendor`, `app/demo`, `app/manuales`, las cuatro páginas del motor, `app/modulos/requisitos`, `app/modulos/vv`, `app/modulos/package.json`, `escritorio`, `motor`, `herramientas` (los cuatro ficheros copiados), `tests/motor`, `tests/requisitos` y `tests/e2e/entorno.mjs`.
