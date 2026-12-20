import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { plantilla, leerLibro, analizar } from '../../app/modulos/arquitectura/js/importar.js';

const XL = createRequire(import.meta.url)('../../app/vendor/xlsx.full.min.js');

/* Libro de prueba: { Elementos: [[...cabecera], [...fila]…], Relaciones: […] } → bytes de un .xlsx */
function libro(hojas) {
  const wb = XL.utils.book_new();
  for (const [n, filas] of Object.entries(hojas)) XL.utils.book_append_sheet(wb, XL.utils.aoa_to_sheet(filas), n);
  return XL.write(wb, { type: 'array', bookType: 'xlsx' });
}
const CAB_E = ['Tipo', 'Código', 'Nombre', 'Descripción', 'Capa C3', 'Padre'];
const CAB_R = ['Tipo', 'Origen', 'Destino'];
const modelo = (els = [], rels = []) => ({ elementos: new Map(els.map(e => [e.id, e])), relaciones: new Map(rels.map(r => [r.id, r])), vistas: new Map() });
const EXISTE = { id: 'CAP-0001', tipo: 'capacidad', codigo: 'C1', nombre: 'Existente' };

test('la plantilla tiene sus tres hojas y se lee vacía', () => {
  const wb = plantilla(XL);
  assert.deepEqual(wb.SheetNames, ['Elementos', 'Relaciones', 'Valores']);
  const datos = XL.write(wb, { type: 'array', bookType: 'xlsx' });
  assert.deepEqual(leerLibro(XL, datos), { elementos: [], relaciones: [] });
  const valores = XL.utils.sheet_to_json(wb.Sheets.Valores, { header: 1 }).flat().join(' ');
  assert.match(valores, /Capability/); assert.match(valores, /depende de/); assert.match(valores, /Core Enterprise Services/);
});

test('leerLibro: títulos sin tildes ni mayúsculas, valores como texto recortado y filas vacías fuera', () => {
  const datos = libro({ elementos: [['TIPO', 'codigo', 'NOMBRE', 'descripcion', 'capa c3', 'padre'], ['capacidad', 1.1, '  Mando  ', '', '', ''], [], ['Servicio', ' S1 ', 'Mensajería', 'x', '', '']] });
  const l = leerLibro(XL, datos);
  assert.deepEqual(l.elementos.map(e => [e.fila, e.tipo, e.codigo, e.nombre]), [[2, 'capacidad', '1.1', 'Mando'], [4, 'Servicio', 'S1', 'Mensajería']]);
});

test('leerLibro: una sola hoja con otro nombre se lee como Elementos; un fichero que no es Excel da un error claro', () => {
  const l = leerLibro(XL, libro({ Hoja1: [CAB_E, ['capacidad', 'C9', 'Nueve']] }));
  assert.equal(l.elementos.length, 1);
  assert.throws(() => leerLibro(XL, libro({ A: [['x']], B: [['y']] })), /no tiene una hoja «Elementos» ni «Relaciones»/);
  assert.throws(() => leerLibro(XL, new TextEncoder().encode('\u0000\u0001no es un excel\u00ff')), /No se pudo leer el fichero como Excel/);
});

const analiza = (M, hojas) => analizar(M, leerLibro(XL, libro(hojas)));

test('analizar elementos: tipo por clave, nombre o NAF; capa sin mayúsculas; existe; repetido', () => {
  const a = analiza(modelo([EXISTE]), { Elementos: [CAB_E,
    ['capacidad', 'C2', 'Dos', '', 'core enterprise services', ''],
    ['Servicio', 'S1', 'Uno', '', '', ''],
    ['Capability', 'c3', 'Tres', '', '', ''],
    ['capacidad', ' c1 ', 'Ya está', '', '', ''],
    ['capacidad', 'C2', 'Repetida', '', '', ''],
    ['nave', 'X1', 'Rara', '', '', ''],
    ['capacidad', 'C4', 'Cuatro', '', 'Capa inventada', ''],
    ['capacidad', '', 'Sin código', '', '', '']] });
  const acc = a.elementos.map(e => e.accion);
  assert.deepEqual(acc, ['nuevo', 'nuevo', 'nuevo', 'existe', 'error', 'error', 'error', 'error']);
  assert.equal(a.elementos[0].datos.capaC3, 'Core Enterprise Services');
  assert.equal(a.elementos[1].datos.tipo, 'servicio');
  assert.equal(a.elementos[2].datos.tipo, 'capacidad');
  assert.match(a.elementos[4].motivo, /repetido/);
  assert.match(a.elementos[5].motivo, /tipo/i);
  assert.match(a.elementos[6].motivo, /capa/i);
  assert.match(a.elementos[7].motivo, /código/);
  assert.deepEqual([a.resumen.nuevos, a.resumen.existen, a.resumen.errores], [3, 1, 4]);
});

test('analizar padres: más abajo vale; inexistente o no permitido es error de la fila', () => {
  const a = analiza(modelo([EXISTE]), { Elementos: [CAB_E,
    ['capacidad', 'C1.1', 'Hija', '', '', 'C1.0'],
    ['capacidad', 'C1.0', 'Madre', '', '', ''],
    ['capacidad', 'C1.2', 'Nieta de existente', '', '', 'c1'],
    ['capacidad', 'C1.3', 'Huérfana', '', '', 'NOEXISTE'],
    ['servicio', 'S1', 'Servicio', '', '', ''],
    ['capacidad', 'C1.4', 'Hija de servicio', '', '', 'S1']] });
  assert.deepEqual(a.elementos.map(e => e.accion), ['nuevo', 'nuevo', 'nuevo', 'error', 'nuevo', 'error']);
  assert.match(a.elementos[3].motivo, /padre/);
  assert.match(a.elementos[5].motivo, /descompone/);
  const rp = a.relaciones.filter(r => r.hoja === 'Elementos');
  assert.deepEqual(rp.map(r => [r.tipo, r.origen, r.destino, r.accion]), [['descompone', 'C1.0', 'C1.1', 'nuevo'], ['descompone', 'C1', 'C1.2', 'nuevo']]);
});

test('analizar relaciones: extremos en error, no permitida, repetida en la hoja y ya existente', () => {
  const S = { id: 'SRV-0001', tipo: 'servicio', codigo: 'S0', nombre: 'Servicio' };
  const a = analiza(modelo([EXISTE, S], [{ id: 'REL-0001', tipo: 'depende', de: 'CAP-0001', a: 'CAP-0001' }]), {
    Elementos: [CAB_E, ['capacidad', 'C2', 'Dos', '', '', ''], ['nave', 'X1', 'Mal', '', '', '']],
    Relaciones: [CAB_R,
      ['depende de', 'C2', 'C1'],
      ['depende', 'c2', 'C1'],
      ['depende', 'C2', 'X1'],
      ['depende', 'C2', 'S0'],
      ['depende', 'C1', 'C1'],
      ['inventada', 'C2', 'C1'],
      ['depende', 'C2', 'NADA']] });
  const r = a.relaciones.filter(x => x.hoja === 'Relaciones');
  assert.deepEqual(r.map(x => x.accion), ['nuevo', 'error', 'error', 'error', 'existe', 'error', 'error']);
  assert.match(r[1].motivo, /repetida/);
  assert.match(r[2].motivo, /error/);
  assert.match(r[3].motivo, /no está permitida/);
  assert.match(r[5].motivo, /tipo/i);
  assert.match(r[6].motivo, /no existe/);
  assert.deepEqual([a.resumen.relNuevas, a.resumen.relExisten, a.resumen.relErrores], [1, 1, 5]);
});
