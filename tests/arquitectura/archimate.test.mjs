import test from 'node:test';
import assert from 'node:assert/strict';
import { tipoArchimate, relacionArchimate, exportarArchimate } from '../../app/modulos/arquitectura/js/archimate.js';

function modelo() {
  const elementos = new Map(), relaciones = new Map(), vistas = new Map();
  const el = (tipo, id, codigo, extra = {}) => elementos.set(id, { id, tipo, codigo, nombre: 'Nombre ' + codigo, descripcion: '', capaC3: '', estado: 'Propuesto', atributos: {}, rev: 1, ...extra });
  el('objetivo', 'OBJ-1', 'O-1'); el('capacidad', 'CAP-1', 'C-1', { nombre: 'A & <B> "c"' }); el('capacidad', 'CAP-2', 'C-2');
  el('servicio', 'SRV-1', 'S-1', { capaC3: 'COI Services' }); el('servicio', 'SRV-2', 'S-2', { capaC3: 'Communications Services' });
  el('actividad', 'ACT-1', 'A-1'); el('rol', 'ROL-1', 'RL-1'); el('recurso', 'REC-1', 'R-1'); el('recurso', 'REC-2', 'R-2');
  el('estandar', 'EST-1', 'E-1'); el('nodo', 'NOD-1', 'N-1'); el('nodo', 'NOD-2', 'N-2');
  el('informacion', 'INF-1', 'X-1', { atributos: { criticidad: 'Alta', contenido: 'Pistas' } }); el('informacion', 'INF-2', 'X-2');
  el('conexion', 'CNX-1', 'K-1', { atributos: { medio: 'Radio' } });
  let n = 0; const rel = (tipo, de, a) => { const id = 'REL-' + (++n); relaciones.set(id, { id, tipo, de, a }); return id; };
  rel('descompone', 'CAP-1', 'CAP-2'); rel('descompone', 'OBJ-1', 'CAP-1'); rel('realiza', 'ROL-1', 'ACT-1'); rel('realiza', 'REC-1', 'ACT-1');
  rel('contribuye', 'ACT-1', 'CAP-1'); rel('cumple', 'REC-1', 'EST-1'); rel('soporta', 'SRV-1', 'ACT-1');
  rel('intercambia', 'NOD-1', 'NOD-2'); rel('emite', 'NOD-1', 'INF-1'); rel('recibe', 'INF-1', 'NOD-2'); rel('transporta', 'CNX-1', 'INF-1');
  rel('emite', 'NOD-1', 'INF-2'); rel('conecta', 'REC-1', 'CNX-1'); rel('conecta', 'CNX-1', 'REC-2');
  vistas.set('VIS-1', { id: 'VIS-1', codigoNaf: 'C1', nombre: 'Capacidades', estado: 'Aprobado', elementos: ['CAP-1', 'CAP-2'], posiciones: { 'CAP-1': { x: -40, y: -10 } } });
  vistas.set('VIS-2', { id: 'VIS-2', codigoNaf: 'L3', nombre: 'Nodos', estado: 'Propuesto', elementos: ['NOD-1', 'NOD-2'], posiciones: {} });
  return { elementos, relaciones, vistas };
}
const etiquetas = (xml, nombre) => [...xml.matchAll(new RegExp(`<${nombre}\\b[^>]*>`, 'g'))].map(m => m[0]);
const attr = (tag, a) => tag.match(new RegExp(`\\s${a}="([^"]*)"`))?.[1];

test('tipoArchimate: equivalencias y servicio según su capa C3', () => {
  const M = modelo(), t = id => tipoArchimate(M.elementos.get(id));
  assert.equal(t('OBJ-1'), 'Goal'); assert.equal(t('CAP-1'), 'Capability'); assert.equal(t('ACT-1'), 'BusinessFunction');
  assert.equal(t('SRV-1'), 'ApplicationService'); assert.equal(t('SRV-2'), 'TechnologyService');
  assert.equal(t('NOD-1'), 'BusinessActor'); assert.equal(t('REC-1'), 'Node'); assert.equal(t('ROL-1'), 'BusinessRole');
  assert.equal(t('CNX-1'), 'CommunicationNetwork'); assert.equal(t('EST-1'), 'Constraint'); assert.equal(t('INF-1'), 'Flow');
  assert.equal(tipoArchimate({ tipo: 'fase' }), 'Plateau'); assert.equal(tipoArchimate({ tipo: 'plataforma' }), 'Equipment');
  assert.equal(tipoArchimate({ tipo: 'software' }), 'ApplicationComponent'); assert.equal(tipoArchimate({ tipo: 'interfaz' }), 'ApplicationInterface');
});

test('relacionArchimate: tipo propio solo con par válido; si no, Association', () => {
  const M = modelo(), r = id => relacionArchimate(M.relaciones.get(id), M);
  assert.equal(r('REL-1'), 'Composition'); assert.equal(r('REL-2'), 'Association');
  assert.equal(r('REL-3'), 'Assignment'); assert.equal(r('REL-4'), 'Association');
  assert.equal(r('REL-5'), 'Realization'); assert.equal(r('REL-6'), 'Realization'); assert.equal(r('REL-7'), 'Serving');
  assert.equal(r('REL-8'), 'Association');
});

