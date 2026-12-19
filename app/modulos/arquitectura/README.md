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
  vistas/<id>.json       VIS-0001…  (elementos de la vista, propósito, supuestos, estado)
  conflictos/            copias de escrituras simultáneas, para revisar
```

Las referencias de traza usan el id estable (`arq:CAP-0001`), nunca el código visible.

## Integrarlo en Modular

1. Copiar la carpeta `app/modulos/arquitectura/` en `app/modulos/` de Modular.
2. Regenerar el índice de módulos: `python3 herramientas/indice-modulos.py`.
3. Ejecutar las pruebas: `npm run pruebas` y `npm run e2e`.

## Pendiente conocido (ver `MOTOR-ORIGEN.md`)

El panel de trazas de Requisitos pide `con: ['planificacion', 'calificacion:requisito']`; para ver en la ficha del requisito las capacidades y servicios que lo cubren hay que añadir `'arquitectura'` a su `con`. Mientras tanto la traza se ve en los dos sentidos solo desde Arquitectura.

Las descargas (Excel, SVG, PNG y Markdown) usan `<a download>`. Al integrarse en Modular deben usar la ruta de guardado del escritorio (`saveFile` de V&V), porque en la aplicación de escritorio un `<a download>` puede no guardar nada. Solo hay que cambiar `descargar()` en `js/app.js`.

## Pendiente para la fase 2 del editor

- Rutas de aristas: una relación de un elemento consigo mismo atraviesa su caja; las que saltan varias capas cruzan cajas intermedias; en `capas`, un nodo con solo un lazo propio va a la capa 0.
- Al aplicar mi versión de una vista, mis posiciones prevalecen sobre las de la versión actual (`fusionarVista`): importará cuando las cajas se muevan a mano.
- Dividir `js/app.js` (lista de vistas, cabecera, avisos, matriz y exportación) cuando crezca con el editor.

## Límites asumidos

- Los permisos se comprueban en la interfaz con los roles leídos al abrir la página; no son una barrera de seguridad frente a quien tiene escritura en la carpeta compartida.
- Si un borrado de elemento choca con otro usuario a mitad, lo ya hecho (relaciones borradas, vistas actualizadas) se queda; el elemento no se borra y el conflicto sale en Avisos para reintentarlo.
