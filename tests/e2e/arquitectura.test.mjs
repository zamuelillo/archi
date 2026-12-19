import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { arrancar, pagina, erroresReales } from './entorno.mjs';

let E;
before(async () => { E = await arrancar(); });
after(async () => { await E.cerrar(); });

test('el módulo abre desde la pantalla inicial', async () => {
  const page = await pagina(E);
  try {
    await page.modulo(2);
    assert.match(await page.title(), /Arquitectura/);
    assert.deepEqual(erroresReales(page), []);
  } finally { await page.cerrar(); }
});

/* Abre el módulo y espera al almacén; devuelve la página. */
async function abrir(ruta = 'modulos/arquitectura/index.html') {
  const page = await pagina(E);
  await page.ir(ruta);
  await page.waitForFunction(() => window.__arq && window.__arq.almacen, null, { timeout: 20000 });
  return page;
}
/* Crea una C1 con un objetivo y tres capacidades; devuelve los ids. */
async function crearC1(page, nombreCap = 'Capacidad uno') {
  return page.evaluate(async nombreCap => {
    const A = window.__arq.almacen;
    const o = await A.crearElemento({ tipo: 'objetivo', codigo: 'O1', nombre: 'Objetivo' });
    const cs = [];
    for (const n of [nombreCap, 'Capacidad dos', 'Capacidad tres']) cs.push(await A.crearElemento({ tipo: 'capacidad', codigo: 'C' + (cs.length + 1), nombre: n, capaC3: 'Core Enterprise Services' }));
    for (const c of cs) await A.crearRelacion({ tipo: 'descompone', de: o.id, a: c.id });
    const v = await A.crearVista({ codigoNaf: 'C1', nombre: 'Vista C1' });
    await A.guardarVista({ ...v, elementos: [o.id, ...cs.map(c => c.id)] });
    window.__arq.redibujar(v.id);
    return { vista: v.id, ids: [o.id, ...cs.map(c => c.id)] };
  }, nombreCap);
}

test('una C1 de un objetivo y tres capacidades pinta cuatro cajas', async () => {
  const page = await abrir();
  try {
    await crearC1(page);
    await page.waitForSelector('svg g[data-id]');
    assert.equal(await page.locator('svg g[data-id]').count(), 4);
    assert.equal(await page.locator('svg g.leyenda').count(), 1);
    assert.deepEqual(erroresReales(page), []);
  } finally { await page.cerrar(); }
});

test('un nombre con HTML se ve como texto y un nombre largo se corta con «…»', async () => {
  const page = await abrir();
  try {
    await crearC1(page, '<img src=x onerror=alert(1)>');
    await page.waitForSelector('svg g[data-id]');
    assert.equal(await page.locator('svg img, main img').count(), 0);
    assert.ok((await page.locator('svg g[data-id] title').allTextContents()).some(x => x.includes('<img src=x onerror=alert(1)>')));
    await page.evaluate(async () => {
      const A = window.__arq.almacen, M = A.modelo();
      const cap = [...M.elementos.values()].find(e => e.tipo === 'capacidad');
      await A.guardarElemento({ ...cap, nombre: 'Nombre larguísimo '.repeat(8) });
      window.__arq.redibujar();
    });
    const t = await page.locator('svg g[data-id] text.nombre').allTextContents();
    assert.ok(t.some(x => x.endsWith('…')));
    assert.ok((await page.locator('svg g[data-id] title').allTextContents()).some(x => x.length > 100));
  } finally { await page.cerrar(); }
});

test('clic en una caja la selecciona y Esc la deselecciona', async () => {
  const page = await abrir();
  try {
    const { ids } = await crearC1(page);
    await page.waitForSelector('svg g[data-id]');
    await page.locator(`svg g[data-id="${ids[1]}"]`).click();
    assert.equal(await page.locator('svg g.sel').count(), 1);
    assert.equal(await page.locator(`svg g.sel[data-id="${ids[1]}"]`).count(), 1);
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('svg g.sel').count(), 0);
  } finally { await page.cerrar(); }
});

