/* Guardado de la disposición y deshacer: guardados que se solapan del mismo usuario. */
import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { IoSimulado, KvMemoria } from '../../app/motor/almacen/io.js';
import { abrirModelo } from '../../app/modulos/arquitectura/js/almacen.js';
import { crearDisposicion } from '../../app/modulos/arquitectura/js/barra.js';
import { colocarVista } from '../../app/modulos/arquitectura/js/disposicion.js';

const abiertos = [];
afterEach(() => { abiertos.splice(0).forEach(x => x.parar()); });
async function preparar() {
  const A = await abrirModelo(new IoSimulado(new KvMemoria()), 'Z:/p', { quien: () => 'A', cliente: 'A', sondeoMs: 50 });
  abiertos.push(A);
  const ids = [];
  for (const n of ['1', '2', '3']) ids.push((await A.crearElemento({ tipo: 'capacidad', nombre: n })).id);
  const v = await A.crearVista({ codigoNaf: 'C3' });
  await A.guardarVista({ ...A.modelo().vistas.get(v.id), elementos: ids });
  const avisos = [];
  const D = crearDisposicion({ almacen: A, colocacion: id => colocarVista({ nodos: ids.map(id => ({ id })), aristas: [], modo: 'capas', posiciones: A.modelo().vistas.get(id).posiciones }), avisar: m => avisos.push(m) });
  await D.guardar(v.id, { [ids[0]]: { x: 0, y: 0 } });     // primer movimiento: fija todas
  return { A, D, v: v.id, ids, avisos };
}
const pos = (A, v, id) => { const p = A.modelo().vistas.get(v).posiciones[id]; return { x: p.x, y: p.y }; };

test('dos guardados a la vez sobre cajas distintas conservan las dos', async () => {
  const { A, D, v, ids } = await preparar();
  await Promise.all([D.guardar(v, { [ids[1]]: { x: 500, y: 8 } }), D.guardar(v, { [ids[2]]: { x: 800, y: 16 } })]);
  assert.deepEqual(pos(A, v, ids[1]), { x: 500, y: 8 });
  assert.deepEqual(pos(A, v, ids[2]), { x: 800, y: 16 });
});

test('tres flechas seguidas se deshacen paso a paso hasta el principio', async () => {
  const { A, D, v, ids, avisos } = await preparar();
  await Promise.all([8, 16, 24].map(x => D.guardar(v, { [ids[0]]: { x, y: 0 } })));
  assert.deepEqual(pos(A, v, ids[0]), { x: 24, y: 0 });
  for (const x of [16, 8, 0]) { assert.equal(await D.deshacer(), true, avisos.join(' | ')); assert.deepEqual(pos(A, v, ids[0]), { x, y: 0 }); }
});
