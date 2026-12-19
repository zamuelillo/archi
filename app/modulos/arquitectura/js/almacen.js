/* =====================================================================
   Vértice · Arquitectura — almacén del modelo sobre la colección del motor.
   Un fichero JSON por elemento / relación / vista en <carpeta>/arquitectura/vertice/{elementos,relaciones,vistas}/.
   Mantiene el modelo M en memoria (ver modelo.js) al día con los cambios propios y de otros equipos.
   ===================================================================== */
import { abrirColeccion, estable, nombreFichero } from '../../../motor/almacen/coleccion.js';
import { carpetaDatos } from '../../../motor/modulos.js';
import { siguienteId, relacionPermitida, usosDe, reabrirSiCambia, fusionarVista } from './modelo.js';

const COLECCIONES = { elementos: 'elementos', relaciones: 'relaciones', vistas: 'vistas' };
const MAX_INTENTOS = 5;
const MSG_CONFLICTO_ELEMENTO = 'Otro usuario cambió este elemento; revisa Conflictos';
const MSG_CONFLICTO_VISTA = 'Otro usuario cambió esta vista; revisa Conflictos';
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

  /* Borra un documento; devuelve true si se borró (false si hubo conflicto). */
  async function borrarDoc(nombre, id) {
    const p = ruta(nombre, id), antes = conflictos.length;
    await col.doc(p).delete();
    if (conflictos.slice(antes).includes(p)) return false;
    M[nombre].delete(id); cambio();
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
      /* Ocupado si hay cualquier fichero con ese id, aunque esté dañado o a medio sincronizar: no se pisa. */
      if ((await col.doc(p).get()).exists || await io.leer(col.base + '/' + nombre + '/' + nombreFichero(id))) continue;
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

  /* Edición desfasada (Ruling 13): el objeto que se guarda trae el `rev` que tenía al leerse; si ya no es el
     actual (otro lo cambió o lo borró y el sondeo lo trajo), es un conflicto: se anota como los del motor y se avisa. */
  const desfasado = (obj, previo) => !previo || (obj.rev || 0) !== (previo.rev || 0);
  async function conflictoDesfase(nombre, mia, suya) {
    const ts = new Date().toISOString(), id = ts.replace(/[:.]/g, '-') + '-' + cliente + '-rev';
    const rec = { k: ruta(nombre, mia.id), accion: 'guardar', por: quien(), ts, mia: copia(mia), suya: suya ? copia(suya) : null, suyaPor: '', suyaTs: '' };
    try { await io.escribir(col.base + '/conflictos/' + id + '.json', JSON.stringify(rec, null, 1)); } catch { }
    if (!parado) alConflicto({ id, ...rec });
  }

  /* Escribe una vista con el rev siguiente; un cambio de contenido en una vista aprobada la reabre (Ruling 15). */
  async function escribirVista(v) {
    const previo = M.vistas.get(v.id);
    const obj = reabrirSiCambia(previo, { ...copia(v), rev: Math.max(previo?.rev || 0, v.rev || 0) + 1 });
    return await escribir('vistas', obj) ? obj : null;
  }

  const almacen = {
    modelo: () => M,

    crearElemento: ({ tipo, codigo = '', nombre = '', descripcion = '', capaC3 = '', estado = 'Propuesto' }) =>
      crear('elementos', tipo, id => ({ id, tipo, codigo, nombre, descripcion, capaC3, estado, rev: 1 })),

    /* forzar: guarda aunque el rev esté desfasado («Aplicar mi versión»). */
    async guardarElemento(el, { forzar = false } = {}) {
      const previo = M.elementos.get(el.id);
      if (!forzar && desfasado(el, previo)) { await conflictoDesfase('elementos', el, previo); throw new Error(MSG_CONFLICTO_ELEMENTO); }
      const rev = Math.max(previo?.rev || 0, el.rev || 0) + 1;
      const obj = { ...copia(el), rev };
      if (!await escribir('elementos', obj)) throw new Error(MSG_CONFLICTO_ELEMENTO);
      return copia(obj);
    },

    async crearRelacion({ tipo, de, a, descripcion = '' }) {
      const ed = M.elementos.get(de), ea = M.elementos.get(a);
      if (!ed || !ea) throw new Error('La relación apunta a un elemento que no existe');
      if (!relacionPermitida(tipo, ed.tipo, ea.tipo)) throw new Error(`Relación «${tipo}» no permitida entre ${ed.tipo} y ${ea.tipo}`);
      return crear('relaciones', 'REL', id => ({ id, tipo, de, a, descripcion }));
    },

    crearVista: ({ codigoNaf, nombre = '', proposito = '' }) =>
      crear('vistas', 'VIS', id => ({ id, codigoNaf, nombre, proposito, elementos: [], posiciones: {}, supuestos: '', estado: 'Propuesto', rev: 1 })),

    async guardarVista(v, { forzar = false } = {}) {
      const previo = M.vistas.get(v.id);
      if (!forzar && desfasado(v, previo)) { await conflictoDesfase('vistas', v, previo); throw new Error(MSG_CONFLICTO_VISTA); }
      const obj = await escribirVista(v);
      if (!obj) throw new Error(MSG_CONFLICTO_VISTA);
      return copia(obj);
    },

    /* «Aplicar mi versión» de un conflicto {k, mia}: relee la carpeta y guarda sobre la versión actual.
       Elemento: la mía entera. Vista: fusión con la actual (Ruling 14), nunca quita lo que añadió otro. */
    async aplicarMiVersion(c) {
      const [nombre, id] = String(c.k).split('/');
      if (!c.mia || !id || !['elementos', 'vistas'].includes(nombre)) throw new Error('No hay una versión propia que aplicar');
      await col.pollNow();
      if (nombre === 'elementos') return almacen.guardarElemento(c.mia, { forzar: true });
      const actual = M.vistas.get(id), f = fusionarVista(actual, c.mia, x => M.elementos.has(x));
      return almacen.guardarVista({ ...f, rev: actual ? actual.rev : f.rev }, { forzar: !actual });
    },

    /* Borra el elemento y sus relaciones, y lo quita de las vistas. Devuelve cuántas relaciones y vistas afectó. */
    async borrarElemento(id) {
      const usos = usosDe(M, id), parada = () => new Error('Borrado detenido: otro usuario cambió datos relacionados; revisa Conflictos y vuelve a intentarlo');
      for (const r of usos.relaciones) { if (!await borrarDoc('relaciones', r.id)) throw parada(); }
      for (const v of usos.vistas) {
        const nueva = { ...copia(v), elementos: v.elementos.filter(x => x !== id) };
        if (nueva.posiciones) delete nueva.posiciones[id];
        if (!await escribirVista(nueva)) throw parada();
      }
      if (!await borrarDoc('elementos', id)) throw parada();
      return { relaciones: usos.relaciones.length, vistas: usos.vistas.length };
    },

    async borrarRelacion(id) { if (!await borrarDoc('relaciones', id)) throw new Error('Otro usuario cambió esta relación; revisa Conflictos'); },
    async borrarVista(id) { if (!await borrarDoc('vistas', id)) throw new Error('Otro usuario cambió esta vista; revisa Conflictos'); },

    pollNow: () => col.pollNow(),
    estado: col.estado,
    parar() { parado = true; col.parar(); },
  };
  return almacen;
}
