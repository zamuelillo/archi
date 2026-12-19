// Disposición automática de vistas: en árbol y por capas. Módulo puro, sin DOM.
// Solo conoce ids, aristas y la marca `jerarquia`; no depende del motor.

const MEDIDA_POR_DEFECTO = { w: 180, h: 64, sepX: 40, sepY: 80 };

const porId = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

// Ruta ortogonal de 4 puntos: abajo-centro del origen → quiebro a media altura → arriba-centro del destino.
function rutear(aristas, cajas) {
  return aristas.map((ar) => {
    const o = cajas.get(ar.de);
    const d = cajas.get(ar.a);
    const x1 = o.x + o.w / 2;
    const y1 = o.y + o.h;
    const x2 = d.x + d.w / 2;
    const y2 = d.y;
    const medio = (y1 + y2) / 2;
    return {
      id: ar.id, de: ar.de, a: ar.a,
      puntos: [{ x: x1, y: y1 }, { x: x1, y: medio }, { x: x2, y: medio }, { x: x2, y: y2 }],
    };
  });
}

// Coloca los nodos sin ninguna arista en una fila final, ordenados por id.
function filaFinal(aislados, cajas, m, yFila) {
  const ids = [...aislados].sort(porId);
  ids.forEach((id, i) => {
    cajas.set(id, { x: i * (m.w + m.sepX), y: yFila, w: m.w, h: m.h });
  });
}

function disponerArbol(ids, validas, m) {
  // Padre = primer `de` por orden de aristas; una arista que cierre un ciclo no es jerárquica.
  const padre = new Map();
  for (const ar of validas) {
    if (!ar.jerarquia || ar.de === ar.a || padre.has(ar.a)) continue;
    let p = ar.de;
    let ciclo = false;
    while (p !== undefined) {
      if (p === ar.a) { ciclo = true; break; }
      p = padre.get(p);
    }
    if (!ciclo) padre.set(ar.a, ar.de);
  }
  const hijos = new Map(ids.map((id) => [id, []]));
  for (const [h, p] of padre) hijos.get(p).push(h);
  for (const l of hijos.values()) l.sort(porId);

  // Solo cuentan las aristas jerárquicas (sin bucles propios): lo demás va a la fila final.
  const conAristas = new Set();
  for (const ar of validas) if (ar.jerarquia && ar.de !== ar.a) { conAristas.add(ar.de); conAristas.add(ar.a); }
  const aislados = ids.filter((id) => !conAristas.has(id));
  const raices = ids.filter((id) => !padre.has(id) && conAristas.has(id)).sort(porId);

  const cajas = new Map();
  let cursor = 0;
  let maxProf = -1;
  const colocar = (id, prof) => {
    maxProf = Math.max(maxProf, prof);
    const hs = hijos.get(id);
    let cx;
    if (hs.length === 0) {
      cx = cursor + m.w / 2;
      cursor += m.w + m.sepX;
    } else {
      const xs = hs.map((h) => colocar(h, prof + 1));
      cx = (xs[0] + xs[xs.length - 1]) / 2;
    }
    cajas.set(id, { x: cx - m.w / 2, y: prof * (m.h + m.sepY), w: m.w, h: m.h });
    return cx;
  };
  for (const r of raices) colocar(r, 0);
  if (aislados.length) filaFinal(aislados, cajas, m, (maxProf + 1) * (m.h + m.sepY));
  return cajas;
}

