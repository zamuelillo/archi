# Origen del motor y de Requisitos

> El módulo Arquitectura está traído a Modular, sin activar, en su carpeta `arquitectura/`, y se sigue desarrollando allí. Lo pendiente para Modular se lleva en `arquitectura/README.md` de ese repositorio.

- Repositorio: https://github.com/zamuelillo/Modular (Vértice)
- Commit: `07aaee0b2a6aedf86063f591f6ff1f725b2caa9e`
- Versión: 2.0.54

Lo copiado es idéntico al origen salvo lo que figura en «Cambios hechos aquí». `herramientas/origen.json` guarda la huella original de cada fichero y una prueba (`tests/arquitectura/origen.test.mjs`) falla si algo cambia sin anotarlo:

- Anotar un cambio: `node herramientas/origen.mjs anotar <fichero> "<motivo>"` (con `--no-llevar` si es propio de este repositorio).
- Llevarlos a Modular: `node herramientas/origen.mjs parche > modular.patch` y, en Modular, `git apply modular.patch`.
- Las mejoras que aún no se han hecho en ningún sitio van en «Cambios pendientes para Modular».

## Copiado sin cambios

- `app/motor/`, `app/vendor/`, `app/demo/`
- `app/inicio.html`, `app/usuarios.html`, `app/index.html`, `app/conexiones.html`
- `app/manuales/`: solo `manual.css`, `manual.js`, `general.*` y `requisitos.*`
- `app/modulos/requisitos/` y `app/modulos/package.json`
- `app/modulos/vv/js/publico.js` (única pieza de V&V; ver «Dependencia añadida»)
- `herramientas/`: `indice-modulos.py`, `nuevo-modulo.py`, `aplicar-csp.py`, `empaquetar-demo.py`
- `tests/motor/`, `tests/requisitos/`, `tests/e2e/entorno.mjs`

Generado: `app/modulos/indice.js` (con `python3 herramientas/indice-modulos.py`, solo `requisitos`).

## Dependencia añadida

`app/modulos/requisitos/js/matriz.js` y `v-verificacion.js` importan `../../vv/js/publico.js` (API pública de V&V: 40 líneas, solo depende del motor). Sin ese fichero la página de Requisitos da 404 y falla la prueba de humo. Se copia tal cual, sin el resto de V&V.

## Pruebas excluidas

Movidas sin editar a `tests/motor/excluidas/`. Todas fallan porque en este repositorio solo existe Requisitos (faltan los módulos V&V, Planificación, Calificación, Roadmap, Costes, Cuadro, la presentación, el escritorio Tauri y la configuración del repositorio origen). Comprobado: sobre una copia con todos los módulos de Modular superpuestos, las 26 primeras pasan; `presentacion-construir` necesita además las herramientas de presentación.

- `acceso.test.mjs`
- `almacen-contrato.test.mjs`
- `compatibilidad.test.mjs`
- `conexiones-ganchos.test.mjs`
- `conexiones.test.mjs`
- `cuadro-bloques.test.mjs`
- `enlaces-renombrar.test.mjs`
- `escritorio-ambito.test.mjs`
- `frescura.test.mjs`
- `manifiestos.test.mjs`
- `modulos-fase5.test.mjs`
- `nuevo-modulo.test.mjs`
- `paquete.test.mjs`
- `pendientes.test.mjs`
- `presentacion-construir.test.mjs`
- `presentacion-guion.test.mjs`
- `presentacion-historia.test.mjs`
- `presentacion-reloj.test.mjs`
- `proveedores.test.mjs`
- `proyecto-presentacion.test.mjs`
- `proyecto.test.mjs`
- `registro-integridad.test.mjs`
- `resumen.test.mjs`
- `roadmap-origenes.test.mjs`
- `seguridad.test.mjs`
- `trazas.test.mjs`
- `version.test.mjs`

Las pruebas de `tests/requisitos/` pasan todas. Estado de `npm run pruebas`: 134 pruebas, 134 correctas.

## Cambios hechos aquí
- `escritorio/src-tauri/tauri.conf.json` (propio de este repositorio): Nombre e identificador propios de la app.

## Cambios pendientes para Modular

- `app/motor/almacen/coleccion.js` (`pollNow`): si ya hay un sondeo en curso, vuelve sin esperar a que termine. Quien reintenta tras un conflicto (en Arquitectura, `moverCajas` y los reintentos de vistas) puede releer datos todavía viejos y agotar los reintentos. Convendría que `pollNow` devolviera la promesa del sondeo en curso, o que hiciera uno nuevo al acabar.
- `app/modulos/requisitos/js/v-requisitos.js` (`enlazar`): el panel de trazas del requisito pide `con: ['planificacion', 'calificacion:requisito']`; para ver en la ficha del requisito las capacidades y servicios de Arquitectura que lo cubren (`arq:`) habría que añadir `'arquitectura'` a `con`. Mientras tanto la traza se ve en los dos sentidos solo desde Arquitectura (y en los enlaces del motor).
- Requisitos depende de V&V: `app/modulos/requisitos/js/matriz.js` y `v-verificacion.js` importan `../../vv/js/publico.js`. Por eso aquí se copia ese fichero de V&V (ver «Dependencia añadida»). En Modular conviene desacoplarlo, por ejemplo cargando la API de V&V solo si el módulo existe (vía `motor/modulos.js`), para que Requisitos funcione sin V&V.
- La colección del motor (`motor/almacen/coleccion.js`) no escribe de forma atómica en una carpeta de OneDrive/SharePoint. Entre leer la versión y escribir el sobre puede colarse otro equipo, y la sincronización puede dejar ficheros a medias o copias en conflicto con otro nombre que la comprobación de versión no ve. Arquitectura lo mitiga: bloqueo corto en las altas, no sobrescribe un fichero existente aunque esté dañado, comprueba el `rev` al guardar y lista las copias en conflicto en Avisos. La garantía completa (escritura a temporal y renombrado, y versión dentro del fichero comparada justo antes de escribir) es un cambio del motor.
- Las descargas de Arquitectura usan `descargar()` de `app/modulos/arquitectura/js/salidas.js`: `<a download>` en el navegador y, en la app de escritorio, el diálogo nativo (`elegirGuardar`) y la orden `write_b64`.
- `escritorio/` y `motor/almacen/` son copia de los de Modular (versión 2.0.54) con otro nombre e identificador de app (`Vértice Arquitectura`, `es.vertice.arquitectura`), para compilar la app de escritorio de este repositorio.
