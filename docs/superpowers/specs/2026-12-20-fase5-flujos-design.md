# Fase 5.2 · Flujos de información L3 / P3 — diseño

Fase 5 = cuatro piezas: 1) importar Excel (hecha), 2) **flujos de información L3/P3 (este documento)**, 3) líneas base, 4) documento de arquitectura.

## Para qué

El equipo de arquitectura tiene que documentar los intercambios de información entre nodos lógicos (L3) y demostrar que
cada uno tiene detrás una ruta física (P3). Hoy la L3 solo dice «el nodo A intercambia con el nodo B» (texto libre en la
flecha) y la P3 solo une recursos con «se conecta con», sin identidad ni atributos. No hay forma de saber qué flujo va por
qué enlace, qué enlaces sobran ni qué se cae si falla uno.

## Qué tiene que sacar un arquitecto (palabras del usuario, ordenadas)

1. **Catálogo L3**: ID, nodo origen, nodo destino, sentido, información intercambiada, necesidad/needline, atributos de
   interoperabilidad (criticidad, periodicidad, latencia/volumen, clasificación) y escenario de misión.
2. **Cobertura L3 → P3**: cada flujo con sus enlaces P3 asignados, o «SIN ASIGNAR». Señalar rutas redundantes (1→N).
3. **Impacto P3 → L3**: enlaces o recursos físicos sin ningún flujo que los justifique («HUÉRFANO») y dependencias
   críticas si cae cada enlace.
4. **Control de calidad (bloqueantes)**: nodos aislados, flujos duplicados o contradictorios, flujos sin dueño en algún
   extremo e inconsistencias de horizonte (objetivo frente a actual).

## Objetivos, no objetivos y anti-objetivos

- Objetivos: los cuatro productos de arriba, en pantalla y en Excel; flujos y enlaces con código propio, editables,
  trazables a requisitos y con deshacer; bloqueantes que impiden aprobar las vistas L3/P3 afectadas.
- No objetivos: líneas base congeladas (pieza 3); validar que el enlace que transporta un flujo une precisamente los
  recursos que despliegan sus nodos (no existe hoy la relación nodo–recurso); simulación de capacidad o ancho de banda;
  importar flujos desde Excel (se puede añadir después a la importación de 5.1); vistas de secuencia.
- Anti-objetivos: que la L3 se vuelva ilegible con cajas de flujos; que una migración automática reescriba datos
  compartidos sin que nadie lo pida; que dos arquitectos editando flujos distintos entre los mismos nodos choquen.

## Enfoques considerados

- A. Flujo como elemento propio; los enlaces P3 siguen siendo relaciones «se conecta con». Menos cambio en P3.
- B. Flujos como lista dentro de la flecha «intercambia con». Lo más rápido, sin identidad, choques al editar.
- **C (elegida por el usuario).** Flujo como elemento propio **y** enlace físico como elemento propio («Conexión
  física»). Más fiel a NAF: los enlaces tienen código y atributos (medio, capacidad, horizonte) y la asignación
  flujo → enlace es una relación entre elementos como todas las demás. Coste: rehacer la P3 y convertir lo ya dibujado.

## Modelo

Tipos (ya están en el catálogo; cambia su uso):

| Tipo | Código | Campos propios (en `atributos`) |
| --- | --- | --- |
| `informacion` «Flujo de información» (Information Exchange) | IE-… (prefijo INF en el id) | `contenido` (información intercambiada), `sentido` (`unidireccional` · `bidireccional`), `criticidad` (`Baja` · `Media` · `Alta` · `Crítica`), `periodicidad` (texto: «continua», «cada 5 min», «a demanda»…), `latencia` (texto), `volumen` (texto), `clasificacion` (`SIN CLASIFICAR` · `DIFUSIÓN LIMITADA` · `CONFIDENCIAL` · `RESERVADO` · `SECRETO`, y equivalentes OTAN entre paréntesis), `escenario` (texto con sugerencias de los ya usados), `horizonte` |
| `conexion` «Conexión física» (Physical Connection) | CNX-… | `medio` (texto: «SATCOM», «fibra», «HF»…), `capacidad` (texto), `horizonte` |

`horizonte` vale `Actual`, `Objetivo` o `Actual y objetivo` (por defecto `Actual y objetivo`).

Los elementos ganan un campo `atributos` (objeto). Los demás tipos no lo usan. Guardar, conflictos y deshacer lo tratan
como un campo más del documento.

Relaciones nuevas o cambiadas:

| Relación | De → a | Para qué |
| --- | --- | --- |
| `emite` «emite» | nodo → informacion | origen del flujo (exactamente uno) |
| `recibe` «recibe» | informacion → nodo | destino del flujo (exactamente uno) |
| `transporta` «transporta» | conexion → informacion | asignación L3 → P3 (0..N por flujo; N = rutas redundantes) |
| `conecta` «se conecta con» | recurso / plataforma → conexion, o conexion → recurso / plataforma | extremos del enlace (exactamente dos por conexión; al convertir, A → CNX → B, para que la disposición ponga la conexión entre sus extremos) |
| `intercambia` «intercambia con» | nodo → nodo | la needline; sin cambios |

La **needline** de un flujo es la relación `intercambia` entre su emisor y su receptor (en cualquier sentido). Al crear
un flujo, si no existe, se crea en el mismo paso de deshacer.

