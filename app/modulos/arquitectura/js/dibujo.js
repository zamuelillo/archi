/* =====================================================================
   Vértice · Arquitectura — dibujo SVG de una vista (genera el elemento, sin estado propio).
   Todo texto del modelo entra con textContent: nunca se interpreta como HTML.
   ===================================================================== */
import { TIPOS, VISTAS, CAPAS_C3 } from './catalogo.js';
import { colocarVista } from './disposicion.js';
import { elementosDeVista, relacionesDeVista } from './modelo.js';
import { flujosPorNeedline } from './flujos.js';

const NS = 'http://www.w3.org/2000/svg';
const ANCHO_CAJA = 180, ALTO_CAJA = 64, MARGEN = 24, CAR_LINEA = 22, MAX_LINEAS = 2;   // 22 caracteres a 12,5 px caben en los 160 px útiles de la caja

/* Un color por fila NAF (nunca solo el color: cada tipo lleva además su letra). */
const COLOR_FILA = { C: '#2f7fd8', S: '#7a52c4', L: '#1f9a6a', P: '#d9822b', A: '#7a8794' };
/* Capas C3: color y sigla corta (la sigla identifica la capa aunque se confundan los tonos). */
const COLOR_CAPA = ['#8c6d3f', '#2f7fd8', '#1f9a6a', '#7a52c4', '#c2509a', '#d9822b', '#c0392b', '#4a7f8a'];
const SIGLA_CAPA = ['CTX', 'CAP', 'APP', 'COI', 'CES', 'COM', 'IA', 'SMC'];
const SIN_CAPA = { color: '#8a949e', sigla: '–' };
const AMBAR = '#e0a100';
/* Prefijo propio de cada dibujo: dos SVG en la misma página no comparten ids de recorte ni de punta de flecha. */
let dibujos = 0;

function el(nombre, atributos = {}, texto) {
  const e = document.createElementNS(NS, nombre);
  for (const [k, v] of Object.entries(atributos)) e.setAttribute(k, String(v));
  if (texto !== undefined) e.textContent = texto;
  return e;
}

/* Parte `texto` en líneas de ~`ancho` caracteres (máx. `max`); si no cabe, la última acaba en «…». */
export function cortarNombre(texto, ancho = CAR_LINEA, max = MAX_LINEAS) {
  const palabras = String(texto ?? '').split(/\s+/).filter(Boolean);
  const lineas = [];
  let actual = '', recortado = false;
  const cerrar = () => { if (actual) { lineas.push(actual); actual = ''; } };
  outer: for (let palabra of palabras) {
    while (palabra.length > ancho) {            // palabra más larga que la línea: se parte
      cerrar();
      lineas.push(palabra.slice(0, ancho)); palabra = palabra.slice(ancho);
      if (lineas.length >= max) { recortado = true; break outer; }
    }
    if (!palabra) continue;
    if (actual && (actual + ' ' + palabra).length > ancho) cerrar();
    if (lineas.length >= max) { recortado = true; break; }
    actual = actual ? actual + ' ' + palabra : palabra;
  }
  if (!recortado) cerrar();
  if (lineas.length > max) { lineas.length = max; recortado = true; }
  if (recortado && lineas.length) {
    const u = lineas.length - 1;
    lineas[u] = lineas[u].slice(0, ancho - 1).replace(/\s+$/, '') + '…';
  }
  return lineas;
}

function estiloElemento(e, colorPor) {
  const def = TIPOS[e.tipo];
  if (colorPor === 'capa') {
    const i = CAPAS_C3.indexOf(e.capaC3);
    return i < 0 ? SIN_CAPA : { color: COLOR_CAPA[i], sigla: SIGLA_CAPA[i] };
  }
  return { color: COLOR_FILA[def?.fila] || SIN_CAPA.color, sigla: def?.letra || '?' };
}

