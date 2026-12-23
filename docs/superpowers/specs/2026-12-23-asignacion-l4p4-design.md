# Arquitectura · Asignación lógico → físico, vista L4-P4 y marca «externo» — diseño

Fecha: 2026-12-23 · Estado: pendiente de aprobación

## Intención

- Saber **quién hace cada actividad** y **en qué recurso está cada nodo**, y ver lo que falta.
- Dejar listo lo que necesita el ICD: una frontera es un flujo entre dos recursos distintos, o entre el sistema y algo externo. Sin nodo → recurso ni marca «externo» no se puede deducir.
- Es la primera fase del proceso ASR → ADR → SAD → ICD → Budgets.

## Decisiones del usuario

- Enfoque **C**: la función de recurso es opcional; el «realiza» directo sigue valiendo y se avisa de él.

## Enfoques considerados

- **A, estricto:** todo recurso llega a la actividad por una función. Es fiel a la guía, pero obliga a rehacer los modelos actuales.
- **B, mínimo:** sin funciones. No se puede llamar L4-P4: la guía exige contenerlas.
- **C, función opcional** (elegido): vista conforme cuando se rellena, sin romper lo que hay. El perfil de rigor, en su fase, decidirá si el aviso bloquea.

## No objetivos

- La ficha y el documento ICD (fase siguiente), los flujos entre funciones (P4), las funciones de servicio (S4) y los perfiles de rigor.
- Una vista para dibujar nodo → recurso: L4-P4 no lo contempla. Se ve en la matriz, en las fichas y en el Excel.
- Un anexo de asignación en el PDF: irá con el del ICD.

## Lo que no puede pasar

- Que quitar una asignación en una celda cambie otras celdas sin decirlo.
- Que un modelo o un ArchiMate anterior deje de abrirse o de importarse.
- Que un proyecto que aún no tiene recursos se llene de avisos de «sin recurso».
- Que los avisos nuevos impidan enviar a revisión o aprobar.

## 1. Modelo

Fuente: «NAFv4.1 ArchiMate Implementation», §33.3 (P1), §36.3 (P4) y §37 (L4-P4).

```
Recurso ──ejecuta──▶ Función de recurso ──realiza──▶ Actividad
Recurso ──realiza──▶ Actividad                (directa, ya existe)
Nodo ──se asigna a──▶ Recurso
```

| Novedad | Detalle | En ArchiMate |
|---|---|---|
| Tipo **Función de recurso** (`funcion`, `FUN-`) | Fila P; se traza a requisitos en la categoría `recurso`, que ya existe | `# Technology Process`, `# Application Process` o `# Business Process` |
| Atributo **Capa de la función** | Tecnología (por defecto), Aplicación o Negocio | Decide el tipo anterior |
| **ejecuta** | recurso, software, plataforma o rol → función | Assignment si las capas casan; si no, Association |
| **realiza** (ampliada) | también función → actividad | Serving: la guía dice «served by» |
| **se asigna a** (`asigna`) | nodo → recurso, software, plataforma o rol | Association (§33.3 la admite) |
| Atributo **Ámbito** en nodo, recurso, software, plataforma y rol | Propio (por defecto) o Externo | Propiedad |

- La cadena de trazabilidad pasa por «ejecuta», así que Matriz y fichas ven la actividad a través de la función.
- **Externo** se dibuja con el borde discontinuo y sale en la leyenda; en PlantUML, la etiqueta acaba en «(externo)».
- Los atributos nuevos salen solos en el formulario, la ficha, el Excel de importación y el ArchiMate.
- No hay conversión de datos: lo que no tiene el atributo se lee como Propio o Tecnología.

**Vista L4-P4**, «Correspondencia de Actividades y Funciones» (*Activity to Function Mapping*): actividades, funciones, recursos, software, plataformas y roles, con «ejecuta», «realiza» y «descompone». Se lista detrás de la L4.

## 2. Pantalla «Asignación»

Botón junto a «Flujos», con tres pestañas y «Exportar a Excel» (`asignacion-<proyecto>.xlsx`, una hoja por pestaña).

