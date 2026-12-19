# Arquitectura — Fase 4: presencia y ajustes del módulo — Diseño (corto)

Padre: `2026-12-19-modulo-arquitectura-design.md`, §7.5 (regla opcional de servicios) y §7.6 (aviso «X está editando esta vista»). Cierra lo que quedaba del diseño antes de integrar en Modular.

## Intención

Que dos arquitectos sepan que están en la misma vista antes de chocar, y que el administrador decida para todo el equipo si los servicios también deben estar trazados a requisitos.

## Objetivos

1. **Presencia**: en la cabecera de la vista, «También aquí: Luis Gómez, Ana Ruiz» con las otras personas que tienen abierta esa misma vista. No bloquea nada. Aparece en unos segundos y desaparece como mucho a los 60 s de que la otra persona se vaya (al cambiar de vista o cerrar, se quita al momento si da tiempo).
2. **Ajustes del módulo** (solo administrador): botón «Ajustes» en la lista de vistas que abre un diálogo con «Exigir requisito también en servicios». Se guarda en la carpeta compartida del proyecto y vale para todos; con él activo, Avisos muestra «El servicio … no está trazado a ningún requisito».
3. Corregir en `MOTOR-ORIGEN.md` que `descargar()` está ahora en `js/salidas.js`.

## No objetivos

- Editar el catálogo de tipos, capas C3 y vistas desde la interfaz (se queda en `catalogo.js` hasta que el equipo necesite algo que no esté).
- Bloquear la vista o avisar de qué elemento edita cada uno.

## Reglas

- **Fichero de presencia** por pestaña abierta: `<proyecto>/arquitectura/presencia/<cuenta>-<sesión>.json` con `{ cuenta, vista, ts }`. Se reescribe al cambiar de vista y cada 20 s; `ts` es la hora del servidor (`io.horaServidor()`), así un reloj desfasado no esconde a nadie. Se cuenta como presente lo de los últimos 60 s. Al leer se borran los ficheros de más de 10 minutos (pestañas que se cerraron sin avisar).
- La propia cuenta no se muestra (aunque tenga la vista abierta en otra pestaña). Nombre mostrado: el del registro de usuarios, o la cuenta si no está.
- **Ajustes**: `<proyecto>/arquitectura/ajustes.json` con `{ exigirRequisitoEnServicios, por, ts }`. Fichero pequeño, último en guardar gana (solo lo cambia el administrador). Se relee al abrir el módulo y cada 20 s. Si no existe o está dañado, valores por defecto (desactivado).
- Fallos de la carpeta (sin red): la presencia deja de mostrarse sin avisos repetidos; guardar ajustes muestra el error.

## Enfoques considerados

- **Fichero por pestaña con caducidad** (elegido): sin bloqueo ni escritura compartida, cada uno escribe solo el suyo; encaja con la carpeta compartida.
- Un único fichero de presencia por vista: escrituras simultáneas que se pisan en OneDrive.
- Usar el bloqueo del motor (`io.bloquear`): bloquearía, que es justo lo que no se quiere.
