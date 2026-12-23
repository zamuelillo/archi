# Documentos de control de interfaz (ICD): diseño

**Estado:** propuesto

## Por qué

- El ICD no se redacta: nace donde dos elementos físicos, o el sistema y algo externo, intercambian algo. El modelo ya tiene casi todo su contenido.
- Es la segunda fase del proceso ASR → ADR → SAD → ICD → Budgets y se apoya en la asignación nodo → recurso y en la marca «Externo».

## Qué se consigue

- La lista de fronteras del sistema, siempre al día, con el estado de cada ICD.
- El contenido de cada ICD calculado del modelo, y un acuerdo guardado con lo que el modelo no sabe: responsables, condiciones, aceptación y versiones.
- Saber qué ha cambiado desde que se aprobó.
- ICD entre aplicaciones y de enlaces de energía o mecánicos, no solo de comunicaciones.

## Qué queda fuera

- Contratos de API detallados (esquemas, OpenAPI): solo un campo para anotar dónde están.
- Límites numéricos comprobables: fase de Budgets.
- Exigir un ICD según el tipo de proyecto: perfiles de rigor.
- Congelar los acuerdos en las líneas base: cada versión aprobada del ICD ya guarda su contenido.
- Excel de la lista de ICD y firma del externo dentro de la herramienta.

## Enfoques

| | Qué es | Por qué sí o no |
|---|---|---|
| A. Solo informe | Se calcula y se exporta | Sin responsables, versiones ni aprobación |
| B. ICD como elemento del modelo | Una caja más, que se rellena | Duplica datos que se desfasan |
| **C. Calculado, con acuerdo (elegido)** | Contenido del modelo; se guarda solo el acuerdo | Sin duplicar, con control de cambios |

## 1. Modelo