function dibujarCaja(e, caja, estilo, marca, prefijo) {
  const g = el('g', { 'data-id': e.id, class: 'caja', 'data-x': caja.x, 'data-y': caja.y, transform: `translate(${caja.x},${caja.y})`, tabindex: 0 });
  g.append(el('title', {}, `${e.codigo ? e.codigo + ' · ' : ''}${e.nombre || ''} (${TIPOS[e.tipo]?.nombre || e.tipo})`));
  const clip = el('clipPath', { id: prefijo + 'clip-' + String(e.id).replace(/[^A-Za-z0-9_-]/g, '_') });
  clip.append(el('rect', { x: 0, y: 0, width: caja.w - 6, height: caja.h }));
  g.append(clip);
  g.append(el('rect', { class: 'fondo', width: caja.w, height: caja.h, rx: 6, stroke: estilo.color }));
  g.append(el('rect', { class: 'banda', width: 5, height: caja.h, rx: 2, fill: estilo.color }));
  g.append(el('circle', { cx: 22, cy: 16, r: 10, fill: estilo.color }));
  g.append(el('text', { class: 'letra', x: 22, y: 20, 'text-anchor': 'middle' }, estilo.sigla));
  /* El código se recorta antes de la marca de requisitos (si la hay), que va en la esquina superior derecha. */
  const clipCod = el('clipPath', { id: clip.id + '-cod' });
  clipCod.append(el('rect', { x: 0, y: 0, width: caja.w - (marca ? 28 : 6), height: 28 }));
  g.append(clipCod);
  const gCod = el('g', { 'clip-path': `url(#${clipCod.id})` });
  gCod.append(el('text', { class: 'codigo', x: 38, y: 20 }, e.codigo || e.id));
  g.append(gCod);
  const gNombre = el('g', { 'clip-path': `url(#${clip.id})` });
  cortarNombre(e.nombre).forEach((linea, i) => gNombre.append(el('text', { class: 'nombre', x: 14, y: 40 + i * 14 }, linea)));
  g.append(gNombre);
  if (marca) {
    const aviso = marca.cambiado, sin = !aviso && !marca.requisitos;
    const color = aviso ? '#c0392b' : sin ? AMBAR : '#1f9a6a';
    const txt = aviso ? '!' : String(marca.requisitos || 0);
    const m = el('g', { class: 'marca' + (aviso ? ' cambiado' : sin ? ' sin' : ''), transform: `translate(${caja.w - 15},15)` });   // r 10: queda 5 px dentro del borde
    m.append(el('title', {}, aviso ? 'Algún requisito cambió desde la última revisión' : sin ? 'Sin requisitos trazados' : `${marca.requisitos} requisito(s) trazados`));
    m.append(el('circle', { r: 10, fill: color }));
    m.append(el('text', { class: 'marca-txt', y: 4, 'text-anchor': 'middle' }, txt));
    g.append(m);
  }
  return g;
}

/* Leyenda: solo lo que aparece en la vista. Devuelve el grupo y su alto. */
function leyenda(elementos, colorPor, ancho) {
  const g = el('g', { class: 'leyenda' });
  const items = [];
  if (colorPor === 'capa') {
    const usadas = new Set(elementos.map(e => CAPAS_C3.indexOf(e.capaC3)));
    [...usadas].sort((a, b) => a - b).forEach(i => items.push(i < 0 ? { ...SIN_CAPA, texto: 'Sin capa C3' } : { color: COLOR_CAPA[i], sigla: SIGLA_CAPA[i], texto: CAPAS_C3[i] }));
  } else {
    const vistos = new Set(elementos.map(e => e.tipo));
    for (const t of Object.keys(TIPOS)) if (vistos.has(t)) items.push({ color: COLOR_FILA[TIPOS[t].fila], sigla: TIPOS[t].letra, texto: `${TIPOS[t].nombre} (${TIPOS[t].nombreNaf})` });
  }
  let x = 0, y = 0;
  for (const it of items) {
    const w = 40 + it.texto.length * 6.4;
    if (x > 0 && x + w > ancho) { x = 0; y += 24; }
    const f = el('g', { transform: `translate(${x},${y})` });
    f.append(el('circle', { cx: 9, cy: 9, r: 9, fill: it.color }), el('text', { class: 'letra', x: 9, y: 13, 'text-anchor': 'middle' }, it.sigla), el('text', { class: 'leyenda-txt', x: 24, y: 13 }, it.texto));
    g.append(f); x += w;
  }
  return { g, alto: items.length ? y + 24 : 0 };
}

function trazado(puntos) { return puntos.map((p, i) => (i ? 'L' : 'M') + p.x + ' ' + p.y).join(' '); }

/* Aristas para disponer: en el árbol el padre es `de` (en L4, `contribuye` tiene la capacidad como padre). */
function aristasDisposicion(rels, def) {
  return rels.map(r => {
    if (r.tipo === 'contribuye' && def?.disposicion === 'arbol') return { id: r.id, de: r.a, a: r.de, jerarquia: true, real: r };
    return { id: r.id, de: r.de, a: r.a, jerarquia: r.tipo === 'descompone', real: r };
  });
}