test('la rueda sobre el lienzo cambia el viewBox', async () => {
  const page = await abrir();
  try {
    await crearC1(page);
    await page.waitForSelector('svg g[data-id]');
    const vb = () => page.locator('#lienzo svg').getAttribute('viewBox');
    const antes = await vb();
    const caja = await page.locator('#lienzo').boundingBox();
    await page.mouse.move(caja.x + caja.width / 2, caja.y + caja.height / 2);
    await page.mouse.wheel(0, -300);
    await page.waitForTimeout(100);
    assert.notEqual(await vb(), antes);
  } finally { await page.cerrar(); }
});

test('en L4 la flecha de «contribuye» va de la actividad a la capacidad', async () => {
  const page = await abrir();
  try {
    await page.evaluate(async () => {
      const A = window.__arq.almacen;
      const cap = await A.crearElemento({ tipo: 'capacidad', codigo: 'C1', nombre: 'Capacidad' });
      const act = await A.crearElemento({ tipo: 'actividad', codigo: 'A1', nombre: 'Actividad' });
      await A.crearRelacion({ tipo: 'contribuye', de: act.id, a: cap.id });
      const v = await A.crearVista({ codigoNaf: 'L4', nombre: 'L4' });
      await A.guardarVista({ ...v, elementos: [cap.id, act.id] });
      window.__arq.redibujar(v.id);
    });
    await page.waitForSelector('path.arista.contribuye', { state: 'attached' });
    const r = await page.evaluate(() => {
      const y = id => document.querySelector(`g[data-id="${id}"]`).getAttribute('transform');
      const d = document.querySelector('path.arista.contribuye').getAttribute('d').match(/-?\d+(\.\d+)?/g).map(Number);
      return { ini: d[1], fin: d[d.length - 1], cajas: [...document.querySelectorAll('g.caja')].map(g => g.getAttribute('transform')) };
    });
    assert.ok(r.ini > r.fin, 'la flecha arranca abajo (actividad) y acaba arriba (capacidad): ' + JSON.stringify(r));
  } finally { await page.cerrar(); }
});

test('60 elementos con nombres de 120 caracteres: sin solapes, cortados con «…» y con título completo', async () => {
  const page = await abrir();
  try {
    const largo = Array.from({ length: 12 }, (_, i) => 'palabra' + i).join(' ').padEnd(120, 'x').slice(0, 120);
    await page.evaluate(async largo => {
      const A = window.__arq.almacen, ids = [];
      for (let i = 0; i < 60; i++) ids.push((await A.crearElemento({ tipo: 'capacidad', codigo: 'C' + i, nombre: largo })).id);
      const v = await A.crearVista({ codigoNaf: 'C1', nombre: 'Grande' });
      await A.guardarVista({ ...v, elementos: ids });
      window.__arq.redibujar(v.id);
    }, largo);
    await page.waitForFunction(() => document.querySelectorAll('svg g[data-id]').length === 60);
    const cajas = await page.evaluate(() => [...document.querySelectorAll('svg g[data-id] rect.fondo')].map(r => { const b = r.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; }));
    for (let i = 0; i < cajas.length; i++) for (let j = i + 1; j < cajas.length; j++) {
      const [a, b] = [cajas[i], cajas[j]];
      assert.ok(a[2] <= b[0] + 0.01 || b[2] <= a[0] + 0.01 || a[3] <= b[1] + 0.01 || b[3] <= a[1] + 0.01, `solape entre cajas ${i} y ${j}`);
    }
    const lineas = await page.locator('svg g[data-id] text.nombre').allTextContents();
    assert.equal(lineas.filter(t => t.endsWith('…')).length, 60);
    assert.ok(lineas.every(t => t.length <= 26));
    const titulos = await page.locator('svg g[data-id] > title').allTextContents();
    assert.ok(titulos.every(t => t.includes(largo)));
  } finally { await page.cerrar(); }
});

