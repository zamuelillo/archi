/* =====================================================================
   Vértice · Arquitectura — intercambio con ArchiMate (Model Exchange File Format 3.x), sin DOM.
   ArchiMate es formato de intercambio y notación, no un segundo metamodelo: equivalencias fijas NAF ↔ ArchiMate.
   - tipoArchimate(e), relacionArchimate(r, M): tipo ArchiMate de un elemento o relación NAF.
   - exportarArchimate(M, { proyecto, requisitosDe }) → { xml, avisos }.
   ===================================================================== */
import { VISTAS, ATRIBUTOS } from './catalogo.js';
import { colocarVista } from './disposicion.js';
import { entradaDisposicion } from './dibujo.js';
import { relacionesDeVista } from './modelo.js';

export const NS_ARCHIMATE = 'http://www.opengroup.org/xsd/archimate/3.0/';
export const NS_XSI = 'http://www.w3.org/2001/XMLSchema-instance';

export const TIPO_ARCHIMATE = {
  objetivo: 'Goal', capacidad: 'Capability', fase: 'Plateau', servicio: 'ApplicationService', interfaz: 'ApplicationInterface',
  nodo: 'BusinessActor', actividad: 'BusinessFunction', informacion: 'Flow', software: 'ApplicationComponent', recurso: 'Node',
  plataforma: 'Equipment', rol: 'BusinessRole', conexion: 'CommunicationNetwork', estandar: 'Constraint',
};
export const CAPA_ARCHIMATE = {
  Capability: 'estrategia', Goal: 'motivacion', Outcome: 'motivacion', Constraint: 'motivacion', Principle: 'motivacion',
  BusinessActor: 'negocio', BusinessRole: 'negocio', BusinessFunction: 'negocio', BusinessProcess: 'negocio', BusinessService: 'negocio',
  BusinessInterface: 'negocio', BusinessObject: 'negocio',
  ApplicationComponent: 'aplicacion', ApplicationService: 'aplicacion', ApplicationInterface: 'aplicacion',
  Node: 'tecnologia', Device: 'tecnologia', SystemSoftware: 'tecnologia', TechnologyService: 'tecnologia', TechnologyInterface: 'tecnologia',
  CommunicationNetwork: 'tecnologia', Path: 'tecnologia', Equipment: 'tecnologia', Facility: 'tecnologia',
  Plateau: 'implementacion',
};
const CAPAS_TECNOLOGIA = ['Core Enterprise Services', 'Communications Services'];

export function tipoArchimate(e) {
  if (e?.tipo === 'servicio' && CAPAS_TECNOLOGIA.includes(e.capaC3)) return 'TechnologyService';
  return TIPO_ARCHIMATE[e?.tipo] || 'Grouping';
}

/* Relación NAF → [tipo ArchiMate, pares (de|a) válidos]. Fuera de la tabla: Association (siempre válida). */
const REL_ARCHIMATE = {
  depende: ['Serving', ['Capability|Capability']],
  soporta: ['Serving', ['ApplicationService|BusinessFunction', 'TechnologyService|BusinessFunction']],
  contribuye: ['Realization', ['BusinessFunction|Capability']],
  implementa: ['Realization', ['ApplicationComponent|ApplicationService', 'Node|TechnologyService']],
  realiza: ['Assignment', ['BusinessRole|BusinessFunction']],
};
export const PARES_VALIDOS = new Set(Object.entries(REL_ARCHIMATE).flatMap(([k, [, ps]]) => ps.map(p => k + '|' + p)));

export function relacionArchimate(r, M) {
  const de = tipoArchimate(M.elementos.get(r.de)), a = tipoArchimate(M.elementos.get(r.a));
  if (r.tipo === 'descompone') return de === a ? 'Composition' : 'Association';
  if (r.tipo === 'cumple') return a === 'Constraint' ? 'Realization' : 'Association';
  const def = REL_ARCHIMATE[r.tipo];
  return def && PARES_VALIDOS.has(`${r.tipo}|${de}|${a}`) ? def[0] : 'Association';
}

/* --- XML --- */
const escXml = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;')
  .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
export const idXml = (...partes) => partes.map(p => String(p).replace(/[^A-Za-z0-9_.-]/g, '_')).join('-');
const nombre = s => `<name xml:lang="es">${escXml(s)}</name>`;
const doc = s => String(s ?? '').trim() ? `<documentation xml:lang="es">${escXml(s)}</documentation>` : '';

/* Definiciones de propiedad: nombre visible → identificador. */
export const PROPIEDADES = ['NAF código', 'NAF tipo', 'NAF relación', 'Estado', 'Capa C3', 'Requisitos', 'NAF transportado por',
  ...new Set(Object.values(ATRIBUTOS).flat().map(a => a.nombre))];
const PD = new Map(PROPIEDADES.map((n, i) => [n, 'pd-' + (i + 1)]));
const nombreAtributo = new Map(Object.values(ATRIBUTOS).flat().map(a => [a.clave, a.nombre]));
function propiedades(pares) {
  const ps = pares.filter(([, v]) => String(v ?? '').trim() !== '');
  return ps.length ? `<properties>${ps.map(([n, v]) => `<property propertyDefinitionRef="${PD.get(n)}"><value xml:lang="es">${escXml(v)}</value></property>`).join('')}</properties>` : '';
}
const deAtributos = e => Object.entries(e.atributos || {}).filter(([k]) => nombreAtributo.has(k)).map(([k, v]) => [nombreAtributo.get(k), v]);

