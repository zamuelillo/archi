# ICD por componente y contratos entre componentes: diseño

**Estado:** aprobado (sustituye a la primera versión, que hacía un ICD por pareja)

## Por qué

- Un **ICD** describe las interfaces de **un componente**: qué ofrece, con qué protocolo y formato. Existe aunque todavía no se conecte nadie.
- Un **contrato** es lo que acuerdan **dos componentes** al conectarse: qué interfaces y flujos usan y en qué condiciones.
- Un componente conectado a cinco equipos tiene un ICD y cinco contratos.
- Es la segunda fase del proceso ASR → ADR → SAD → ICD → Budgets.

## Qué se consigue

- Declarar las interfaces de cada componente y publicar su ICD con versiones aprobadas.
- La lista de fronteras del sistema, siempre al día, con el estado de su contrato.
- Saber qué ha cambiado desde que se aprobó un ICD o un contrato, y qué contratos toca un cambio de interfaz.
- Conexiones entre aplicaciones, de energía y mecánicas, no solo de comunicaciones.

## Qué queda fuera

- El detalle de una API (esquemas, OpenAPI): solo un campo que dice dónde está.
- Comprobar que dos interfaces son compatibles y los límites numéricos (fase de Budgets).
- Exigir ICD o contrato según el tipo de proyecto: perfiles de rigor.
- Congelar ICD y contratos en las líneas base: cada versión aprobada ya guarda su contenido.
- Excel de las listas y firma del externo dentro de la herramienta.

## Enfoques

| | Qué es | Por qué sí o no |
|---|---|---|
| Un ICD por pareja | Primera versión | Ningún documento describe el componente entero |
| A. ICD con las interfaces conectadas | Se calcula de las conexiones | No se puede publicar sin saber quién se conecta |
| **B. Interfaces declaradas (elegido)** | El componente declara lo que ofrece y las conexiones se enganchan | ICD con contenido, versión y aprobación propios; un tipo nuevo y dos aprobaciones |

## 1. Modelo

- **Tipo nuevo «Interfaz de recurso»** (Resource Interface, `IFR-…`), fila P. NAFv4.1 solo define la interfaz de *servicio*; esta es una extensión nuestra y así consta en el README. No sustituye al tipo «Interfaz de servicio», que sigue igual.
- **Atributos:** Naturaleza (Información · Señal · Energía · Mecánica), Capa de la interfaz (Tecnología · Aplicación), Medio (o conector), Capacidad, Formato de datos y Especificación (dónde está el detalle).
- **Relaciones:**
  - Recurso, software o plataforma *ofrece* → interfaz. Cada interfaz es de un solo componente.
  - Conexión *usa* → interfaz, como mucho una por extremo.
  - La interfaz *cumple* normas y protocolos y se traza a requisitos.
- **Declararlas es opcional.** Una conexión sin interfaces sigue valiendo.
- **Software como extremo de conexión**, que hoy no se admite.
- **«Naturaleza» también en la conexión** (Información por defecto). Las que no son de Información no salen como «HUÉRFANO» aunque no lleven flujos, y sus extremos cuentan como usados.
- **Vista P3:** admite software e interfaces de recurso.
- **ArchiMate:** la interfaz sale como `TechnologyInterface` o `ApplicationInterface` según su capa; «ofrece» es Composition desde Device o Application Component y Association desde Equipment; «usa» es Association. Las conexiones de Energía y Mecánica salen como `DistributionNetwork`. Una interfaz ajena sin nuestras propiedades sigue entrando como interfaz de servicio.

## 2. ICD de un componente

**Contenido calculado (es lo que se aprueba y versiona):** el componente y sus interfaces declaradas, con sus atributos, normas, protocolos y requisitos.

**La ficha enseña además, sin versionarlo:** quién usa cada interfaz, el estado de esos contratos y las conexiones que no usan ninguna interfaz declarada. Que alguien se conecte no cambia el ICD.

**Guardado:** referencia (se propone «ICD P3-1»), responsable, notas, estado y versiones.

**Componente externo:** su ICD lo publica su dueño. Aquí no se aprueba: se anota la **referencia y la versión del documento del proveedor**, y se pueden declarar las interfaces que nos afectan.

## 3. Contrato entre dos componentes

Una **frontera** es una pareja de componentes unidos por una o más conexiones de dos extremos; todas van en el mismo contrato. Un repetidor en medio da dos fronteras. Es **externa** si uno de los dos lo es; si lo son los dos, no sale.

**Contenido calculado:** los dos extremos; las conexiones y sus normas; las interfaces que usan, con sus atributos; los flujos con todos sus datos; los requisitos; y, de un extremo externo, la referencia y versión de su ICD.

**Guardado:** referencia (se propone «CTR P3-1 / P3-4»), responsable de cada lado, condiciones acordadas, aceptación del otro lado (quién y cuándo), estado y versiones.

- Al aprobar se anota **en qué versión del ICD de cada lado se basa**, o «sin aprobar».
- Un cambio en una interfaz solo pone «con cambios» los contratos **que la usan**. Los demás solo informan: «se basa en ICD P3-1 v1; vigente v2, sin cambios en lo que usa».
- Un flujo sin conexión cuyos dos nodos tienen recurso, sin compartir ninguno, da una fila **SIN DEFINIR**. Si un nodo está en varios recursos se nombran todos.