test('una vista con un id que ya no existe y una relación hacia él se dibuja sin errores', async () => {
  const page = await abrir();
  try {
    await page.evaluate(async () => {
      const A = window.__arq.almacen, M = A.modelo();
      const a = await A.crearElemento({ tipo: 'capacidad', codigo: 'C1', nombre: 'Uno' });
      const b = await A.crearElemento({ tipo: 'capacidad', codigo: 'C2', nombre: 'Dos' });
      await A.crearRelacion({ tipo: 'descompone', de: a.id, a: b.id });
      M.relaciones.set('REL-9999', { id: 'REL-9999', tipo: 'descompone', de: a.id, a: 'CAP-9999' });
      const v = await A.crearVista({ codigoNaf: 'C1', nombre: 'Rota' });
      await A.guardarVista({ ...v, elementos: [a.id, b.id, 'CAP-9999'] });
      window.__arq.redibujar(v.id);
    });
    await page.waitForSelector('svg g[data-id]');
    assert.equal(await page.locator('svg g[data-id]').count(), 2);
    assert.equal(await page.locator('svg g[data-id="CAP-9999"]').count(), 0);
    assert.deepEqual(erroresReales(page), []);
  } finally { await page.cerrar(); }
});

/* ---- Task 8: página con vistas, panel y formularios ---- */
const crearVistaUI = async (page, codigo = 'C1') => {
  await page.click('#btn-nueva-vista');
  await page.selectOption('[name=codigoNaf]', codigo);
  await page.click('#f-ok');
  await page.waitForSelector('#lienzo svg');
};
const nuevoElemento = async (page, tipo, codigo, nombre) => {
  await page.click('#btn-nuevo-elem');
  await page.selectOption('[name=tipo]', tipo);
  await page.fill('[name=codigo]', codigo); await page.fill('[name=nombre]', nombre);
  await page.click('#f-ok');
  await page.waitForSelector(`svg g[data-id]:has(text.nombre:text-is("${nombre}"))`);
};
async function c1Interfaz(page) {
  await crearVistaUI(page);
  await nuevoElemento(page, 'objetivo', 'O1', 'Objetivo');
  await nuevoElemento(page, 'capacidad', 'C1', 'Cap uno');
  await nuevoElemento(page, 'capacidad', 'C2', 'Cap dos');
  for (const [cod, nom] of [['C1', 'Cap uno'], ['C2', 'Cap dos']]) {
    await page.click('svg g[data-id^="OBJ"]'); await page.waitForSelector('#p-relacion');
    await page.click('#p-relacion');
    await page.selectOption('[name=tipo]', 'descompone');
    await page.selectOption('[name=a]', { label: `${cod} · ${nom} (Capacidad)` });
    await page.click('#f-ok');
    await page.waitForFunction(n => document.querySelectorAll('svg path.arista').length >= n, cod === 'C1' ? 1 : 2);
  }
}

test('crear una C1 desde los formularios, recargar, borrar con aviso e impacto', async () => {
  const page = await abrir();
  try {
    await c1Interfaz(page);
    assert.equal(await page.locator('svg g[data-id]').count(), 3);
    assert.equal(await page.locator('svg path.arista').count(), 2);
    await page.reload();
    await page.waitForFunction(() => window.__arq && window.__arq.almacen);
    await page.waitForSelector('svg g[data-id]');
    assert.equal(await page.locator('svg g[data-id]').count(), 3);
    assert.equal(await page.locator('svg path.arista').count(), 2);
    await page.click('svg g[data-id^="OBJ"]');
    await page.click('#p-impacto');
    await page.waitForSelector('svg g.impacto');
    assert.equal(await page.locator('svg g.impacto').count(), 2);
    await page.click('svg g[data-id^="CAP"] >> nth=0');
    await page.click('#p-borrar');
    assert.match(await page.locator('#f-texto').textContent(), /Se usa en 1 relaciones y 1 vistas\. ¿Borrar\?/);
    await page.click('#f-ok');
    await page.waitForFunction(() => document.querySelectorAll('svg g[data-id]').length === 2);
    assert.deepEqual(erroresReales(page), []);
  } finally { await page.cerrar(); }
});

