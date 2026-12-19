/* =====================================================================
   Vértice · Arquitectura — modelado desde el lienzo: relaciones dibujadas entre cajas, elementos soltados desde la
   paleta y altas que entran en la pila de deshacer del lienzo.
   ===================================================================== */
import { TIPOS, VISTAS } from './catalogo.js';
import { relacionesPosibles } from './modelo.js';
import { elegirRelacion, formularioRelacion } from './formularios.js';

/* crearModelado({ modelo(), vistaActual(), puedeEditar(), exige(ok), toast(msg, err), intentar(f, ok), almacen(), disp() })
   → { enlazar(deId, aId), relacionPanel(e) } */
export function crearModelado(ctx) {
  const { modelo, vistaActual, puedeEditar, exige, toast, intentar, almacen, disp } = ctx;
  const anotarRelacion = r => r && disp().anotar('crear relación', [{ clave: 'rel:' + r.id, doc: 'relacion', antes: undefined, despues: r }]);
  const crearRelacion = async d => { const r = await intentar(() => almacen().crearRelacion(d), 'Relación creada'); await anotarRelacion(r); return r; };

  /* Se unió la caja deId con la aId: se crea la única relación posible, se elige entre varias o se explica por qué no hay. */
  async function enlazar(deId, aId) {
    if (!exige(puedeEditar())) return;
    const v = vistaActual(), def = v && VISTAS[v.codigoNaf], M = modelo();
    if (!def) return;
    const ops = relacionesPosibles(M, v.codigoNaf, deId, aId);
    if (!ops.length) {
      const ya = [...M.relaciones.values()].some(r => def.relaciones.includes(r.tipo) && ((r.de === deId && r.a === aId) || (r.de === aId && r.a === deId)));
      const t = id => TIPOS[M.elementos.get(id)?.tipo]?.nombre || id;
      return toast(ya ? 'Ya existe esa relación' : `No hay ninguna relación válida en esta vista entre ${t(deId)} y ${t(aId)}`, true);
    }
    const op = ops.length === 1 ? ops[0] : await elegirRelacion(ops, M);
    if (op) await crearRelacion({ tipo: op.tipo, de: op.de, a: op.a });
  }

  /* Relación desde el formulario del panel: también se puede deshacer. */
  async function relacionPanel(e) {
    if (!exige(puedeEditar())) return;
    const d = await formularioRelacion({ de: e, M: modelo() });
    if (d) await crearRelacion(d);
  }

  return { enlazar, relacionPanel };
}
