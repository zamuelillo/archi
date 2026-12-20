/* =====================================================================
   Vértice · Arquitectura — deshacer y rehacer altas de elementos y relaciones.
   Un cambio de alta es { clave, doc: 'relacion' | 'elemento', antes: undefined, despues: obj, vista?, pos? }; uno de baja,
   { clave, doc, antes: obj, despues: undefined } (se deshace reponiéndolo).
   Se comprueba todo antes de escribir: si algo cambió después (otro lo editó, lo enlazó, lo metió en otra vista
   o ya ocupó el id), ErrorCambiado y nada se toca. Las relaciones del propio lote no cuentan como usos.
   ===================================================================== */
import { iguales, ErrorCambiado } from '../../../motor/deshacer.js';
import { usosDe } from './modelo.js';

export async function aplicarAltas(almacen, cambios, sentido, { quien = () => '' } = {}) {
  await almacen.pollNow();
  const M = almacen.modelo(), deshacer = sentido !== 'rehacer';
  const lista = deshacer ? [...cambios].reverse() : cambios;
  const delLote = new Set(cambios.filter(c => c.doc === 'relacion' && c.despues).map(c => c.despues.id));      // se borran a la vez
  const mapa = c => c.doc === 'relacion' ? M.relaciones : M.elementos;
  for (const c of lista) {
    /* Una baja ({ antes, despues: undefined }) se deshace reponiendo «antes» y se rehace borrándolo. */
    const baja = !c.despues, id = (c.despues || c.antes)?.id, borrar = deshacer !== baja;
    if (borrar) {
      const esperado = baja ? c.antes : c.despues, actual = mapa(c).get(id);
      if (!actual || !iguales(actual, esperado)) throw new ErrorCambiado(c.doc === 'relacion' ? 'la relación cambió o ya no existe' : 'el elemento cambió o ya no existe');
      if (c.doc === 'elemento') {
        const u = usosDe(M, id);
        if (u.relaciones.some(r => !delLote.has(r.id)) || u.vistas.some(v => v.id !== c.vista)) throw new ErrorCambiado('ya se usa en otras vistas o relaciones');
      }
    } else {
      if (mapa(c).has(id)) throw new ErrorCambiado('ese identificador ya está ocupado');
      if (c.doc === 'elemento' && c.vista && !M.vistas.has(c.vista)) throw new ErrorCambiado('la vista ya no existe');
    }
  }
  for (const c of lista) {
    const baja = !c.despues, obj = c.despues || c.antes, borrar = deshacer !== baja;
    if (borrar) { if (c.doc === 'relacion') await almacen.borrarRelacion(obj.id); else await almacen.borrarElemento(obj.id); continue; }
    if (c.doc === 'relacion') { await almacen.restaurar('relaciones', obj); continue; }
    await almacen.restaurar('elementos', obj);
    const v = c.vista && almacen.modelo().vistas.get(c.vista);
    if (!v) continue;
    if (!(v.elementos || []).includes(obj.id)) await almacen.guardarVista({ ...v, elementos: [...(v.elementos || []), obj.id], porUltimo: quien() });
    if (c.pos) await almacen.moverCajas(c.vista, { [obj.id]: { x: c.pos.x, y: c.pos.y, ts: new Date().toISOString() } });
  }
}