test('permisos: sin rol solo lectura, el técnico no aprueba, el responsable sí', async () => {
  const page = await abrir();
  try {
    await crearC1(page);
    for (const [usuario, nueva, aprobar, revision] of [['marta', 0, 0, 0], ['luis', 1, 0, 1], ['nferrer', 0, 0, 0], ['eva', 1, 1, 1]]) {
      await page.goto(page.url().split('?')[0] + '?usuario=' + encodeURIComponent('DEMO\\' + usuario));
      await page.waitForFunction(() => window.__arq && window.__arq.almacen);
      await page.waitForSelector('svg g[data-id]');
      assert.equal(await page.locator('#btn-nueva-vista').count(), nueva, usuario + ' nueva vista');
      assert.equal(await page.locator('#v-aprobar').count(), aprobar, usuario + ' aprobar');
      assert.equal(await page.locator('#v-revision').count(), revision, usuario + ' revisión');
    }
  } finally { await page.cerrar(); }
});

test('flujo de estados de la vista: revisión, visto bueno y aprobación (no por quien la editó el último)', async () => {
  const page = await abrir();
  try {
    await crearC1(page);
    const ir = async u => { await page.goto(page.url().split('?')[0] + '?usuario=' + encodeURIComponent('DEMO\\' + u)); await page.waitForSelector('svg g[data-id]'); };
    await ir('luis'); await page.click('#v-revision');
    await page.waitForFunction(() => /En revisión/.test(document.querySelector('#v-estado').textContent));
    await ir('nferrer'); await page.click('#v-visto');
    await page.waitForFunction(() => /Visto bueno/.test(document.querySelector('#v-estado').textContent));
    await ir('eva'); assert.equal(await page.locator('#v-aprobar').isDisabled(), false);
    await page.click('#v-aprobar');
    await page.waitForFunction(() => /Aprobado/.test(document.querySelector('#v-estado').textContent));
    const v = await page.evaluate(() => [...window.__arq.almacen.modelo().vistas.values()][0]);
    assert.equal(v.estado, 'Aprobado'); assert.ok(v.vistoBueno.por);
  } finally { await page.cerrar(); }
});

test('el responsable que editó la vista por último no puede aprobarla', async () => {
  const page = await abrir('modulos/arquitectura/index.html?usuario=DEMO%5Ceva');
  try {
    await crearC1(page);
    await page.waitForSelector('svg g[data-id]');
    await page.click('#v-revision');
    await page.waitForFunction(() => /En revisión/.test(document.querySelector('#v-estado').textContent));
    assert.equal(await page.locator('#v-aprobar').isDisabled(), true);
  } finally { await page.cerrar(); }
});

test('un conflicto sale en Avisos con «Aplicar mi versión» y «Descartar»', async () => {
  const page = await abrir();
  try {
    await crearC1(page);
    await page.waitForSelector('svg g[data-id]');
    await page.evaluate(() => window.__arq.conflicto({ id: 'CAP-0001', k: 'elementos/CAP-0001', accion: 'guardar', por: 'otra', ts: 'x', mia: { ...window.__arq.almacen.modelo().elementos.get('CAP-0001'), nombre: 'Mi versión' }, suya: {}, suyaPor: 'otra', suyaTs: 'x' }));
    await page.click('#avisos summary');
    assert.equal(await page.locator('#lista-conflictos li').count(), 1);
    await page.click('[data-aplicar="0"]');
    await page.waitForFunction(() => window.__arq.almacen.modelo().elementos.get('CAP-0001').nombre === 'Mi versión');
    assert.equal(await page.locator('#lista-conflictos li').count(), 0);
  } finally { await page.cerrar(); }
});