const FILAS = 'CSLPA', orden = new Intl.Collator('es', { numeric: true, sensitivity: 'base' });
const porVista = (a, b) => {
  const fa = FILAS.indexOf((a.codigoNaf || '?')[0]), fb = FILAS.indexOf((b.codigoNaf || '?')[0]);
  return (fa < 0 ? 9 : fa) - (fb < 0 ? 9 : fb) || orden.compare(a.codigoNaf || '', b.codigoNaf || '') || orden.compare(a.id, b.id);
};
const porCodigo = (a, b) => orden.compare(a.codigo || a.id, b.codigo || b.id);

/* El esquema no admite secciones vacías. */
const seccion = (etq, items) => items.length ? `\n<${etq}>${items.join('\n')}</${etq}>` : '';

export function exportarArchimate(M, { proyecto = '', requisitosDe = () => [] } = {}) {
  const avisos = [];
  const el = id => M.elementos.get(id);
  const rels = [...M.relaciones.values()].filter(r => el(r.de) && el(r.a));
  /* Un flujo con un emisor y un receptor (nodos) va como Flow; sus emite/recibe/transporta van dentro. */
  const flows = new Map();
  for (const f of [...M.elementos.values()].filter(e => e.tipo === 'informacion').sort(porCodigo)) {
    const em = rels.find(r => r.tipo === 'emite' && r.a === f.id && el(r.de).tipo === 'nodo');
    const re = rels.find(r => r.tipo === 'recibe' && r.de === f.id && el(r.a).tipo === 'nodo');
    if (em && re) flows.set(f.id, { de: em.de, a: re.a, cnx: rels.filter(r => r.tipo === 'transporta' && r.a === f.id && el(r.de).tipo === 'conexion').map(r => el(r.de)).sort(porCodigo) });
    else avisos.push(`El flujo ${f.codigo || f.id} no tiene emisor y receptor: se exporta como Business Object.`);
  }
  const dentroDeFlow = r => ['emite', 'recibe', 'transporta'].includes(r.tipo) && flows.has(r.tipo === 'recibe' ? r.de : r.a);
  const tipoEl = e => e.tipo === 'informacion' ? 'BusinessObject' : tipoArchimate(e);
  const propsEl = e => [['NAF código', e.codigo], ['NAF tipo', e.tipo], ['Estado', e.estado], ['Capa C3', e.capaC3], ...deAtributos(e), ['Requisitos', (requisitosDe(e.id) || []).join(', ')]];

  const elementos = [...M.elementos.values()].filter(e => !flows.has(e.id)).sort(porCodigo).map(e =>
    `<element identifier="${idXml('id', e.id)}" xsi:type="${tipoEl(e)}">${nombre(e.nombre)}${doc(e.descripcion)}${propiedades(propsEl(e))}</element>`);
  const exportadas = rels.filter(r => !dentroDeFlow(r));
  const relaciones = [
    ...exportadas.map(r => `<relationship identifier="${idXml('id', r.id)}" source="${idXml('id', r.de)}" target="${idXml('id', r.a)}" xsi:type="${relacionArchimate(r, M)}">${r.descripcion ? doc(r.descripcion) : ''}${propiedades([['NAF relación', r.tipo]])}</relationship>`),
    ...[...flows].map(([id, f]) => { const e = el(id); return `<relationship identifier="${idXml('id', id)}" source="${idXml('id', f.de)}" target="${idXml('id', f.a)}" xsi:type="Flow">${nombre(e.nombre)}${doc(e.descripcion)}${propiedades([...propsEl(e), ['NAF relación', 'informacion'], ['NAF transportado por', f.cnx.map(k => k.codigo || k.id).join(', ')]])}</relationship>`; }),
  ];
  const exportada = new Set(exportadas.map(r => r.id));

  const vistas = [...M.vistas.values()].sort(porVista).map(v => {
    const dis = colocarVista(entradaDisposicion(M, v.id)), ref = id => idXml('n', v.id, id);
    const nodos = [...dis.nodos].map(([id, c]) => `<node identifier="${ref(id)}" elementRef="${idXml('id', id)}" xsi:type="Element" x="${Math.round(c.x - dis.minX)}" y="${Math.round(c.y - dis.minY)}" w="${Math.round(c.w)}" h="${Math.round(c.h)}"/>`);
    const cons = relacionesDeVista(M, v.id).filter(r => exportada.has(r.id) && dis.nodos.has(r.de) && dis.nodos.has(r.a))
      .map(r => `<connection identifier="${idXml('c', v.id, r.id)}" relationshipRef="${idXml('id', r.id)}" xsi:type="Relationship" source="${ref(r.de)}" target="${ref(r.a)}"/>`);
    const titulo = `${v.codigoNaf} · ${VISTAS[v.codigoNaf]?.nombre || ''} — ${v.nombre || ''}`;
    return `<view identifier="${idXml('id', v.id)}" xsi:type="Diagram">${nombre(titulo)}${nodos.join('')}${cons.join('')}</view>`;
  });

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<model xmlns="${NS_ARCHIMATE}" xmlns:xsi="${NS_XSI}" identifier="id-modelo">${nombre(proyecto || 'Arquitectura')}`
    + seccion('elements', elementos) + seccion('relationships', relaciones)
    + `\n<propertyDefinitions>${PROPIEDADES.map(n => `<propertyDefinition identifier="${PD.get(n)}" type="string">${nombre(n)}</propertyDefinition>`).join('')}</propertyDefinitions>`
    + (vistas.length ? `\n<views><diagrams>${vistas.join('\n')}</diagrams></views>` : '') + '\n</model>\n';
  return { xml, avisos };
}
