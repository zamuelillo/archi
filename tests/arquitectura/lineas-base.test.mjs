import test from 'node:test';
import assert from 'node:assert/strict';
import { IoSimulado, KvMemoria } from '../../app/motor/almacen/io.js';
import { FORMATO_LB, rutaLineasBase, foto, listar, proponer, cerrar, verificar } from '../../app/modulos/arquitectura/js/lineas-base.js';

const P = 'Z:/proyecto';
const hoy = () => new Date().toISOString().slice(0, 10).replace(/-/g, '');

/* L3 con dos nodos y un flujo, P3 con dos recursos y una conexión, más un nodo suelto fuera de toda vista. */
function modelo() {
  const elementos = new Map(), relaciones = new Map(), vistas = new Map();
  let nr = 0;
  const el = (tipo, id, atributos = {}) => elementos.set(id, { id, tipo, codigo: id, nombre: 'Nombre ' + id, descripcion: '', capaC3: '', estado: 'Propuesto', atributos, rev: 1 });
  const r = (tipo, de, a) => { const id = 'REL-' + (++nr); relaciones.set(id, { id, tipo, de, a, descripcion: '' }); return id; };
  el('nodo', 'N1'); el('nodo', 'N2'); el('nodo', 'N9'); el('informacion', 'F1', { criticidad: 'Alta' });
  el('recurso', 'R1'); el('recurso', 'R2'); el('conexion', 'K1', { medio: 'SATCOM' });
  r('intercambia', 'N1', 'N2'); r('emite', 'N1', 'F1'); r('recibe', 'F1', 'N2'); r('intercambia', 'N1', 'N9');
  r('conecta', 'R1', 'K1'); r('conecta', 'K1', 'R2'); r('transporta', 'K1', 'F1');
  vistas.set('VIS-1', { id: 'VIS-1', codigoNaf: 'L3', nombre: 'L3 demo', proposito: '', supuestos: '', estado: 'Aprobado', rev: 2, elementos: ['N1', 'N2'], posiciones: { N1: { x: 0, y: 0 } } });
  vistas.set('VIS-2', { id: 'VIS-2', codigoNaf: 'P3', nombre: 'P3 demo', proposito: '', supuestos: '', estado: 'Propuesto', rev: 1, elementos: ['R1', 'R2', 'K1'], posiciones: {} });
  vistas.set('VIS-3', { id: 'VIS-3', codigoNaf: 'L3', nombre: 'Vieja', proposito: '', supuestos: '', estado: 'Retirado', rev: 1, elementos: ['N9'], posiciones: {} });
  return { elementos, relaciones, vistas };
}
const reqs = new Map([['F1', { refs: ['req:R-1'] }], ['N9', { refs: ['req:R-9'] }]]);

test('foto: vistas, sus elementos, flujos de sus nodos, relaciones internas y trazas', () => {
  const M = modelo(), f = foto(M, ['VIS-1'], reqs);
  assert.deepEqual(f.vistas.map(v => v.id), ['VIS-1']);
  assert.deepEqual(f.elementos.map(e => e.id), ['F1', 'N1', 'N2']);
  assert.deepEqual(f.relaciones.map(r => r.tipo).sort(), ['emite', 'intercambia', 'recibe']);
  assert.deepEqual(f.trazas, { F1: ['req:R-1'] });
  f.elementos[0].nombre = 'otro';
  assert.equal(M.elementos.get('F1').nombre, 'Nombre F1', 'la foto es una copia');
});

test('proponer: vistas no retiradas, id normalizado con fecha y regenerar conserva «creada»', async () => {
  const io = new IoSimulado(new KvMemoria()), M = modelo();
  const a = await proponer(io, P, M, { nombre: 'Hito 1', descripcion: 'd', por: 'DEMO\\eva', reqs });
  assert.equal(a.formato, FORMATO_LB); assert.equal(a.estado, 'propuesta');
  assert.equal(a.id, 'Hito-1-' + hoy());
  assert.deepEqual(a.vistas.map(v => v.id), ['VIS-1', 'VIS-2']);
  await new Promise(r => setTimeout(r, 5));
  const b = await proponer(io, P, M, { nombre: 'Hito 1', por: 'DEMO\\ana', reqs });
  assert.equal(b.creada, a.creada); assert.notEqual(b.actualizada, a.actualizada);
  const l = await listar(io, P);
  assert.equal(l.length, 1); assert.equal(l[0].por, 'DEMO\\ana');
  assert.ok(rutaLineasBase(P).endsWith('/arquitectura/lineas-base'));
});

test('cerrar: solo aprobadas, excluidas, hash que verifica; tocar el fichero lo delata', async () => {
  const io = new IoSimulado(new KvMemoria()), M = modelo();
  const p = await proponer(io, P, M, { nombre: 'Hito 1', por: 'DEMO\\eva', reqs });
  const c = await cerrar(io, P, M, p.id, { por: 'DEMO\\eva', comentario: 'ok', reqs });
  assert.equal(c.estado, 'cerrada'); assert.equal(c.cerradaPor, 'DEMO\\eva'); assert.equal(c.comentario, 'ok');
  assert.deepEqual(c.vistas.map(v => v.id), ['VIS-1']);
  assert.deepEqual(c.excluidas, [{ id: 'VIS-2', nombre: 'P3 demo', estado: 'Propuesto' }]);
  assert.match(c.hash, /^[0-9a-f]{64}$/);
  const [leida] = await listar(io, P);
  assert.equal(await verificar(leida), true);
  leida.elementos[0].nombre = 'cambiado a mano';
  assert.equal(await verificar(leida), false);
  assert.equal(await verificar({ ...leida, hash: undefined }), false, 'una cerrada sin hash no es íntegra');
});

test('cerrar sin aprobadas, o tocar una cerrada, falla', async () => {
  const io = new IoSimulado(new KvMemoria()), M = modelo();
  M.vistas.get('VIS-1').estado = 'En revisión';
  const p = await proponer(io, P, M, { nombre: 'X', por: 'a', reqs });
  await assert.rejects(cerrar(io, P, M, p.id, { por: 'a', reqs }), /No hay vistas aprobadas que congelar/);
  M.vistas.get('VIS-1').estado = 'Aprobado';
  await cerrar(io, P, M, p.id, { por: 'a', reqs });
  await assert.rejects(cerrar(io, P, M, p.id, { por: 'b', reqs }), /Esa línea base está cerrada/);
  await assert.rejects(proponer(io, P, M, { nombre: 'X', por: 'b', reqs }), /Esa línea base está cerrada/);
  await assert.rejects(cerrar(io, P, M, 'no-existe', { por: 'a', reqs }), /No existe esa línea base/);
});

test('nombre con caracteres raros: id seguro; ficheros ajenos o dañados se ignoran', async () => {
  const kv = new KvMemoria(), io = new IoSimulado(kv), M = modelo();
  const p = await proponer(io, P, M, { nombre: '../<b>x', por: 'a', reqs });
  assert.match(p.id, /^[A-Za-z0-9._-]+$/); assert.ok(!p.id.startsWith('.'));
  await io.escribir(rutaLineasBase(P) + '/roto.json', '{no');
  await io.escribir(rutaLineasBase(P) + '/otro.json', '{"formato":"otra-cosa"}');
  assert.deepEqual((await listar(io, P)).map(x => x.id), [p.id]);
  assert.deepEqual(await listar(new IoSimulado(new KvMemoria()), P), []);
});