/** Lo que necesitan colocarVista, disponer y recolocarSeleccion para una vista: { nodos, aristas, modo, posiciones }. */
export function entradaDisposicion(M, vistaId) {
  const vista = M.vistas.get(vistaId), def = vista && VISTAS[vista.codigoNaf];
  return {
    nodos: elementosDeVista(M, vistaId).map(e => ({ id: e.id })),
    aristas: aristasDisposicion(relacionesDeVista(M, vistaId), def).map(({ id, de, a, jerarquia }) => ({ id, de, a, jerarquia })),
    modo: def?.disposicion || 'arbol',
    posiciones: vista?.posiciones || {},
  };
}

/* dibujarVista(M, vistaId, { colorPor, marcas }) → SVGSVGElement */
export function dibujarVista(M, vistaId, { colorPor = 'tipo', marcas } = {}) {
  const vista = M.vistas.get(vistaId);
  const def = vista && VISTAS[vista.codigoNaf];
  const elementos = elementosDeVista(M, vistaId), rels = relacionesDeVista(M, vistaId);
  const aristas = aristasDisposicion(rels, def);
  const dis = colocarVista(entradaDisposicion(M, vistaId));

  const ley = leyenda(elementos, colorPor, Math.max(dis.ancho, 480));
  const ancho = Math.max(dis.ancho, 480) + 2 * MARGEN;
  const altoDibujo = dis.alto + MARGEN;
  const alto = altoDibujo + (ley.alto ? ley.alto + MARGEN : 0) + MARGEN;

  const prefijo = 'v' + (++dibujos) + '-';
  const svg = el('svg', { xmlns: NS, class: 'vista-svg', viewBox: `0 0 ${ancho} ${alto}`, role: 'img', 'aria-label': def ? `Vista ${vista.codigoNaf} ${def.nombre}` : 'Vista' });
  svg.append(el('defs', {}, undefined));
  const marcador = el('marker', { id: prefijo + 'flecha', viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 8, markerHeight: 8, orient: 'auto-start-reverse' });
  marcador.append(el('path', { d: 'M0 0 L10 5 L0 10 z', class: 'punta' }));
  svg.firstChild.append(marcador);
  if (!elementos.length) svg.append(el('text', { class: 'vacio', x: ancho / 2, y: 60, 'text-anchor': 'middle' }, 'La vista no tiene elementos todavía'));

  /* Las posiciones guardadas pueden ser negativas: el mundo se traslada para que todo quede dentro del viewBox. */
  const mundo = el('g', { class: 'mundo', transform: `translate(${MARGEN - dis.minX},${MARGEN - dis.minY})` });
  const gAristas = el('g', { class: 'aristas' }), gCajas = el('g', { class: 'cajas' });
  const trazaDe = new Map(aristas.map(a => [a.id, a.real]));
  const nFlujos = rels.some(r => r.tipo === 'intercambia') ? flujosPorNeedline(M) : new Map();
  for (const ar of dis.aristas) {
    const real = trazaDe.get(ar.id);
    /* La flecha va siempre en el sentido real de→a, aunque la disposición use otro padre. */
    const puntos = ar.de === real.de ? ar.puntos : [...ar.puntos].reverse();
    /* «descompone» es la línea del árbol (todo–parte), sin punta; el resto lleva flecha en el sentido de→a. */
    const p = el('path', { d: trazado(puntos), class: 'arista ' + real.tipo, ...(real.tipo === 'descompone' ? {} : { 'marker-end': `url(#${prefijo}flecha)` }), 'data-rel': real.id, 'data-de': real.de, 'data-a': real.a });
    p.append(el('title', {}, real.tipo + (real.descripcion ? ': ' + real.descripcion : '')));
    gAristas.append(p);
    /* En la L3, cada needline dice cuántos flujos de información lleva. */
    const n = real.tipo === 'intercambia' ? nFlujos.get(real.id) : 0;
    if (n) {
      const m = puntos[Math.floor((puntos.length - 1) / 2)], s = puntos[Math.floor((puntos.length - 1) / 2) + 1] || m;
      gAristas.append(el('text', { class: 'etiqueta-arista', x: (m.x + s.x) / 2, y: (m.y + s.y) / 2 - 4, 'text-anchor': 'middle', 'data-rel': real.id }, `${n} flujo${n === 1 ? '' : 's'}`));
    }
  }
  for (const e of elementos) {
    const caja = dis.nodos.get(e.id);
    if (caja) gCajas.append(dibujarCaja(e, caja, estiloElemento(e, colorPor), marcas?.get(e.id), prefijo));
  }
  mundo.append(gAristas, gCajas);
  svg.append(mundo);
  if (ley.alto) { ley.g.setAttribute('transform', `translate(${MARGEN},${altoDibujo + MARGEN})`); svg.append(ley.g); }
  return svg;
}