`conecta` deja de admitir recurso → recurso. Las relaciones directas que ya existan se siguen leyendo y dibujando, salen
en Avisos como «enlace directo sin convertir» y un botón **«Convertir enlaces directos»** (editores, en la cabecera de
una P3) crea por cada una una Conexión física `CNX-n` con sus dos `conecta` y borra la directa, todo en un paso de
deshacer. Nada se convierte solo.

`informacion` y `conexion` pasan a ser trazables a requisitos (categorías `flujo` y `recurso`; si el módulo Requisitos no acepta una categoría nueva, `flujo` se cambia por `nodo` y se anota en `MOTOR-ORIGEN.md`).

## Vistas y dibujo

- **L3**: sigue mostrando solo nodos. Cada flecha «intercambia con» lleva una etiqueta con el número de flujos («3
  flujos»; nada si son 0). Los flujos no se dibujan como cajas.
- **P3**: recursos, plataformas y conexiones. La conexión se dibuja como caja pequeña entre sus dos extremos, unida a ellos
  con «se conecta con». Paleta y altas de P3 incluyen la Conexión física.
- **Ficha de un nodo**: lista de flujos que emite y recibe. **Ficha de un flujo**: sus atributos, needline, enlaces que lo
  transportan. **Ficha de una conexión**: extremos, atributos y flujos que transporta.

## Pantalla «Flujos»

Botón «Flujos» en la lista de vistas, junto a «Matriz». Sustituye al lienzo, como la Matriz. Cuatro pestañas y un botón
«Exportar a Excel» que baja un libro con las cuatro hojas (`flujos-<proyecto>.xlsx`).

1. **Catálogo L3** — una fila por flujo: ID, origen, destino, sentido, información, needline (código o «—»), criticidad,
   periodicidad, latencia, volumen, clasificación, escenario, horizonte. Filtro por escenario y por texto. Editores:
   «Nuevo flujo», y editar o borrar en cada fila (formulario con todos los campos; origen y destino se eligen entre los
   nodos).
2. **Cobertura L3 → P3** — una fila por flujo: ID, origen → destino, criticidad, enlaces asignados (códigos) y estado:
   «SIN ASIGNAR» (ámbar), «1 ruta» o «N rutas (redundante)». Editores: botón «Asignar» que abre una lista de casillas
   con las conexiones; el cambio es un paso de deshacer.
3. **Impacto P3 → L3** — una fila por conexión: ID, extremos, medio, flujos transportados, «HUÉRFANO» si no transporta
   ninguno, y **«Si cae»**: los flujos para los que es la única ruta, con su criticidad (los Críticos y Altos en rojo).
   Debajo, los recursos y plataformas de alguna P3 que no son extremo de ninguna conexión con flujos: «HUÉRFANO».
4. **Calidad** — la lista de bloqueantes (abajo) con el elemento, el motivo y un enlace para ir a él.

## Bloqueantes

| Regla | Cuándo |
| --- | --- |
| Nodo aislado | Un nodo de una L3 sin ninguna needline ni flujo |
| Flujo sin dueño | Un flujo sin emisor o sin receptor, o con más de uno |
| Flujo duplicado | Dos flujos con el mismo emisor, receptor, información (sin tildes ni mayúsculas) y escenario; si alguno es bidireccional, también con emisor y receptor cruzados |
| Flujo contradictorio | Dos flujos que serían duplicados salvo por la clasificación o la criticidad |
| Horizonte incoherente | Un flujo `Actual` o `Actual y objetivo` que tiene conexiones asignadas y todas son solo `Objetivo` (hoy no tendría ruta). Lo contrario —un flujo solo `Objetivo` por una conexión `Actual`— es correcto |
| Conexión mal formada | Una conexión sin exactamente dos extremos |

Salen en Avisos (como errores) y en la pestaña Calidad. Una vista L3 o P3 **no se puede enviar a revisión ni aprobar**
mientras alguno de sus elementos tenga un bloqueante; el botón lo dice al intentarlo y lista los motivos.

«SIN ASIGNAR» y «HUÉRFANO» son avisos, no bloqueantes: en el diseño de una arquitectura objetivo es normal tenerlos
durante un tiempo.

## Demostración

La demo gana una L3 con cuatro nodos y seis flujos (uno sin asignar, uno duplicado para enseñar Calidad) y una P3 con
tres recursos, una plataforma y tres conexiones (una huérfana, dos rutas redundantes para un flujo crítico).

## Decisiones del usuario

- Enfoque C.
- Los cuatro productos y sus columnas, tal como los pidió.

## Decisiones mías (a revisar)

- «Sin dueño» = sin emisor o sin receptor (o más de uno). No hay relación nodo–recurso, así que no se comprueba quién
  despliega cada nodo.
- «Baseline target vs current» = el atributo `horizonte` en flujos y conexiones; la pieza 3 (líneas base) es otra cosa.
- Escenario de misión como texto con sugerencias, no como elemento.
- Los enlaces directos antiguos se convierten solo cuando un editor lo pide.
- Valores de criticidad y clasificación fijos (listas de arriba); periodicidad, latencia y volumen como texto libre.

## Lo que queda al constructor

Nombres de funciones y ficheros (previsiblemente `js/flujos.js` sin DOM para el cálculo de las cuatro tablas y los
bloqueantes, y su pintado junto a `salidas.js`), el formulario de atributos por tipo, la etiqueta en la flecha, la
colocación de la caja de conexión en P3 y los textos del tutorial y el README.
