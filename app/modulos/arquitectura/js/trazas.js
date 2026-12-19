/* Vértice · Arquitectura — trazas a requisitos (sin DOM): objetos que se ofrecen al motor y requisitos por elemento. */
import { TIPOS } from './catalogo.js';
import { trazasDe, trazaCambiada } from '../../../motor/enlaces.js';

/* Objetos trazables del modelo: solo tipos con `trazable`; ref con el id estable, versión 'r'+rev. */
export function objetosDeModelo(M) {
  return [...M.elementos.values()].filter(e => TIPOS[e.tipo]?.trazable)
    .sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
    .map(e => ({ ref: 'arq:' + e.id, tipo: TIPOS[e.tipo].trazable, etiqueta: e.codigo || e.id, titulo: e.nombre || e.id,
      sub: TIPOS[e.tipo].nombreNaf + ' · ' + (e.estado || ''), version: 'r' + (e.rev || 1), estado: e.estado }));
}

/* Map<id, { refs, cambiado }>: trazas activas con requisitos (no Rechazados); cambiado si alguno cambió tras enlazarse. */
export function requisitosPorElemento(enlaces, objetos) {
  const ids = new Set();
  for (const e of enlaces || []) if (e.activo) for (const r of [e.de, e.a]) if (String(r).startsWith('arq:')) ids.add(r.slice(4));
  const out = new Map();
  for (const id of ids) {
    const ts = trazasDe(enlaces, 'arq:' + id, ['requisitos']).filter(t => t.otro.startsWith('req:') && objetos?.get(t.otro)?.estado !== 'Rechazado');
    if (ts.length) out.set(id, { refs: ts.map(t => t.otro), cambiado: ts.some(t => trazaCambiada(t, objetos?.get(t.otro)?.version)) });
  }
  return out;
}