- **Software como extremo de conexión.** «Se conecta con» admite también software, y la P3 lo dibuja.
- **«Naturaleza» de la conexión:** Información (por defecto) · Señal · Energía · Mecánica. Las que no son de Información no salen como «HUÉRFANO» aunque no lleven flujos, y sus extremos cuentan como usados.
- **ArchiMate:** las de Energía y Mecánica salen como `DistributionNetwork` («# Distribution Network», que NAFv4.1 ya contempla); el resto siguen como `CommunicationNetwork`. Al importar un `DistributionNetwork` sin propiedades, la naturaleza es Energía.

## 2. Fronteras

Una frontera es una **pareja de elementos físicos distintos** (recurso, plataforma o software) unidos por una o más conexiones de dos extremos. Todas las conexiones de la pareja van en el mismo ICD. Una ruta con un repetidor en medio son dos fronteras.

- Es **externa** si uno de los dos es externo. Si lo son los dos, no es frontera del sistema y no sale.
- Un flujo sin conexión cuyos dos nodos tienen recurso, sin compartir ninguno, es una frontera **sin definir**. Si un nodo está en varios recursos se nombran todos, porque el modelo no sabe cuál es.
- Los elementos retirados no cuentan.

| Estado | Cuándo |
|---|---|
| SIN DEFINIR | Hay flujo, pero ninguna conexión |
| SIN ICD | Hay conexión, pero nadie ha abierto el acuerdo |
| Borrador · En revisión | Acuerdo abierto; si ya hubo una versión, se indica: «Borrador (vigente v1)» |
| Aprobado v*N* | El contenido coincide con el aprobado |
| Aprobado v*N*, con cambios | El modelo ha cambiado desde entonces |
| SIN FRONTERA | Hay acuerdo, pero ya no hay conexión entre los dos |

## 3. Contenido y acuerdo

**Calculado, no se edita en el ICD:**
- los dos extremos, con su tipo y ámbito;
- las conexiones: naturaleza, medio, capacidad, horizonte, y las normas y protocolos que cumplen;
- los flujos: nodos origen y destino, todos sus atributos y por qué conexiones van;
- los requisitos trazados a esos extremos, conexiones y flujos.

**Guardado:**
- referencia (se propone «ICD P3-1 / P3-4» y se puede cambiar por la de la organización);
- responsable de cada lado;
- condiciones acordadas y dónde está el contrato detallado, como texto;
- aceptación del otro lado: quién y cuándo;
- estado, visto bueno, último editor y versiones aprobadas.

Un fichero por acuerdo en `arquitectura/vertice/icd/`, con la misma sincronización y avisos de conflicto que las vistas. Su id sale de los ids de los dos extremos ordenados, así que dos personas no pueden abrir dos ICD de la misma frontera.

**Al no haber número correlativo** no se repiten números entre equipos; quien los use los pone en la referencia.

## 4. Aprobación y cambios

Mismos papeles y reglas que en las vistas:
1. Un editor lo envía a revisión. Lo impiden los bloqueantes de sus flujos y conexiones.
2. Un revisor puede dar el visto bueno.
3. Un responsable lo aprueba, si no fue quien lo editó por último.

- Al aprobar se guarda una **versión** (v1, v2…) con el contenido, los datos del acuerdo, quién y cuándo. Las versiones no se modifican ni se borran.
- Si el modelo cambió entre lo que el responsable tenía en pantalla y el momento de aprobar, no se aprueba: se avisa y se enseña lo nuevo.
- Si cambia el modelo después, la ficha del ICD lista las diferencias: «IE-04 · Latencia: < 5 min → < 1 min», «Conexión nueva: CNX-5».
- Si los requisitos no se han podido leer, no se comparan ni se puede aprobar.
- Editar el acuerdo lo devuelve a Borrador. La versión anterior sigue vigente y visible hasta aprobar la siguiente.
- En una frontera externa sin aceptación anotada se puede aprobar, pero la ficha y el documento dicen «Pendiente de aceptación».

## 5. Pantalla «ICD»

Botón junto a «Asignación». Arriba la lista y, al elegir una fila, su ficha debajo:

```
Referencia          Entre                                    Tipo     Conex.  Flujos  Estado
ICD P3-1 / P3-4     Terminal SATCOM ↔ Buque del MCC          Externa  1       0       Aprobado v1, con cambios
ICD P3-1 / P3-2     Terminal SATCOM ↔ Nodo de red del LCC    Interna  1       3       Borrador
—                   App COP ↔ Suite de colaboración          Interna  0       1       SIN DEFINIR

ICD P3-1 / P3-4 · Aprobado v1, con cambios      [Editar acuerdo] [Enviar a revisión] [Markdown]
  Cambios desde v1:  CNX-3 · Capacidad: 4 Mbit/s → 8 Mbit/s
  Extremos · Conexiones · Flujos · Requisitos · Acuerdo · Versiones
```

- Primero las externas y luego por código.
- «Abrir ICD» crea el acuerdo de una frontera SIN ICD.
- La ficha de una conexión enlaza con su ICD.
- El revisor y el lector lo ven sin botones de edición.

## 6. Avisos

No bloquean:

| Aviso | Cuándo |
|---|---|
| Frontera sin definir | Un flujo entre recursos distintos sin conexión |
| Frontera sin ICD | Solo si es externa o lleva algún flujo de criticidad Alta o Crítica |
| ICD con cambios | El modelo ya no coincide con la versión aprobada |
| ICD sin frontera | El acuerdo se quedó sin conexión |

## 7. Salidas

- **Una ficha `.md`** desde la pantalla.
- **Paquete de diseño:** carpeta `icd/` con una ficha por cada ICD abierto que tenga alguna conexión en las vistas elegidas, enlazada desde `LEEME.md`.
- **PDF:** «Anexo D. Documentos de control de interfaz», con esos mismos ICD y su estado. En un documento sacado de una línea base no sale, porque los acuerdos no se congelan.

Se exporta el contenido actual. Si no coincide con el aprobado, el documento lo dice y lista los cambios.

## 8. Ejemplo

El proyecto de ejemplo trae el ICD externo con el buque aprobado y con un cambio posterior, un borrador entre el terminal SATCOM y el nodo del LCC, la radio HF sin ICD y las órdenes al MCC (IE-04) sin definir.