function disponerCapas(ids, validas, m) {
  const conAristas = new Set();
  for (const ar of validas) { conAristas.add(ar.de); conAristas.add(ar.a); }
  const aislados = ids.filter((id) => !conAristas.has(id));
  const activos = ids.filter((id) => conAristas.has(id)).sort(porId);

  // Sucesores ordenados por id; se ignoran bucles propios.
  const suc = new Map(activos.map((id) => [id, new Set()]));
  for (const ar of validas) if (ar.de !== ar.a) suc.get(ar.de).add(ar.a);

  // DFS en orden de id: las aristas de retroceso se invierten.
  const estado = new Map(); // 1 = en pila, 2 = terminado
  const dir = new Map(activos.map((id) => [id, new Set()])); // DAG resultante
  const visitar = (u) => {
    estado.set(u, 1);
    for (const v of [...suc.get(u)].sort(porId)) {
      if (estado.get(v) === 1) dir.get(v).add(u);
      else {
        dir.get(u).add(v);
        if (!estado.has(v)) visitar(v);
      }
    }
    estado.set(u, 2);
  };
  for (const id of activos) if (!estado.has(id)) visitar(id);

  // Capa = camino más largo (orden topológico de Kahn con desempate por id).
  const entrantes = new Map(activos.map((id) => [id, 0]));
  for (const s of dir.values()) for (const v of s) entrantes.set(v, entrantes.get(v) + 1);
  const capa = new Map(activos.map((id) => [id, 0]));
  const listos = activos.filter((id) => entrantes.get(id) === 0);
  while (listos.length) {
    listos.sort(porId);
    const u = listos.shift();
    for (const v of [...dir.get(u)].sort(porId)) {
      capa.set(v, Math.max(capa.get(v), capa.get(u) + 1));
      entrantes.set(v, entrantes.get(v) - 1);
      if (entrantes.get(v) === 0) listos.push(v);
    }
  }
  const nCapas = activos.length ? Math.max(...capa.values()) + 1 : 0;
  const filas = Array.from({ length: nCapas }, () => []);
  for (const id of activos) filas[capa.get(id)].push(id);
  filas.forEach((f) => f.sort(porId));

  // Vecinos no dirigidos para el baricentro.
  const vec = new Map(activos.map((id) => [id, new Set()]));
  for (const [u, s] of dir) for (const v of s) { vec.get(u).add(v); vec.get(v).add(u); }
  const pos = new Map();
  const indexar = () => filas.forEach((f) => f.forEach((id, i) => pos.set(id, i)));
  indexar();
  const ordenar = (k, vecina) => {
    const bari = new Map();
    for (const id of filas[k]) {
      const xs = [...vec.get(id)].filter((v) => capa.get(v) === vecina).map((v) => pos.get(v));
      bari.set(id, xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : pos.get(id));
    }
    filas[k].sort((a, b) => bari.get(a) - bari.get(b) || pos.get(a) - pos.get(b) || porId(a, b));
    filas[k].forEach((id, i) => pos.set(id, i));
  };
  for (let pasada = 0; pasada < 4; pasada++) {
    if (pasada % 2 === 0) for (let k = 1; k < nCapas; k++) ordenar(k, k - 1);
    else for (let k = nCapas - 2; k >= 0; k--) ordenar(k, k + 1);
  }

  const cajas = new Map();
  filas.forEach((f, k) => f.forEach((id, i) => {
    cajas.set(id, { x: i * (m.w + m.sepX), y: k * (m.h + m.sepY), w: m.w, h: m.h });
  }));
  if (aislados.length) filaFinal(aislados, cajas, m, nCapas * (m.h + m.sepY));
  return cajas;
}

export function disponer({ nodos, aristas, modo, medida } = {}) {
  const m = { ...MEDIDA_POR_DEFECTO, ...(medida || {}) };
  const ids = [];
  const vistos = new Set();
  for (const n of nodos || []) if (!vistos.has(n.id)) { vistos.add(n.id); ids.push(n.id); }
  const validas = (aristas || []).filter((a) => vistos.has(a.de) && vistos.has(a.a));

  const cajas = modo === 'arbol' ? disponerArbol(ids, validas, m) : disponerCapas(ids, validas, m);

  let ancho = 0;
  let alto = 0;
  for (const c of cajas.values()) {
    ancho = Math.max(ancho, c.x + c.w);
    alto = Math.max(alto, c.y + c.h);
  }
  return { nodos: cajas, aristas: rutear(validas, cajas), ancho, alto };
}