test('exportarArchimate: XML con elementos, relaciones, flujos como Flow y propiedades', () => {
  const M = modelo();
  const { xml, avisos } = exportarArchimate(M, { proyecto: 'P & Q', requisitosDe: id => id === 'CAP-1' ? ['EPS-1', 'EPS-2'] : [] });
  assert.match(xml, /^<\?xml version="1.0" encoding="UTF-8"\?>/);
  assert.match(xml, /<model xmlns="http:\/\/www.opengroup.org\/xsd\/archimate\/3.0\/"/);
  assert.match(xml, /<name xml:lang="es">P &amp; Q<\/name>/);
  const els = etiquetas(xml, 'element');
  assert.equal(els.length, M.elementos.size - 1, 'todos menos el INF que va como Flow');
  assert.ok(els.some(t => attr(t, 'identifier') === 'id-CAP-1' && attr(t, 'xsi:type') === 'Capability'));
  assert.ok(els.some(t => attr(t, 'identifier') === 'id-INF-2' && attr(t, 'xsi:type') === 'BusinessObject'), 'INF sin receptor');
  assert.equal(avisos.length, 1); assert.match(avisos[0], /X-2/);
  assert.match(xml, /A &amp; &lt;B&gt; &quot;c&quot;/);
  const rels = etiquetas(xml, 'relationship');
  const flow = rels.find(t => attr(t, 'xsi:type') === 'Flow');
  assert.equal(attr(flow, 'source'), 'id-NOD-1'); assert.equal(attr(flow, 'target'), 'id-NOD-2'); assert.equal(attr(flow, 'identifier'), 'id-INF-1');
  assert.equal(rels.filter(t => attr(t, 'xsi:type') === 'Flow').length, 1);
  /* emite/recibe/transporta del INF-1 van dentro del Flow; las del INF-2 (BusinessObject) sí salen. */
  assert.equal(rels.length, M.relaciones.size - 3 + 1);
  const tipos = new Set(['Composition', 'Serving', 'Realization', 'Assignment', 'Association', 'Flow']);
  for (const t of rels) assert.ok(tipos.has(attr(t, 'xsi:type')), attr(t, 'xsi:type'));
  const bloque = xml.slice(xml.indexOf('identifier="id-INF-1"'), xml.indexOf('</relationship>', xml.indexOf('identifier="id-INF-1"')));
  for (const v of ['X-1', 'Alta', 'Pistas', 'K-1']) assert.match(bloque, new RegExp(`<value xml:lang="es">${v}</value>`));
  assert.match(xml, /<value xml:lang="es">EPS-1, EPS-2<\/value>/);
  for (const n of ['NAF código', 'NAF tipo', 'NAF relación', 'Estado', 'Capa C3', 'Requisitos', 'NAF transportado por', 'Criticidad', 'Medio'])
    assert.match(xml, new RegExp(`<propertyDefinition identifier="[^"]+" type="string"><name xml:lang="es">${n}</name>`));
  const orden = ['<elements>', '<relationships>', '<propertyDefinitions>', '<views>'].map(s => xml.indexOf(s));
  assert.deepEqual([...orden].sort((a, b) => a - b), orden);
  assert.ok(orden.every(i => i > 0));
});

test('exportarArchimate: vistas con posiciones no negativas y conexiones de lo exportado', () => {
  const { xml } = exportarArchimate(modelo(), { proyecto: 'P' });
  const views = etiquetas(xml, 'view');
  assert.equal(views.length, 2);
  assert.match(xml, /<view identifier="id-VIS-1" xsi:type="Diagram"><name xml:lang="es">C1 · Taxonomía de Capacidades — Capacidades<\/name>/);
  const nodos = etiquetas(xml, 'node');
  assert.equal(nodos.length, 4);
  for (const n of nodos) { assert.ok(+attr(n, 'x') >= 0 && +attr(n, 'y') >= 0); assert.ok(+attr(n, 'w') > 0); }
  const cap1 = nodos.find(n => attr(n, 'elementRef') === 'id-CAP-1');
  assert.equal(attr(cap1, 'identifier'), 'n-VIS-1-CAP-1'); assert.equal(attr(cap1, 'x'), '0'); assert.equal(attr(cap1, 'y'), '0');
  const cons = etiquetas(xml, 'connection');
  assert.equal(cons.length, 2, 'C1: descompone; L3: intercambia');
  const c = cons.find(t => attr(t, 'relationshipRef') === 'id-REL-1');
  assert.equal(attr(c, 'source'), 'n-VIS-1-CAP-1'); assert.equal(attr(c, 'target'), 'n-VIS-1-CAP-2');
});

test('exportarArchimate: modelo vacío sin secciones vacías', () => {
  const { xml } = exportarArchimate({ elementos: new Map(), relaciones: new Map(), vistas: new Map() }, { proyecto: 'P' });
  assert.doesNotMatch(xml, /<elements>|<relationships>|<views>/);
  assert.match(xml, /<propertyDefinitions>/);
});
