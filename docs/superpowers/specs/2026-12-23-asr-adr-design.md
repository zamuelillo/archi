# ASR y ADR: diseño

**Estado:** aprobado

## Por qué

- Un **ASR** es un requisito que condiciona la arquitectura. Hoy nadie sabe cuáles son ni quién lo ha confirmado.
- Un **ADR** guarda por qué la arquitectura es como es: qué se decidió, qué se descartó y qué consecuencias tiene.
- Es la tercera fase del proceso ASR → ADR → SAD → ICD → Budgets.

## Qué se consigue

- La lista de ASR, propuestos por Arquitectura y confirmados por Requisitos, ligados a una revisión del requisito.
- Un registro de decisiones que no se reescribe: se sustituye y se conserva.
- Saber qué decisiones hay que repasar cuando cambia un requisito, y qué elementos cuando cambia una decisión.

## Qué queda fuera

- Bloquear aprobaciones por falta de ASR o ADR: perfiles de rigor.
- Enlazar ASR y ADR con presupuestos: fase de Budgets.
- Guardarlos en las líneas base: el ADR aceptado ya es inmutable y guarda su historial.
- Dibujar los ADR en las vistas o exportarlos a ArchiMate.
- Escribir la marca ASR en Requisitos: ese módulo es copia de Modular y no se toca.

## Enfoques

| | Qué es | Por qué sí o no |
|---|---|---|
| **A. Documento propio (elegido)** | Se guarda aparte, con estados e historial, como los ICD | Inmutable al aceptarse; no ensucia las vistas |
| B. Elemento del modelo | Una caja más, como un nodo | Se dibuja, pero se puede editar y borrar |

## 1. ASR

**Guardado:** requisito, *driver*, por qué condiciona la arquitectura, estado, revisión sobre la que se decidió e historial (quién, cuándo, qué). El texto, el título y los números se leen siempre de Requisitos.

**Drivers:** Rendimiento · Fiabilidad · Seguridad · Cumplimiento · SWaP · Integración · Coste.

| Estado | Cómo se llega | Quién |
|---|---|---|
| Propuesto | Se propone un requisito con su *driver*, o se corrige un ASR ya decidido | Quien puede editar Arquitectura |
| Confirmado | Se confirma la propuesta | Revisor o Responsable **de Requisitos**, distinto de quien propuso |
| No es ASR | Se descarta, con motivo | Los mismos. Un candidato sin proponer también lo puede descartar quien edita Arquitectura |
| Retirado | Quien edita Arquitectura retira su propuesta | Vuelve a la lista de candidatos |

- **Por revisar** (se calcula): el requisito ha cambiado de revisión desde que se confirmó, o ya no existe o está rechazado. Se vuelve a confirmar con la revisión nueva o se descarta.
- **Candidatos** (se calculan): requisitos vivos, sin decidir, que ya trazan con un elemento de Arquitectura o son de tipo PRE, INT, SEG, NOR, RES o EYM. Un «No es ASR» cuyo requisito cambia **vuelve a ser candidato**: esa es la revisión de pertinencia. Cualquier otro requisito se puede proponer con el buscador.
- Para confirmar hay que poder abrir Arquitectura, al menos en solo lectura.

## 2. ADR

**Guardado:** código `ADR-0001`, título, contexto, alternativas descartadas, decisión, consecuencias, riesgos, ASR que resuelve, elementos que gobierna, ADR al que sustituye, estado e historial.

| Estado | Cómo se llega | Quién |
|---|---|---|
| Propuesto | Se crea o se edita | Quien puede editar Arquitectura |
| En revisión | Con título, contexto, alternativas, decisión y consecuencias rellenos | El mismo rol. Editarlo lo devuelve a Propuesto |
| Aceptado | Todos sus ASR están confirmados y al día | Responsable de Arquitectura, distinto de quien lo editó por último |
| Rechazado | Con motivo | Responsable de Arquitectura |
| Sustituido | Se calcula: otro ADR aceptado lo sustituye | — |

- El Revisor de Arquitectura puede dejar su visto bueno, igual que en los ICD.
- **Aceptado y Rechazado no se editan ni se borran.** «Sustituir» crea un ADR nuevo con una copia del texto. El antiguo sigue vigente hasta que se acepta el nuevo. Un ADR solo puede tener un sustituto aceptado.
- Puede no tener ASR (una decisión propia del equipo) y no gobernar ningún elemento.
- Si el texto cambia mientras el Responsable lo lee, la aceptación se detiene, como en los ICD.

## 3. Propagación

- **Cambia un ASR** → «Por revisar» los ADR aceptados que lo resuelven, y ninguno más. También si el ASR se descarta. Cuando el ASR vuelve a estar confirmado, el Responsable marca «Sigue valiendo», con motivo, o se sustituye el ADR.
- **Se sustituye un ADR** → «Por revisar» los elementos que gobernaban el antiguo y el nuevo. Quien edita Arquitectura los marca como revisados uno a uno; queda en el historial del ADR nuevo.
- Aceptar un primer ADR, sin sustituir a otro, no marca nada.
- Si no se han podido leer los Requisitos, no se marca nada por revisar ni se puede confirmar un ASR o aceptar un ADR que los tenga.

## 4. Avisos

Ninguno bloquea:

- ASR confirmado sin ADR aceptado.
- ASR, ADR o elemento «Por revisar».
- «Sin asignación lógica» **deja de salir** en un recurso que gobierna un ADR aceptado: el elemento físico queda justificado por la decisión.

## 5. Pantalla «Decisiones»

- **Pestaña ASR:** candidatos, y ASR con *driver*, estado y ADR que lo resuelven. La ficha enseña el requisito con enlace a Requisitos y los botones que permite tu rol.
- **Pestaña ADR:** código, título, estado, ASR y elementos. La ficha enseña el texto, el historial, la cadena de sustituciones y los elementos por revisar.
- **Ficha de cada elemento:** los ADR vigentes que lo gobiernan y, si toca, «Marcar como revisado».
- **ICD y contratos:** enseñan los ADR que gobiernan sus componentes, interfaces y conexiones. Es informativo: no cuenta como cambio del ICD.

## 6. Salidas y ejemplo

- **Markdown** de un ADR, desde su ficha.
- **Paquete:** carpeta `adr/` con los ADR que gobiernan algo de las vistas elegidas y los que no gobiernan nada; enlazados en `LEEME.md` junto con la tabla de ASR. Los rechazados no salen; los sustituidos sí.
- **PDF:** Anexo E «ASR y decisiones», con las mismas reglas. En una línea base no sale.
- **Ejemplo:** un ASR confirmado, uno propuesto y uno por revisar; un ADR aceptado, uno en revisión y uno sustituido, con un elemento por revisar.

## 7. Datos

- Una colección nueva, `arquitectura/vertice/decisiones/`, un fichero por ASR (`ASR.<requisito>`) o ADR (`ADR-0001`). No puede haber dos ASR del mismo requisito.
- Un proyecto sin esa carpeta se abre igual.
- El identificador de un elemento borrado que gobierna un ADR no se reutiliza: el nuevo heredaría la decisión.
- Los conflictos entre dos usuarios se resuelven como en los ICD. «Aplicar mi versión» nunca cambia el texto de un ADR ya aceptado o rechazado.
- Los permisos se comprueban en la aplicación. Quien escriba a mano en la carpeta compartida puede saltárselos, igual que hoy.
