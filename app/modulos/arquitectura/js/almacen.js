/* =====================================================================
   Vértice · Arquitectura — almacén del modelo sobre la colección del motor.
   Un fichero JSON por elemento / relación / vista en <carpeta>/arquitectura/vertice/{elementos,relaciones,vistas}/.
   Mantiene el modelo M en memoria (ver modelo.js) al día con los cambios propios y de otros equipos.
   ===================================================================== */
import { abrirColeccion, estable } from '../../../motor/almacen/coleccion.js';
import { carpetaDatos } from '../../../motor/modulos.js';
import { siguienteId, relacionPermitida, usosDe } from './modelo.js';

const COLECCIONES = { elementos: 'elementos', relaciones: 'relaciones', vistas: 'vistas' };
const MAX_INTENTOS = 5;
const copia = o => JSON.parse(JSON.stringify(o));

/* abrirModelo(io, P, { quien, cliente, alCambio, alConflicto, sondeoMs }) → Promise<Almacen>
   Se resuelve cuando la carga inicial de las tres colecciones ha terminado. */
export async function abrirModelo(io, P, { quien = () => '', cliente = '', alCambio = () => {}, alConflicto = () => {}, sondeoMs = 3000 } = {}) {
  const M = { elementos: new Map(), relaciones: new Map(), vistas: new Map() };
  const conflictos = [];          // rutas con conflicto desde la última escritura propia (k)
  const creando = new Set();      // rutas en alta: su conflicto es una colisión de id, no se avisa
  let parado = false;

  const col = abrirColeccion(io, carpetaDatos(P, 'arquitectura'), {
    quien, cliente, sondeoMs,
    alConflicto(r) {
      conflictos.push(r.k);
      if (creando.has(r.k)) { io.borrar(col.base + '/conflictos/' + r.id + '.json').catch(() => {}); return; }
      alConflicto(r);
    },
  });

  function aplicar(nombre, snap) {
    const mapa = M[nombre]; let hubo = false;
    for (const c of snap.docChanges()) {
      const id = c.doc.id;
      if (c.type === 'removed') { if (mapa.delete(id)) hubo = true; continue; }
      const d = c.doc.data(), previo = mapa.get(id);
      if (previo && estable(previo) === estable(d)) continue;
      mapa.set(id, d); hubo = true;
    }
    if (hubo && !parado) alCambio();
  }

  await Promise.all(Object.values(COLECCIONES).map(nombre => new Promise((ok, ko) => {
    let primera = true;
    col.collection(nombre).onSnapshot(snap => { aplicar(nombre, snap); if (primera) { primera = false; ok(); } },
      e => { if (primera) { primera = false; ko(new Error('No se pudo leer la colección ' + nombre + (e && e.code ? ' (' + e.code + ')' : ''))); } });
  })));

  const ruta = (nombre, id) => nombre + '/' + id;
  const cambio = () => { if (!parado) alCambio(); };

  /* Escribe un documento; devuelve true si se guardó (false si hubo conflicto). */
  async function escribir(nombre, obj) {
    const p = ruta(nombre, obj.id), antes = conflictos.length;
    await col.doc(p).set(obj);
    if (conflictos.slice(antes).includes(p)) return false;
    M[nombre].set(obj.id, copia(obj)); cambio();
    return true;
  }

  /* Alta con id libre: prueba el siguiente número si el id ya existe o si otro equipo lo escribió a la vez. */
  async function crear(nombre, tipoOPrefijo, construir) {
    const probados = [];
    /* El motor no escribe de forma atómica: dos equipos que leen «no existe» a la vez se pisarían.
       Se serializan las altas con un bloqueo corto en la carpeta compartida. */
    const dirBloqueo = col.base + '/altas', bq = await io.bloquear(dirBloqueo, 'alta.lock', quien() || 'arquitectura', cliente, 15000, 100, 30);
    if (!bq.obtenido) throw new Error('No se pudo asignar un identificador');
    try {
      return await intentarAlta(nombre, tipoOPrefijo, construir, probados);
    } finally { await io.liberar(dirBloqueo, 'alta.lock', bq.token).catch(() => {}); }
  }

  async function intentarAlta(nombre, tipoOPrefijo, construir, probados) {
    for (let i = 0; i < MAX_INTENTOS; i++) {
      const id = siguienteId(tipoOPrefijo, [...M[nombre].keys(), ...probados]), p = ruta(nombre, id);
      probados.push(id);
      if ((await col.doc(p).get()).exists) continue;
      const obj = construir(id);
      creando.add(p);
      const antes = conflictos.length;
      try { await col.doc(p).set(obj); } finally { creando.delete(p); }
      if (conflictos.slice(antes).includes(p)) continue;
      M[nombre].set(id, copia(obj)); cambio();
      return copia(obj);
    }
    throw new Error('No se pudo asignar un identificador');
  }

  const almacen = {
    modelo: () => M,

    crearElemento: ({ tipo, codigo = '', nombre = '', descripcion = '', capaC3 = '', estado = 'Propuesto' }) =>
      crear('elementos', tipo, id => ({ id, tipo, codigo, nombre, descripcion, capaC3, estado, rev: 1 })),

    async guardarElemento(el) {
      const previo = M.elementos.get(el.id), rev = Math.max(previo?.rev || 0, el.rev || 0) + 1;
      const obj = { ...copia(el), rev };
      await escribir('elementos', obj);
      return copia(M.elementos.get(el.id) || obj);
    },

    async crearRelacion({ tipo, de, a, descripcion = '' }) {
      const ed = M.elementos.get(de), ea = M.elementos.get(a);
      if (!ed || !ea) throw new Error('La relación apunta a un elemento que no existe');
      if (!relacionPermitida(tipo, ed.tipo, ea.tipo)) throw new Error(`Relación «${tipo}» no permitida entre ${ed.tipo} y ${ea.tipo}`);
      return crear('relaciones', 'REL', id => ({ id, tipo, de, a, descripcion }));
    },

    crearVista: ({ codigoNaf, nombre = '', proposito = '' }) =>
      crear('vistas', 'VIS', id => ({ id, codigoNaf, nombre, proposito, elementos: [], posiciones: {}, supuestos: '', estado: 'Propuesto' })),

    async guardarVista(v) { await escribir('vistas', copia(v)); return copia(M.vistas.get(v.id) || v); },

    /* Borra el elemento y sus relaciones, y lo quita de las vistas. Devuelve cuántas relaciones y vistas afectó. */
    async borrarElemento(id) {
      const usos = usosDe(M, id);
      for (const r of usos.relaciones) { await col.doc(ruta('relaciones', r.id)).delete(); M.relaciones.delete(r.id); }
      for (const v of usos.vistas) {
        const nueva = { ...copia(v), elementos: v.elementos.filter(x => x !== id) };
        if (nueva.posiciones) delete nueva.posiciones[id];
        await col.doc(ruta('vistas', v.id)).set(nueva); M.vistas.set(v.id, nueva);
      }
      await col.doc(ruta('elementos', id)).delete(); M.elementos.delete(id);
      cambio();
      return { relaciones: usos.relaciones.length, vistas: usos.vistas.length };
    },

    async borrarRelacion(id) { await col.doc(ruta('relaciones', id)).delete(); M.relaciones.delete(id); cambio(); },
    async borrarVista(id) { await col.doc(ruta('vistas', id)).delete(); M.vistas.delete(id); cambio(); },

    pollNow: () => col.pollNow(),
    estado: col.estado,
    parar() { parado = true; col.parar(); },
  };
  return almacen;
}
