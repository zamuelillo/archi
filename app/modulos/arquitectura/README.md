# Módulo Arquitectura

Módulo de Vértice que guarda el modelo de arquitectura NAFv4 + Taxonomía C3 de un proyecto (capacidades, nodos, actividades, servicios y recursos) y dibuja automáticamente sus vistas en SVG: C1, C3, L2/L3, L4, S1, P1/P2 y P3. Permite trazar los elementos a los requisitos del módulo Requisitos, valida el modelo, ofrece una matriz de trazabilidad y exporta a SVG, PNG y Markdown.

## Ficheros

| Fichero | Qué es |
| --- | --- |
| `modulo.json` | Manifiesto del módulo (contrato v3): roles, prefijo de trazas `arq`, ganchos y API pública |
| `index.html`, `css/` | La página y sus estilos |
| `js/app.js` | Página: lista de vistas, lienzo, panel, avisos, matriz, exportar y tutorial |
| `js/catalogo.js` | Tipos de elemento, relaciones admitidas, capas C3, vistas NAF y estados (solo datos) |
| `js/modelo.js` | Operaciones puras sobre el modelo: ids, relaciones permitidas, usos e impacto |
| `js/almacen.js` | Lectura y escritura del modelo en la carpeta compartida (`abrirColeccion` del motor) |
| `js/validacion.js` | Avisos de validación del modelo |
| `js/disposicion.js` | Disposición automática (árbol y capas) de cada vista |
| `js/dibujo.js` | Dibujo SVG de una vista |
| `js/lienzo.js` | Zoom, desplazamiento y selección en el lienzo |
| `js/panel.js`, `js/formularios.js` | Panel del elemento y formularios de alta y edición |
| `js/trazas.js` | Objetos trazables y requisitos por elemento |
| `js/matriz.js` | Matriz de trazabilidad capacidad - actividad - servicio - recurso |
| `js/exportar.js` | Exportación a SVG, PNG y Markdown |
| `js/demo.js` | Datos de demostración (C1 de la Fuerza Conjunta Desplegada, L4, S1, P1 y una traza a `req:EPS-L1-001`) |
| `js/motor.js` | Ganchos para el motor: información, demo, paquete y objetos trazables |
| `js/publico.js` | API pública de solo lectura: `resumen`, `leerModelo(io, P)` y `capacidades(io, P)` |

## Datos en la carpeta compartida

```
<proyecto>/arquitectura/vertice/
  elementos/<id>.json    CAP-0001, SRV-0001, NOD-0001…  (un fichero por elemento)
  relaciones/<id>.json   REL-0001…
  vistas/<id>.json       VIS-0001…  (elementos de la vista, propósito, supuestos, estado, posiciones)
  conflictos/            copias de escrituras simultáneas, para revisar
```

`posiciones` de una vista es `{ <id del elemento>: { x, y, ts } }` (esquina superior izquierda de la caja, en unidades del dibujo, y hora ISO del movimiento). Es disposición, no contenido revisable: mover cajas no cambia el estado ni el visto bueno de la vista, ni su último autor. Si dos personas mueven cajas a la vez, por caja gana el movimiento más reciente (`ts`). Una vista sin posiciones se dispone sola; el primer movimiento fija todas sus cajas donde se ven, y las cajas que se añadan después sin posición se colocan en un bloque debajo.

Las referencias de traza usan el id estable (`arq:CAP-0001`), nunca el código visible.

## Integrarlo en Modular

1. Copiar la carpeta `app/modulos/arquitectura/` en `app/modulos/` de Modular.
2. Regenerar el índice de módulos: `python3 herramientas/indice-modulos.py`.
3. Ejecutar las pruebas: `npm run pruebas` y `npm run e2e`.

## Pendiente conocido (ver `MOTOR-ORIGEN.md`)

El panel de trazas de Requisitos pide `con: ['planificacion', 'calificacion:requisito']`; para ver en la ficha del requisito las capacidades y servicios que lo cubren hay que añadir `'arquitectura'` a su `con`. Mientras tanto la traza se ve en los dos sentidos solo desde Arquitectura.

Las descargas (Excel, SVG, PNG y Markdown) usan `<a download>`. Al integrarse en Modular deben usar la ruta de guardado del escritorio (`saveFile` de V&V), porque en la aplicación de escritorio un `<a download>` puede no guardar nada. Solo hay que cambiar `descargar()` en `js/salidas.js`.

## Editor del lienzo (fase 2)

- Arrastrar una caja la mueve (con «Rejilla», a múltiplos de 8 px); Mayús+clic o Mayús+arrastre en el fondo seleccionan varias; las flechas mueven la selección 8 px (Alt: 1 px); una tanda de flechas seguidas se guarda junta y es un solo paso de deshacer. Con un diálogo abierto, el teclado no mueve cajas.
- Barra: «Recolocar vista», «Recolocar selección», «Alinear», «Distribuir», «Rejilla», «Deshacer» y «Rehacer» (Ctrl+Z, Ctrl+Y). Deshacer guarda 20 pasos de la vista abierta y no pisa una caja que otro usuario movió después.
- Las líneas son ortogonales y rodean las cajas (`js/rutas.js`); si no hay camino, se dibuja la ruta simple de 4 puntos.
- No se cambia el tamaño de las cajas ni se editan las rutas a mano.
- Las posiciones se guardan dentro de ±20000 y, si una caja sale de la vista, pierde su posición. Un equipo con el reloj adelantado no bloquea las cajas: cada movimiento lleva una hora posterior a la de la posición que reemplaza.

## Pendiente

- En `capas`, un nodo con solo un lazo propio va a la capa 0.
- Dividir `js/app.js` (lista de vistas, cabecera, avisos, matriz y exportación); la barra y el deshacer de la disposición ya están en `js/barra.js`.

## Límites asumidos

- Los permisos se comprueban en la interfaz con los roles leídos al abrir la página; no son una barrera de seguridad frente a quien tiene escritura en la carpeta compartida.
- Si un borrado de elemento choca con otro usuario a mitad, lo ya hecho (relaciones borradas, vistas actualizadas) se queda; el elemento no se borra y el conflicto sale en Avisos para reintentarlo.
