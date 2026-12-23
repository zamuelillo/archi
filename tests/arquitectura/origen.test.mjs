import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { comprobar, anotar } from '../../herramientas/origen.mjs';

const RAIZ = path.resolve(import.meta.dirname, '../..');
const sha = s => createHash('sha256').update(s).digest('hex');
function repo(t) {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'origen-'));
  t.after(() => fs.rmSync(raiz, { recursive: true }));
  const escribir = (f, s) => { fs.mkdirSync(path.dirname(path.join(raiz, f)), { recursive: true }); fs.writeFileSync(path.join(raiz, f), s); };
  escribir('app/motor/a.js', 'uno'); escribir('app/motor/b.js', 'dos');
  return { raiz, escribir, origen: { carpetas: ['app/motor'], ficheros: { 'app/motor/a.js': sha('uno'), 'app/motor/b.js': sha('dos') }, cambios: [] } };
}

test('sin cambios, no hay nada que decir', t => { const { raiz, origen } = repo(t); assert.deepEqual(comprobar(raiz, origen, ''), []); });

test('un cambio, un borrado y un fichero nuevo sin anotar se dicen por su ruta', t => {
  const { raiz, escribir, origen } = repo(t);
  escribir('app/motor/a.js', 'otro'); fs.rmSync(path.join(raiz, 'app/motor/b.js')); escribir('app/motor/sub/c.js', 'nuevo');
  const r = comprobar(raiz, origen, '');
  assert.equal(r.length, 3);
  for (const f of ['app/motor/a.js', 'app/motor/b.js', 'app/motor/sub/c.js']) assert.ok(r.some(m => m.includes(f)), f);
});

test('anotado, cuadra; si vuelve a cambiar, falla', t => {
  const { raiz, escribir, origen } = repo(t);
  escribir('app/motor/a.js', 'otro'); fs.rmSync(path.join(raiz, 'app/motor/b.js')); escribir('app/motor/c.js', 'nuevo');
  let e = { origen, md: '# Origen\n\n## Copiado\n' };
  for (const f of ['a', 'b', 'c']) e = anotar(raiz, e.origen, e.md, `app/motor/${f}.js`, 'motivo ' + f);
  assert.deepEqual(comprobar(raiz, e.origen, e.md), []);
  assert.equal(e.origen.ficheros['app/motor/a.js'], sha('uno'), 'la huella original no se toca');
  escribir('app/motor/a.js', 'otra vez');
  assert.match(comprobar(raiz, e.origen, e.md).join(), /app\/motor\/a\.js/);
  e = anotar(raiz, e.origen, e.md, 'app/motor/a.js', 'segundo motivo');
  assert.deepEqual(comprobar(raiz, e.origen, e.md), []);
  assert.equal(e.origen.cambios.filter(c => c.fichero === 'app/motor/a.js').length, 1);
  assert.match(e.md, /motivo a[\s\S]*segundo motivo/, 'el md conserva los dos motivos');
});

test('un cambio deshecho deja de contar', t => {
  const { raiz, escribir, origen } = repo(t);
  escribir('app/motor/a.js', 'otro');
  const e = anotar(raiz, origen, '', 'app/motor/a.js', 'prueba');
  escribir('app/motor/a.js', 'uno');
  assert.deepEqual(comprobar(raiz, e.origen, e.md), []);
});

test('anotar exige motivo, un fichero vigilado y un cambio real', t => {
  const { raiz, escribir, origen } = repo(t);
  assert.throws(() => anotar(raiz, origen, '', 'app/motor/a.js', 'x'), /no ha cambiado/);
  escribir('app/motor/a.js', 'otro');
  assert.throws(() => anotar(raiz, origen, '', 'app/motor/a.js', ' '), /motivo/);
  assert.throws(() => anotar(raiz, origen, '', 'app/otro.js', 'x'), /no es de lo copiado/);
});

test('un cambio anotado que falta en MOTOR-ORIGEN.md se dice', t => {
  const { raiz, escribir, origen } = repo(t);
  escribir('app/motor/a.js', 'otro');
  assert.match(comprobar(raiz, anotar(raiz, origen, '', 'app/motor/a.js', 'x').origen, '').join(), /MOTOR-ORIGEN/);
});

test('lo copiado de Modular cuadra con su origen', () => {
  const leer = f => fs.readFileSync(path.join(RAIZ, f), 'utf8');
  assert.deepEqual(comprobar(RAIZ, JSON.parse(leer('herramientas/origen.json')), leer('MOTOR-ORIGEN.md')), []);
});
