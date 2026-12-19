import test from 'node:test';
import assert from 'node:assert/strict';
import { IoSimulado, KvMemoria } from '../../app/motor/almacen/io.js';
import { abrirModelo } from '../../app/modulos/arquitectura/js/almacen.js';
import { sembrarDemo } from '../../app/modulos/arquitectura/js/demo.js';

const P = 'Z:/proyecto', usuarios = [{ cuenta: 'DEMO\\ana', nombre: 'Ana' }];
const contar = async kv => { const A = await abrirModelo(new IoSimulado(kv), P, { sondeoMs: 3600000 }); const n = { e: A.modelo().elementos.size, v: A.modelo().vistas.size }; A.parar(); return n; };

test('sembrarDemo siembra una vez y no duplica', async () => {
  const kv = new KvMemoria();
  assert.equal(await sembrarDemo(new IoSimulado(kv), P, usuarios), true);
  const n = await contar(kv);
  assert.equal(n.v, 4);
  assert.equal(await sembrarDemo(new IoSimulado(kv), P, usuarios), false);
  assert.deepEqual(await contar(kv), n);
});

test('sembrarDemo no duplica si una siembra anterior se cortó antes de crear las vistas', async () => {
  const kv = new KvMemoria(), A = await abrirModelo(new IoSimulado(kv), P, { sondeoMs: 3600000 });
  await A.crearElemento({ tipo: 'capacidad', nombre: 'a medias' }); A.parar();
  assert.equal(await sembrarDemo(new IoSimulado(kv), P, usuarios), false);
  assert.deepEqual(await contar(kv), { e: 1, v: 0 });
});
