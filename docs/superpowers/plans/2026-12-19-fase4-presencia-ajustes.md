# Arquitectura — Fase 4 (presencia y ajustes) — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Aviso de quién más tiene abierta la vista y un ajuste de administrador para exigir requisitos en servicios.

**Architecture:** Dos módulos nuevos sin DOM: `js/presencia.js` (ficheros por pestaña con caducidad, sobre `io`) y `js/ajustes.js` (leer y guardar `ajustes.json`). La página los usa: chip en la cabecera, botón y diálogo «Ajustes» para el administrador, y la opción `exigirRequisitoEnServicios` de `validar`, que ya existe.

**Tech Stack:** JavaScript ES modules sin dependencias, `node --test` con `IoSimulado`/`KvMemoria`, Playwright 1.63.0.

**Spec:** `docs/superpowers/specs/2026-12-19-fase4-presencia-ajustes-design.md`.

## Global Constraints

- No se modifican `app/motor/`, `app/vendor/`, las páginas del motor ni `app/modulos/requisitos/`.
- Rutas: `carpetaDatos(P, 'arquitectura') + '/presencia/'` y `+ '/ajustes.json'`.
- Presencia: refresco 20 s (`CADA_MS = 20000`), vigencia 60 s (`VIGENCIA_MS = 60000`), limpieza > 10 min (`LIMPIEZA_MS = 600000`); hora con `io.horaServidor()`.
- Ajustes: solo rol `admin`, comprobado también al guardar (`exige`).
- Textos en español; nombres escapados.

## Review Focus

1. **La misma cuenta en dos pestañas** → no se ve a sí misma (Task 1).
2. **Un fichero de presencia dañado o de otra forma** → se ignora, sin error (Task 1).
3. **`ajustes.json` dañado** → valores por defecto (Task 2).
4. **Carpeta caída** → la presencia no lanza errores en bucle (Task 1).
5. **Usuario no administrador** → no ve «Ajustes»; un guardado forzado se rechaza (Task 3).

---

### Task 1: Presencia

**Files:** Create `app/modulos/arquitectura/js/presencia.js`; Test `tests/arquitectura/presencia.test.mjs`

**Interfaces — Produces:**
- `presentesEn(registros: [{cuenta, vista, ts}], { vista, yo, ahora, vigencia = VIGENCIA_MS }) → [cuenta]` (ordenadas, sin repetir, sin `yo`, solo `ts` dentro de la vigencia y `vista` igual).
- `crearPresencia({ io, dir, cuenta, sesion, cadaMs = CADA_MS, alCambiar(cuentas) }) → { estar(vistaId|null): Promise, leer(): Promise<[cuenta]>, parar(): Promise }`. `estar` escribe su fichero (o lo borra con `null`) y relee; un temporizador repite escribir+leer cada `cadaMs`; `alCambiar` solo si la lista cambió; los errores de `io` se tragan (lista vacía). `parar` borra su fichero y para el temporizador.
- [ ] Pruebas que fallan: `presentesEn` (vista distinta, caducado, yo, repetidos); dos `crearPresencia` de cuentas distintas sobre el mismo `KvMemoria` en la misma vista se ven; tras `estar(null)` del otro, ya no; misma cuenta en dos sesiones no se ve; un fichero con texto no JSON se ignora; un fichero de hace 11 min se borra al leer; `io` que lanza → `leer()` da `[]`.
- [ ] `node --test tests/arquitectura/presencia.test.mjs` → FAIL; implementar; `npm run pruebas` → PASS; commit `Arquitectura: presencia en la vista`.

### Task 2: Ajustes del módulo

**Files:** Create `app/modulos/arquitectura/js/ajustes.js`; Test `tests/arquitectura/ajustes.test.mjs`

**Interfaces — Produces:** `AJUSTES_DEFECTO = { exigirRequisitoEnServicios: false }`; `leerAjustes(io, P) → Promise<{ exigirRequisitoEnServicios }>` (defecto si falta, está dañado o falla la lectura); `guardarAjustes(io, P, ajustes, { por }) → Promise<ajustes>` (solo las claves de `AJUSTES_DEFECTO`, booleanas, más `por` y `ts`).
- [ ] Pruebas que fallan: sin fichero → defecto; guardar y leer con otro `IoSimulado` sobre el mismo `KvMemoria` → `true`; fichero dañado → defecto; claves desconocidas se descartan.
- [ ] FAIL → implementar → `npm run pruebas` PASS → commit `Arquitectura: ajustes del módulo`.

### Task 3: Página: chip de presencia y diálogo de ajustes

**Files:** Modify `app/modulos/arquitectura/js/app.js`, `app/modulos/arquitectura/js/formularios.js`, `app/modulos/arquitectura/css/arquitectura.css`; Test `tests/e2e/arquitectura.test.mjs`

**Interfaces — Consumes:** Task 1 y 2. **Produces:** `formularioAjustes(ajustes) → Promise<ajustes|null>` (formularios.js, casilla `name="exigirRequisitoEnServicios"`); `#v-presencia` en la cabecera («También aquí: …», oculto si nadie); botón `#btn-ajustes` en la lista de vistas solo con rol `admin`; `validar(..., { exigirRequisitoEnServicios })`; `window.__arq.presencia` para las pruebas. La presencia se para al salir (`pagehide`).
- [ ] Pruebas e2e que fallan: dos páginas del mismo contexto (ana y luis) en la misma vista → cada una ve a la otra en `#v-presencia` (con `cadaMs` corto: la página acepta `?presenciaMs=` solo en modo demostración); luis cambia de vista → ana deja de verlo; luis (técnico) no ve `#btn-ajustes`; ana activa el ajuste → en Avisos aparece «no está trazado a ningún requisito» para un servicio sin traza; tras recargar sigue activo.
- [ ] FAIL → implementar → `npm run pruebas && npm run e2e` PASS → commit `Arquitectura: aviso de presencia y ajustes del administrador`.

### Task 4: Documentación

**Files:** Modify `MOTOR-ORIGEN.md`, `app/modulos/arquitectura/README.md`, `app/modulos/arquitectura/js/app.js` (paso del tutorial sobre la presencia en «Las vistas»)
- [ ] `MOTOR-ORIGEN.md`: `descargar()` de `js/salidas.js`. README: sección «Presencia y ajustes (fase 4)» y los ficheros `presencia/` y `ajustes.json` en «Datos en la carpeta compartida».
- [ ] `npm run pruebas && npm run e2e` PASS → commit `Arquitectura: documentación de la fase 4`.

## Después del plan

Revisión de la rama, artefacto actualizado, pestaña «Casos fase 4» en la hoja y subir a `main` solo con permiso.
