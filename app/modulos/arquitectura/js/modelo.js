/* =====================================================================
   Vértice · Arquitectura — operaciones puras sobre el modelo (sin DOM).
   M = { elementos: Map<id,El>, relaciones: Map<id,Rel>, vistas: Map<id,Vista> }
   ===================================================================== */
import { TIPOS, RELACIONES, VISTAS } from './catalogo.js';

/** Siguiente id libre: PREFIJO-NNNN (máximo existente + 1). Acepta una clave de TIPOS o un prefijo ('REL','VIS'). */
export function siguienteId(tipoOPrefijo, idsExistentes) {
  const prefijo = TIPOS[tipoOPrefijo] ? TIPOS[tipoOPrefijo].prefijo : tipoOPrefijo;
  const ini = prefijo + '-';
  let max = 0;
  for (const id of idsExistentes || []) {
    if (typeof id !== 'string' || !id.startsWith(ini)) continue;
    const n = id.slice(ini.length);
    if (/^\d+$/.test(n)) max = Math.max(max, parseInt(n, 10));
  }
  return ini + String(max + 1).padStart(4, '0');
}

/** ¿Admite la relación `tipoRel` de un elemento de tipo `tipoDe` a uno de tipo `tipoA`? */
export function relacionPermitida(tipoRel, tipoDe, tipoA) {
  const r = RELACIONES[tipoRel];
  if (!r) return false;
  return r.permitidas.some(([d, a]) =>
    (d === '*' || (d === '=' ? tipoDe === tipoA : d === tipoDe)) &&
    (a === '*' || (a === '=' ? tipoDe === tipoA : a === tipoA)));
}

export function elementosDeVista(M, vistaId) {
  const v = M.vistas.get(vistaId);
  if (!v) return [];
  return (v.elementos || []).map(id => M.elementos.get(id)).filter(Boolean);
}

/** Relaciones del tipo admitido por la vista con ambos extremos en ella. */
export function relacionesDeVista(M, vistaId) {
  const v = M.vistas.get(vistaId);
  const def = v && VISTAS[v.codigoNaf];
  if (!def) return [];
  const en = new Set((v.elementos || []).filter(id => M.elementos.has(id)));
  return [...M.relaciones.values()].filter(r => def.relaciones.includes(r.tipo) && en.has(r.de) && en.has(r.a));
}

/** Relaciones y vistas que usan el elemento (para avisar antes de borrarlo). */
export function usosDe(M, elId) {
  return {
    relaciones: [...M.relaciones.values()].filter(r => r.de === elId || r.a === elId),
    vistas: [...M.vistas.values()].filter(v => (v.elementos || []).includes(elId)),
  };
}

const TIPOS_CADENA = new Set(['contribuye', 'soporta', 'implementa', 'realiza']);

// Recorrido en anchura sobre las aristas de la cadena; `haciaA` sigue de→a (arriba), si no a→de (abajo).
function recorrer(M, elId, haciaA) {
  const rels = [...M.relaciones.values()].filter(r => TIPOS_CADENA.has(r.tipo));
  const vistos = new Set([elId]);
  const salida = [];
  let frente = [elId];
  while (frente.length) {
    const sig = [];
    for (const cur of frente) {
      for (const r of rels) {
        const origen = haciaA ? r.de : r.a, destino = haciaA ? r.a : r.de;
        if (origen !== cur || vistos.has(destino)) continue;
        vistos.add(destino);
        const e = M.elementos.get(destino);
        if (e) { salida.push(e); sig.push(destino); }
      }
    }
    frente = sig;
  }
  return salida;
}

/** Cadena de trazabilidad: arriba (hacia capacidades) y abajo (hacia recursos), más cercanos primero. */
export function cadena(M, elId) {
  return { arriba: recorrer(M, elId, true), abajo: recorrer(M, elId, false) };
}

/** Todo lo alcanzable por cualquier relación en ambos sentidos, sin el propio elemento. */
export function impacto(M, elId) {
  const vistos = new Set([elId]);
  const salida = [];
  let frente = [elId];
  const rels = [...M.relaciones.values()];
  while (frente.length) {
    const sig = [];
    for (const cur of frente) {
      for (const r of rels) {
        const otro = r.de === cur ? r.a : r.a === cur ? r.de : null;
        if (otro === null || vistos.has(otro)) continue;
        vistos.add(otro);
        const e = M.elementos.get(otro);
        if (e) { salida.push(e); sig.push(otro); }
      }
    }
    frente = sig;
  }
  return salida;
}
