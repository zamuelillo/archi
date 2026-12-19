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
