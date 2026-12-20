# Arquitectura — Fase 5.1: importar desde Excel — Diseño (corto)

Fase 5 = cuatro piezas en este orden: 1) importar desde Excel, 2) flujos de información en L3/P3, 3) líneas base, 4) documento de arquitectura. Este diseño es solo la 1. Roadmap queda fuera.

## Intención

Que un equipo con trabajo previo en hojas de cálculo cargue de golpe sus capacidades, servicios, recursos y relaciones en vez de reteclearlos. Es una carga inicial: el lienzo sigue siendo el sitio donde se edita.

## Decisiones (aprobadas)

- **Solo añadir.** Un código que ya existe en el modelo se marca «ya existe» y no se toca. Nunca se modifica ni se borra nada del modelo.
- **Botón «Importar Excel…»** en la lista de vistas, solo para quien puede editar (técnico, responsable, administrador).
- **Plantilla descargable** con dos hojas: «Elementos» (tipo, código, nombre, descripción, capa C3, código del padre) y «Relaciones» (tipo, código de origen, código de destino), más una hoja «Valores» con los tipos, relaciones y capas válidos. El padre crea la relación «descompone» padre → hijo sin escribirla.
- **Vista previa antes de importar:** cuántos nuevos, cuántos ya existen y qué filas tienen error y por qué. Las filas con error no se importan; el resto sí.
- **Todo entra como «Propuesto».** Opcionalmente, en una vista elegida: se añaden a ella los elementos importados cuyo tipo admite, y se colocan solos.
- **Un paso de deshacer** deshace toda la importación (si nadie ha tocado después lo importado).

## Reglas (calls mías, corregibles)

- Columnas por su título, sin importar mayúsculas, tildes ni orden. Hojas por nombre («Elementos», «Relaciones»); un libro con una sola hoja se lee como «Elementos».
- Tipo: la clave (`capacidad`), el nombre («Capacidad») o el nombre NAF («Capability»). Relación: la clave (`depende`) o su nombre («depende de»). Capa C3: una de las ocho, sin importar mayúsculas; vacía vale.
- Errores de una fila de elemento: falta tipo, código o nombre; tipo desconocido; capa desconocida; código repetido dentro de la hoja; padre que no existe (ni en el modelo ni en la hoja) o con el que «descompone» no está permitido.
- Una relación (de la hoja o la del padre) es error si un extremo no existe o tiene error, si la relación no está permitida entre esos tipos, o si se repite en la hoja. Si ya existe en el modelo, «ya existe».
- Los códigos se comparan sin espacios a los lados y sin distinguir mayúsculas.
- Si la importación falla a mitad (carpeta caída), lo creado se queda, el paso de deshacer cubre lo creado y el aviso dice cuántos faltaron.

## Enfoques considerados

- **Lógica pura + diálogo** (elegido): `js/importar.js` sin DOM (leer el libro, analizar, ejecutar) probado con `node --test`; la página solo pinta la vista previa.
- Reutilizar el importador CSV de Requisitos: está atado a su modelo de requisitos y a CSV; no encaja.
