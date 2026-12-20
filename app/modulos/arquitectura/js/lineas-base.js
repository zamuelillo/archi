/* =====================================================================
   Vértice · Arquitectura — líneas base, en <carpeta>/arquitectura/lineas-base/<id>.json (sin DOM).
   - Propuesta: foto de todas las vistas no retiradas; se puede regenerar mientras está abierta.
   - Cerrada: foto de las vistas aprobadas, sellada con SHA-256; ya no se modifica.
   Una foto lleva las vistas, sus elementos, los flujos que emiten o reciben sus nodos, las relaciones con los dos
   extremos dentro y las trazas a requisitos de esos elementos.
   ===================================================================== */
import { carpetaDatos } from '../../../motor/modulos.js';
import { ahora, canon, clone, sha256 } from '../../../motor/util.js';

export const FORMATO_LB = 'vertice-arq-linea-base';
export const rutaLineasBase = P => carpetaDatos(P, 'arquitectura') + '/lineas-base';
const ruta = (P, id) => rutaLineasBase(P) + '/' + id + '.json';
const slug = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9._-]+/g, '-').replace(/^[-.]+|-+$/g, '').slice(0, 60) || 'linea-base';
const porId = (a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
const MSG_CERRADA = 'Esa línea base está cerrada y no se puede modificar';

export function foto(M, vistaIds, reqs = new Map()) {
  const vistas = vistaIds.map(id => M.vistas.get(id)).filter(Boolean);
  const ids = new Set(vistas.flatMap(v => (v.elementos || []).filter(id => M.elementos.has(id))));
  for (const r of M.relaciones.values()) {
    const f = r.tipo === 'emite' && ids.has(r.de) ? r.a : r.tipo === 'recibe' && ids.has(r.a) ? r.de : null;
    if (f && M.elementos.get(f)?.tipo === 'informacion') ids.add(f);
  }
  const trazas = {};
  for (const id of [...ids].sort()) { const refs = reqs.get(id)?.refs; if (refs?.length) trazas[id] = [...refs].sort(); }
  return {
    vistas: clone(vistas.sort(porId)),
    elementos: clone([...ids].map(id => M.elementos.get(id)).sort(porId)),
    relaciones: clone([...M.relaciones.values()].filter(r => ids.has(r.de) && ids.has(r.a)).sort(porId)),
    trazas,
  };
}
const contenido = lb => ({ vistas: lb.vistas, elementos: lb.elementos, relaciones: lb.relaciones, trazas: lb.trazas });

async function leer(io, P, id) { const f = await io.leer(ruta(P, id)); return f ? JSON.parse(f.texto) : null; }

export async function listar(io, P) {
  let fs = []; try { fs = await io.listar(rutaLineasBase(P)); } catch { }
  const out = [];
  for (const f of fs) if (!f.d && f.n.endsWith('.json')) { try { const b = JSON.parse((await io.leer(rutaLineasBase(P) + '/' + f.n)).texto); if (b?.formato === FORMATO_LB) out.push(b); } catch { } }
  return out.sort((a, b) => String(b.cerrada || b.actualizada).localeCompare(String(a.cerrada || a.actualizada)));
}

export async function proponer(io, P, M, { nombre, descripcion = '', por, reqs }) {
  const t = ahora(), id = slug(nombre) + '-' + t.slice(0, 10).replace(/-/g, '');
  const prev = await leer(io, P, id);
  if (prev?.estado === 'cerrada') throw new Error(MSG_CERRADA);
  const vivas = [...M.vistas.values()].filter(v => v.estado !== 'Retirado').map(v => v.id);
  const lb = { formato: FORMATO_LB, version: 1, id, nombre, descripcion, estado: 'propuesta', creada: prev?.creada || t, actualizada: t, por, ...foto(M, vivas, reqs) };
  await io.escribir(ruta(P, id), JSON.stringify(lb, null, 1));
  return lb;
}

export async function cerrar(io, P, M, id, { por, comentario = '', reqs }) {
  const prev = await leer(io, P, id);
  if (!prev) throw new Error('No existe esa línea base');
  if (prev.estado === 'cerrada') throw new Error(MSG_CERRADA);
  const todas = [...M.vistas.values()].filter(v => v.estado !== 'Retirado').sort(porId);
  const aprobadas = todas.filter(v => v.estado === 'Aprobado').map(v => v.id);
  if (!aprobadas.length) throw new Error('No hay vistas aprobadas que congelar');
  const lb = { ...prev, estado: 'cerrada', cerrada: ahora(), cerradaPor: por, comentario, ...foto(M, aprobadas, reqs),
    excluidas: todas.filter(v => v.estado !== 'Aprobado').map(v => ({ id: v.id, nombre: v.nombre || '', estado: v.estado })) };
  lb.hash = await sha256(canon(contenido(lb)));
  /* Otro responsable pudo cerrarla mientras tanto: se relee justo antes de escribir. */
  if ((await leer(io, P, id))?.estado === 'cerrada') throw new Error(MSG_CERRADA);
  await io.escribir(ruta(P, id), JSON.stringify(lb, null, 1));
  return lb;
}

export async function verificar(lb) { return !!lb.hash && lb.hash === await sha256(canon(contenido(lb))); }
