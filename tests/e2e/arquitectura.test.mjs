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
    for (const c of cs.slice(1)) await A.crearRelacion({ tipo: 'descompone', de: cs[0].id, a: c.id });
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