```
[Actividad × Recurso] [Nodo × Recurso] [Huecos (3)]

                 P1-1 Pasarela   P1-2 App COP   P1-3 Suite
L4-1 Planificar      ● FUN-1           ○             —
L4-2 Conducir         —                ◇ S1-2        —
L4-3 Evaluar          —                —             —     SIN RECURSO
   ● con función   ○ directa   ◇ a través de un servicio
```

- **◇ es una adición al boceto:** hoy un recurso implementa un servicio y el servicio soporta la actividad. Esa actividad sí tiene recurso; darla por hueco sería falso. No se edita desde la celda.
- Los retirados no salen.
- Filas y columnas, por código.

**Pulsar una celda Actividad × Recurso** (quien puede editar) abre un diálogo:
- casillas con las funciones que ya ejecuta ese recurso o que ya realizan esa actividad, cada una con lo demás que realiza y quién más la ejecuta;
- «Nueva función», con su nombre; la capa se propone según el recurso (software → Aplicación, rol → Negocio, el resto → Tecnología);
- «Directa, sin función».

**Al desmarcar una función:**
1. Si solo realiza esta actividad, se quita «ejecuta» de este recurso.
2. Si realiza varias pero solo la ejecuta este recurso, se quita su «realiza» de esta actividad.
3. Si es compartida por los dos lados, no se quita: el diálogo dice que cambiaría otras celdas y que se haga desde su ficha.

La función nunca se borra: si queda suelta, sale en Huecos.

**Pulsar una celda Nodo × Recurso** asigna o quita sin diálogo. Un nodo puede tener varios recursos.

Cada acción es un paso de deshacer (Ctrl+Z, como en Flujos).

## 3. Huecos

Son avisos, no bloquean, y salen también en «Avisos» y en el PDF.

| Aviso | Cuándo |
|---|---|
| Actividad sin recurso | Ningún recurso la realiza: ni directo, ni por función, ni por servicio |
| Nodo sin recurso | Un nodo propio sin «se asigna a» |
| Recurso sin asignación lógica | Un recurso propio que no implementa, realiza ni ejecuta nada, no aloja ningún nodo y no es extremo de una conexión con flujos |
| Función incompleta | Sin recurso que la ejecute o sin actividad que realice |
| Realización directa | El recurso realiza la actividad sin función |
| Flujo que no llega | Tiene conexiones y sus dos nodos tienen recurso, pero esas conexiones no unen uno con otro |

- «Recurso sin asignación lógica» **amplía** el aviso actual «no implementa ningún servicio ni realiza ninguna actividad»; no se duplica.
- **Descomposición:** un elemento con hijos no se comprueba, porque cuentan sus hijos; un hijo vale si vale alguno de sus padres.
- **Sin ningún recurso en el modelo**, no se avisa de actividades ni de nodos.
- **Flujo que no llega:** se admiten saltos (A → CNX → repetidor → CNX → B), y un componente cuenta como su conjunto (el terminal del buque es el buque).
- **Cobertura de Flujos:** un flujo sin conexiones cuyos dos nodos comparten recurso dice **«INTERNO»** en vez de «SIN ASIGNAR».

## 4. Intercambio

- **ArchiMate, ida y vuelta** sin pérdida. De otras herramientas, Application Process y Technology Process entran como función, con su capa; Business Process sigue entrando como actividad.
- **Excel de importación:** tipo y relaciones nuevas valen sin cambiar la plantilla más que en su hoja «Valores».
- **Líneas base:** sin cambios de formato. Las cerradas conservan su contenido y su hash; un PDF que se genere de nuevo de una de ellas usará las reglas de aviso actuales.

## Riesgo conocido

El APK y el dmg ya entregados no conocen el tipo «función» ni la L4-P4. En una carpeta compartida, conviene que todos actualicen antes de usarlos.

## Pruebas

- Unitarias: matrices, cada hueco con su caso contrario, las tres reglas al desmarcar, INTERNO, ArchiMate de ida y vuelta y PlantUML real con los tipos nuevos.
- En navegador: asignar, deshacer y rehacer en las dos matrices, solo lectura, Excel, y dibujo de L4-P4 y de un externo.