## 4. Estados, aprobación y cambios

| Estado | ICD | Contrato |
|---|---|---|
| SIN DEFINIR | — | Hay flujo, pero ninguna conexión |
| SIN ICD · SIN CONTRATO | Nadie lo ha abierto | Nadie lo ha abierto |
| Borrador · En revisión | Sí; si ya hubo una versión, «Borrador (vigente v1)» | Igual |
| Aprobado v*N*, y «con cambios» | Sí | Sí |
| DEL PROVEEDOR · SIN REFERENCIA | Solo externos | — |
| SIN FRONTERA | — | Ya no hay conexión entre los dos |

Mismos papeles que en las vistas, para los dos documentos:
1. Un editor lo envía a revisión. En un contrato lo impiden los bloqueantes de sus flujos y conexiones; en un ICD, no tener ninguna interfaz.
2. Un revisor puede dar el visto bueno.
3. Un responsable lo aprueba, si no fue quien lo editó por último.

- Cada aprobación guarda una **versión** (v1, v2…) con el contenido, los datos guardados, quién y cuándo. No se modifican ni se borran.
- Si el modelo cambió entre lo que el responsable tenía en pantalla y el momento de aprobar, no se aprueba y se enseña lo nuevo.
- La ficha lista las diferencias: «IFR-2 · Formato de datos: JSON → Protobuf», «Conexión nueva: CNX-5».
- Si los requisitos no se han podido leer, no se comparan ni se puede aprobar.
- Editar lo guardado lo devuelve a Borrador; la versión anterior sigue vigente y visible.
- Un contrato externo sin aceptación se puede aprobar, pero dice «Pendiente de aceptación».

Se guarda un fichero por ICD y por contrato en `arquitectura/vertice/acuerdos/`, con la misma sincronización y avisos de conflicto que las vistas. El id sale del componente o de la pareja ordenada: no puede haber dos del mismo. No hay número correlativo; quien lo use lo pone en la referencia.

## 5. Pantalla «ICD y contratos»

Botón «ICD» junto a «Asignación», con dos pestañas. La ficha sale debajo de la lista.

```
[Componentes (ICD)] [Contratos]

Referencia   Componente                   Interfaces  Contratos  Estado
ICD P3-1     Terminal SATCOM del JFHQ     2           2          Aprobado v1, con cambios
ICD P3-4     Buque del MCC (externo)      1           1          DEL PROVEEDOR · ICD-NAV-07 ed. 3
—            Radio HF del JFHQ            0           1          SIN ICD

ICD P3-1 · Aprobado v1, con cambios   [Editar] [Nueva interfaz] [Enviar a revisión] [Markdown]
  Cambios desde v1:  IFR-1 · Capacidad: 4 Mbit/s → 8 Mbit/s
  Interfaz                 Naturaleza   Protocolo   La usa                      Contrato
  IFR-1 Puerto Ethernet    Información  IPv6        CNX-3 → P3-4 Buque (ext.)   Aprobado v1, con cambios
  IFR-2 Alimentación 28 V  Energía      —           nadie                       —
```

- «Nueva interfaz» crea el elemento y lo une al componente en un paso de deshacer.
- En la ficha del contrato, «Interfaces» deja elegir, por conexión, qué interfaz usa en cada extremo.
- Las fichas de componente, interfaz y conexión enlazan con su ICD o contrato.
- Primero lo externo y luego por código. Revisor y lector lo ven sin botones de edición.

## 6. Avisos

No bloquean:

| Aviso | Cuándo |
|---|---|
| Frontera sin definir | Un flujo entre recursos distintos sin conexión |
| Frontera sin contrato | Solo si es externa o lleva algún flujo de criticidad Alta o Crítica |
| Componente sin ICD | Es propio y tiene interfaces declaradas |
| Externo sin referencia | Tiene contrato y no se ha anotado el ICD del proveedor |
| Conexión sin interfaz | Uno de sus extremos declara interfaces y la conexión no usa ninguna |
| Interfaz sin componente | No la ofrece nadie, o la ofrecen varios |
| Con cambios | El modelo ya no coincide con la versión aprobada del ICD o del contrato |
| Contrato sin frontera | Se quedó sin conexión |

Un modelo que no declare interfaces no recibe avisos por ello.

## 7. Salidas

- **Ficha `.md`** de un ICD o de un contrato, desde la pantalla.
- **Paquete de diseño:** carpetas `icd/` y `contratos/` con los que estén abiertos y toquen las vistas elegidas (el componente, o alguna conexión del contrato, está en ellas), enlazados desde `LEEME.md`.
- **PDF:** «Anexo D. ICD y contratos», con esos mismos. En un documento sacado de una línea base no sale, porque no se congelan.

Se exporta el contenido actual. Si no coincide con el aprobado, el documento lo dice y lista los cambios.

## 8. Ejemplo

El proyecto de ejemplo trae: el ICD del terminal SATCOM con dos interfaces, aprobado y con un cambio posterior; el buque externo con su referencia de proveedor; su contrato aprobado, que sale con cambios por esa interfaz; un contrato en borrador con el nodo del LCC; la radio HF sin ICD; y las órdenes al MCC (IE-04) sin definir.
