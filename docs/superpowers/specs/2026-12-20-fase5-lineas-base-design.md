# Fase 5.3 · Líneas base de Arquitectura — diseño

Fase 5 = cuatro piezas: 1) importar Excel, 2) flujos L3/P3 (hechas), 3) **líneas base (este documento)**, 4) documento de arquitectura.

## Para qué

El equipo necesita congelar el estado aprobado de la arquitectura en un momento dado (hito, revisión con el cliente) y
saber después qué ha cambiado desde entonces, además de poder enseñar las vistas tal como estaban. Requisitos ya lo hace
con sus requisitos; aquí la unidad que se aprueba es la **vista**.

- Objetivos: propuesta → cierre sellado → comparación con el estado actual → ver la vista congelada → Excel.
- No objetivos: restaurar el modelo desde una línea base; comparar dos líneas base entre sí; el atributo `horizonte`
  (Actual/Objetivo) de flujos y conexiones, que es otra cosa.
- Anti-objetivo: que una línea base cerrada cambie, o que parezca íntegra cuando su fichero se ha tocado.

## Enfoques

Se eligió (con el usuario) copiar el patrón de Requisitos: un fichero JSON por línea base en la carpeta compartida, con
propuesta regenerable y cierre con hash. Alternativas descartadas: guardar las líneas base en la colección del motor
(no aporta: un fichero cerrado no cambia y no necesita sincronización fina) y guardar solo referencias a revisiones
(no hay historial de revisiones en el almacén, así que no se podría ver la vista tal como estaba).

## Qué se guarda

`<carpeta>/arquitectura/lineas-base/<id>.json`, `id` = nombre normalizado + `-AAAAMMDD` (como Requisitos).

```
{ formato: 'vertice-arq-linea-base', version: 1, id, nombre, descripcion, estado: 'propuesta' | 'cerrada',
  creada, actualizada, por, cerrada?, cerradaPor?, comentario?, hash?,
  vistas: [vista completa: id, codigoNaf, nombre, proposito, supuestos, estado, rev, elementos, posiciones],
  elementos: [elemento completo, con atributos], relaciones: [relación completa],
  trazas: { <idElemento>: [ref de requisito, …] },
  excluidas: [{ id, nombre, estado }] }   // solo al cerrar: vistas no aprobadas que quedaron fuera
```

- **Contenido de una foto** de un conjunto de vistas: esas vistas; sus elementos; los flujos de información que emite o
  recibe algún nodo incluido (no son cajas de la L3, pero la etiqueta «N flujos» y la comparación los necesitan); las
  relaciones vivas con los dos extremos en ese conjunto; las trazas a requisitos de esos elementos.
- **Propuesta:** foto de todas las vistas no retiradas. Se puede regenerar (sobrescribe) mientras está abierta.
- **Cerrar:** foto solo de las vistas **Aprobadas** en ese momento, `excluidas` con las demás no retiradas, y
  `hash` = SHA-256 del canon de `{vistas, elementos, relaciones, trazas}`. Si no hay ninguna aprobada, no se cierra.
  Una línea base cerrada no se puede regenerar ni volver a cerrar.
- Las trazas se leen del motor (las mismas que usa la Matriz). Si no se han podido leer, no se propone ni se cierra:
  una línea base sin trazas parecería decir que no había ninguna.

## Comparar con el estado actual

Se hace la misma foto sobre el modelo actual con las vistas de la línea base que sigan existiendo, y se compara por id:

- Vistas: eliminada (ya no existe o está retirada), cambio de estado, cambiada (nombre, propósito, supuestos o lista de
  elementos). Las posiciones de las cajas no cuentan como cambio.
- Elementos: añadidos, quitados, cambiados con la lista de campos (código, nombre, descripción, capa C3, estado y cada
  atributo por su nombre).
- Relaciones: añadidas y quitadas (una relación cuyo tipo o extremos cambian cuenta como quitada y añadida).
- Trazas: requisitos añadidos y quitados por elemento.
- Además, «vistas aprobadas que no están en la línea base» (nuevas desde entonces).

El resultado dice `iguales` cuando no hay ninguna diferencia.

## Pantalla «Líneas base»

Botón en la barra de vistas, junto a Matriz y Flujos (misma mecánica: sustituye al lienzo).

- Tabla: nombre, estado, nº de vistas, creada (quién, cuándo), cerrada (quién, cuándo), integridad (cerrada: «Íntegra»
  o «ALTERADA» si el hash no cuadra).
- «Nueva propuesta» (responsable o administrador): pide nombre y descripción.
- Por fila: «Regenerar» (propuesta; responsable o administrador), «Cerrar» (propuesta; solo responsable, pide
  comentario y confirma), «Comparar», «Excel». Al elegir una fila se ve debajo su detalle: vistas incluidas (cada una
  con «Ver»), excluidas, y la comparación con el estado actual.
- «Ver» dibuja la vista congelada en solo lectura con el mismo dibujo del lienzo, con una cabecera «Línea base X · vista
  Y (solo lectura)» y «Volver».
- Excel: hojas «Vistas», «Elementos», «Relaciones», «Trazas» y «Cambios».

## Restricciones

- Sin bibliotecas nuevas. Solo se toca `app/modulos/arquitectura/` y sus pruebas (y el README del módulo).
- Todo texto que se pinta va escapado.
- Las comprobaciones de rol se hacen al ejecutar cada acción (como el resto del módulo).
- Dos cierres a la vez: se relee el fichero justo antes de escribir; si ya está cerrada, error. El último en escribir
  una propuesta gana (es regenerable).

## Lo que queda al constructor

Nombres de funciones y la forma exacta de las tablas; la demo no trae líneas base (se crean en la prueba).
