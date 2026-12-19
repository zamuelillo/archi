# Origen del motor y de Requisitos

- Repositorio: https://github.com/zamuelillo/Modular (Vértice)
- Commit: `07aaee0b2a6aedf86063f591f6ff1f725b2caa9e`
- Versión: 2.0.54

Todo lo copiado es idéntico al origen y no se modifica aquí. Lo que haga falta cambiar se apunta en «Cambios pendientes para Modular».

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

## Cambios pendientes para Modular

- `app/modulos/requisitos/js/v-requisitos.js` (`enlazar`): el panel de trazas del requisito pide `con: ['planificacion', 'calificacion:requisito']`; para ver en la ficha del requisito las capacidades y servicios de Arquitectura que lo cubren (`arq:`) habría que añadir `'arquitectura'` a `con`. Mientras tanto la traza se ve en los dos sentidos solo desde Arquitectura (y en los enlaces del motor).
