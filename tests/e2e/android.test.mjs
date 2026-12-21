/* Puente de descargas del APK (android/app/src/main/res/raw/puente.js): con la política de seguridad de la web,
   las descargas por blob: tienen que llegar a Android (aquí, un VerticeAndroid simulado) con su nombre y su tipo. */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { arrancar, pagina, erroresReales, APP } from './entorno.mjs';

const PUENTE = path.resolve(APP, '../android/app/src/main/res/raw/puente.js');
let E;
before(async () => { E = await arrancar(); });
after(async () => { await E.cerrar(); });

test('las exportaciones de Arquitectura llegan a Android con su nombre y tipo', async () => {
  const page = await pagina(E);
  try {
    await page.context().addInitScript(() => { window.__guardados = []; window.VerticeAndroid = { guardar: (b64, n, t) => window.__guardados.push([n, t.split(';')[0], b64.length > 0]), error: m => window.__guardados.push(['ERROR', m]) }; });
    await page.context().addInitScript({ path: PUENTE });
    await page.ir('modulos/arquitectura/index.html');
    await page.waitForFunction(() => window.__arq && window.__arq.almacen, null, { timeout: 20000 });
    await page.waitForSelector('svg g[data-id]');
    for (const formato of ['svg', 'md']) { await page.click('#btn-exportar-vista'); await page.check(`.modal input[name="formato"][value="${formato}"]`); await page.click('#f-ok'); }
    await page.evaluate(() => { const a = document.createElement('a'); a.href = 'data:text/plain,hola%20mundo'; a.download = 'p.txt'; document.body.append(a); a.click(); a.remove(); });
    await page.waitForFunction(() => window.__guardados.length >= 3, null, { timeout: 10000 });
    const g = await page.evaluate(() => window.__guardados);
    assert.deepEqual(g.map(x => x[1]).sort(), ['image/svg+xml', 'text/markdown', 'text/plain']);
    assert.ok(g.every(x => x[0] !== 'ERROR' && x[2]), JSON.stringify(g));
    assert.ok(g.some(x => /\.svg$/.test(x[0])) && g.some(x => /\.md$/.test(x[0])));
    assert.deepEqual(erroresReales(page), []);
  } finally { await page.cerrar(); }
});
