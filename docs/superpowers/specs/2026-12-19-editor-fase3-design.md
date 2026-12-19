# Arquitectura — Editor fase 3: modelado desde el lienzo — Diseño

Padre: `2026-12-19-modulo-arquitectura-design.md`, §7.3 «Fase 3 — Modelado desde el lienzo». Sigue a la fase 2 (`2026-12-19-editor-fase2-design.md`).

## 1. Intención

El equipo de arquitectos debe poder modelar dentro del diagrama, como en Enterprise Architect o Cameo: crear elementos y relaciones sobre el lienzo sin pasar por formularios sueltos. Las fases 1 y 2 ya dan vistas generadas, edición por formularios y edición de la disposición. La fase 3 cierra el editor.

## 2. Objetivos

1. **Paleta**: los tipos de elemento que admite la vista abierta (`VISTAS[codigoNaf].tipos`). Arrastrar uno al lienzo abre el formulario de elemento con el tipo ya elegido; al crear, el elemento entra en la vista y su caja queda donde se soltó (centrada en ese punto, ajustada a la rejilla si está activa). Pulsar un tipo de la paleta (sin arrastrar; también con teclado) hace lo mismo y coloca la caja en el centro de lo que se ve.
2. **Dibujar una relación**: con una sola caja seleccionada aparece un punto de conexión en su borde derecho. Se arrastra hasta otra caja:
   - Se ofrecen solo las relaciones **válidas entre esos dos tipos** (`relacionPermitida`) **y que esta vista dibuja** (`VISTAS[codigoNaf].relaciones`), en el sentido dibujado y también en el contrario (p. ej. en L4, de una capacidad a una actividad se ofrece «actividad contribuye a capacidad»). Se excluyen las que ya existen igual.
   - Una sola opción: se crea directamente. Varias: un diálogo pequeño para elegir. Ninguna: aviso «No hay ninguna relación válida en esta vista entre X e Y» (o «Ya existe…»).
   - Soltar en el fondo, en la misma caja o pulsar Esc cancela sin crear nada.
3. **Deshacer las altas**: crear un elemento o una relación (desde el lienzo, la paleta, el botón «Añadir elemento nuevo» o el panel) es un paso de la misma pila de deshacer del lienzo (Ctrl+Z / Ctrl+Y, 20 pasos). Deshacer borra lo creado; rehacer lo repone con el mismo id.
4. **Borrar del modelo avisa en detalle**: el aviso nombra las vistas en que está el elemento y cuántas relaciones de cada tipo se borrarán con él.
5. **Arreglos previos** (pendientes del README): en la disposición por capas, un elemento que solo se relaciona consigo mismo va a la fila de los aislados; y `js/app.js` se parte (la matriz y la exportación salen a su propio fichero) antes de añadir código de la fase 3.

## 3. Ya hecho en fases anteriores (no se rehace)

- Añadir a la vista un elemento existente (buscador «Añadir existente…»).
- Quitar un elemento de la vista sin borrarlo del modelo (panel, «Quitar de la vista»).
- Crear relaciones desde el panel (formulario).

## 4. No objetivos

- Cambiar el tamaño de las cajas o dibujar a mano la ruta de una línea.
- Editar el nombre en la propia caja (se sigue editando en el panel).
- Mover o reconectar el extremo de una relación ya creada (se borra y se dibuja otra).
- Paleta de relaciones aparte: el tipo sale de los dos extremos.

## 5. Anti-objetivos (fracaso aunque funcione)

- Que deshacer un alta borre trabajo de un compañero: si otro ya enlazó el elemento, lo metió en otra vista o lo cambió, deshacer avisa y no toca nada.
- Que soltar un elemento nuevo en una vista sin posiciones guardadas mueva las demás cajas.
- Que quien no puede editar vea la paleta o el punto de conexión, o pueda crear algo soltando.
- Que una relación quede creada con un tipo que la vista no dibuja (no se vería y parecería que no pasó nada).

## 6. Reglas

- **Aprobación**: añadir un elemento a la vista cambia su contenido, así que una vista aprobada se reabre (como ya hace hoy el botón «Añadir elemento nuevo»). Una relación nueva no cambia el documento de la vista; como hoy con el formulario del panel, no reabre la vista. *(Corrección a lo dicho en la propuesta: allí se dijo que toda alta reabría la vista.)*
- **Roles**: paleta, punto de conexión, soltar y deshacer solo para quien edita (`tec`, `resp`, `admin`), comprobado también al ejecutar la acción.
- **Deshacer un alta de elemento** solo si el elemento sigue igual (mismo `rev`), no tiene relaciones y solo está en la vista donde se creó. **Deshacer una relación** solo si sigue igual. **Rehacer** solo si el id sigue libre y, para una relación, existen sus dos extremos; un elemento vuelve a su vista y a su posición.
- La posición del elemento soltado se guarda con el alta (un solo paso de deshacer). En una vista sin posiciones guardadas se fijan antes todas las cajas donde se ven (igual que el primer arrastre de la fase 2).
- Mientras se dibuja una relación, el lienzo no se redibuja por cambios ajenos (igual que durante un arrastre).

## 7. Enfoques considerados

- **Paleta en la barra de la vista + arrastrar y soltar HTML** (elegido): reutiliza la cabecera y el formulario existentes; arrastrar y soltar nativo entre botón y lienzo; alternativa de teclado gratis.
- Paleta flotante dentro del lienzo: más parecida a EA, pero el lienzo se reemplaza al redibujar y habría que recrearla cada vez.
- Crear la caja con un nombre provisional y editarla en el sitio: más rápido de usar, pero deja elementos «Nuevo elemento» en el modelo compartido si se abandona; se descarta.
- Para las relaciones, una herramienta «modo relación» en la barra en vez del punto de conexión: un clic más y un estado de modo que olvidar; el punto en la caja seleccionada es lo habitual.

## 8. Lo que queda al constructor

Aspecto exacto del punto de conexión y de la línea provisional, textos de ayuda (`title`) y el paso del tutorial, siempre en español y dentro del estilo actual.
