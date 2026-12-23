/* =====================================================================
   Vértice · Arquitectura — exportación de vistas a Markdown (puro), SVG y PNG (DOM solo al llamarlas).
   Todo texto del modelo se escapa: & < > como entidades (no llega HTML crudo), | y saltos de línea en las tablas,
   comillas y < > & en Mermaid, y la sintaxis de bloque (```, #, listas…) al principio de un párrafo propio.
   ===================================================================== */
import { tablasFlujos, CAB } from './flujos-ui.js';
import { TIPOS, RELACIONES, VISTAS } from './catalogo.js';
import { elementosDeVista, relacionesDeVista, cadena } from './modelo.js';
import { validar } from './validacion.js';
import { esExterno } from './catalogo.js';
import { resumen, basesDe, vigente } from './acuerdos.js';

const orden = new Intl.Collator('es', { numeric: true, sensitivity: 'base' });
const html = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const celda = s => html(s).replace(/\r?\n|\r/g, ' ').replace(/\\/g, '\\\\').replace(/\|/g, '\\|').trim() || '—';
const texto = s => html(s).replace(/\r?\n|\r/g, ' ').trim();
/* Texto que va solo en su línea: se neutraliza la sintaxis de bloque inicial (valla, título, cita, lista, regla). */
const parrafo = s => texto(s).replace(/^(\d+)([.)])/, '$1\\$2').replace(/^(`{3,}|~{3,}|#|[-*+_=])/, '\\$1');
const cod = e => e.codigo || e.id;

/* Base segura para un nombre de fichero: letras, dígitos, . _ -; nunca vacía. */
export function nombreFichero(base, defecto = 'proyecto') { return String(base ?? '').replace(/[^A-Za-z0-9._-]+/g, '_').replace(/^[_.]+|_+$/g, '') || defecto; }

/* Comillas → #quot; (Mermaid las entiende como entidad) y saltos de línea → espacio. */
export function escaparMermaid(s) { return String(s ?? '').replace(/&/g, '#amp;').replace(/</g, '#lt;').replace(/>/g, '#gt;').replace(/"/g, '#quot;').replace(/\r?\n|\r/g, ' '); }

/* «C1 Capability Taxonomy» → «Capability Taxonomy». */
const nombreNafSinCodigo = (def, codigo) => { const n = String(def.nombreNaf ?? ''); return codigo && n.startsWith(codigo + ' ') ? n.slice(codigo.length).trim() : n; };

export function vistaMarkdown(M, vistaId, { requisitosDe = () => [] } = {}) {
  const v = M.vistas.get(vistaId);
  if (!v) return '';
  const def = VISTAS[v.codigoNaf] || { nombre: v.nombre || v.codigoNaf, nombreNaf: v.codigoNaf, tipos: [] };
  const els = elementosDeVista(M, vistaId).slice().sort((a, b) => orden.compare(a.codigo || '', b.codigo || '') || orden.compare(a.id, b.id));
  const rels = relacionesDeVista(M, vistaId);
  const idx = new Map(els.map((e, i) => [e.id, i]));
  const L = [];
  L.push(`## [Vista ${texto(v.codigoNaf)}] ${texto(nombreNafSinCodigo(def, v.codigoNaf))} (${texto(def.nombre)})`, '');
  L.push(`**Propósito:** ${texto(v.proposito) || '—'}`, '');
  L.push('### Tabla de elementos', '');
  L.push('| ID | Nombre | Tipo NAF | Capa C3 | Descripción |', '|---|---|---|---|---|');
  for (const e of els) L.push(`| ${celda(cod(e))} | ${celda(e.nombre)} | ${celda(TIPOS[e.tipo]?.nombreNaf || e.tipo)} | ${celda(e.capaC3)} | ${celda(e.descripcion)} |`);
  L.push('', '### Diagrama', '', '```mermaid', 'flowchart TB');
  els.forEach((e, i) => L.push(`  n${i}["${escaparMermaid(cod(e) + ' ' + (e.nombre || ''))}"]`));
  for (const r of rels) L.push(`  n${idx.get(r.de)} -->|${escaparMermaid(RELACIONES[r.tipo]?.nombre || r.tipo)}| n${idx.get(r.a)}`);
  L.push('```', '');
  const sp = els.filter(e => ['S', 'P'].includes(TIPOS[e.tipo]?.fila));
  if (sp.length) {
    L.push('### Trazabilidad', '', '| Elemento (S/P) | Capa C3 | Actividad soportada (L4) | Capacidad (C1) | Requisitos |', '|---|---|---|---|---|');
    for (const e of sp) {
      const arriba = cadena(M, e.id).arriba.filter(x => x.estado !== 'Retirado');
      const lista = tipo => arriba.filter(x => x.tipo === tipo).map(cod).join(', ');
      const reqs = (requisitosDe(e.id) || []).filter(Boolean).map(r => String(r).replace(/^req:/, '')).join(', ');
      L.push(`| ${celda(cod(e) + ' ' + (e.nombre || ''))} | ${celda(e.capaC3)} | ${celda(lista('actividad'))} | ${celda(lista('capacidad'))} | ${celda(reqs)} |`);
    }
    L.push('');
  }
  L.push('### Supuestos y huecos', '', parrafo(v.supuestos) || 'Ninguno.', '');
  const ids = new Set(els.map(e => e.id));
  const avisos = validar(M, { requisitosDe }).filter(a => ids.has(a.elemento));
  if (avisos.length) { for (const a of avisos) L.push(`- ${texto(a.texto)}`); L.push(''); }
  return L.join('\n').replace(/\n+$/, '\n');
}

const FILAS = 'CSLPA';
export function proyectoMarkdown(M, opts = {}) {
  const vs = [...M.vistas.values()].filter(v => v.estado === 'Aprobado').sort((a, b) => {
    const fa = FILAS.indexOf((a.codigoNaf || '?')[0]), fb = FILAS.indexOf((b.codigoNaf || '?')[0]);
    return (fa < 0 ? 9 : fa) - (fb < 0 ? 9 : fb) || orden.compare(a.codigoNaf || '', b.codigoNaf || '') || orden.compare(a.id, b.id);
  });
  return [`# Arquitectura — ${texto(opts.proyecto) || 'proyecto'}\n`, ...vs.map(v => vistaMarkdown(M, v.id, opts)), flujosMarkdown(M)].filter(Boolean).join('\n');
}

/* Flujos de información del proyecto (todas las L3/P3): catálogo con atributos, cobertura y conexiones. Vacío si no hay flujos. */
function flujosMarkdown(M) {
  const T = tablasFlujos(M);
  if (!T.catalogo.length) return '';
  const tabla = (titulo, cab, filas) => [`### ${titulo}`, '', `| ${cab.join(' | ')} |`, `|${cab.map(() => '---').join('|')}|`, ...filas.map(f => `| ${f.celdas.map(celda).join(' | ')} |`), ''];
  return ['## Flujos de información', '', ...tabla('Catálogo L3', CAB.catalogo, T.catalogo), ...tabla('Cobertura L3 → P3', CAB.cobertura, T.cobertura),
    ...(T.impacto.length ? tabla('Conexiones físicas (impacto P3 → L3)', CAB.impacto, T.impacto) : [])].join('\n');
}

/* Ficha de un ICD o de un contrato: su contenido actual y, si no coincide con el aprobado, qué ha cambiado. */
export function acuerdoMarkdown(M, id, { requisitosDe = () => [] } = {}) {
  const R = resumen(M, id, requisitosDe); if (!R) return '';
  const { ac, icd, fila, contenido: c } = R, v = vigente(ac), nom = e => `${cod(e)} ${e.nombre}${esExterno(e) ? ' (externo)' : ''}`, L = [];
  const tabla = (titulo, cab, filas) => { if (filas.length) L.push(`## ${titulo}`, '', `| ${cab.join(' | ')} |`, `|${cab.map(() => '---').join('|')}|`, ...filas.map(f => `| ${f.join(' | ')} |`), ''); };
  const dato = (t, x) => { if (x) L.push(`- **${t}:** ${texto(x)}`); };
  L.push(`# ${texto(ac.referencia)}`, '');
  dato(icd ? 'Componente' : 'Entre', R.componentes.map(nom).join(' y ')); dato('Estado', fila.estado);
  R.componentes.forEach((e, i) => dato(icd ? 'Responsable' : 'Responsable de ' + texto(cod(e)), ac.responsables[i]));
  dato('Notas', ac.notas); dato('Condiciones acordadas', ac.condiciones); dato('Aceptado por el otro lado', ac.aceptacion?.por && [ac.aceptacion.por, ac.aceptacion.fecha].filter(Boolean).join(' · '));
  if (R.pendiente) L.push('- **Pendiente de aceptación** por el otro lado');
  if (v?.base) { const hoy = basesDe(M, ac); R.componentes.forEach(e => L.push(`- ${texto(`Se basa en ICD ${cod(e)}: ${v.base[e.id] || 'sin aprobar'}${hoy[e.id] !== v.base[e.id] ? `; vigente: ${hoy[e.id] || 'ninguno'}` : ''}`)}`)); }
  L.push('');
  if (R.cambios.length) L.push(`## Cambios desde v${v.n}`, '', 'Esta ficha recoge el contenido actual, que ya no coincide con el aprobado:', '', ...R.cambios.map(x => `- ${texto(x)}`), '');
  for (const g of c.grupos) tabla(g.titulo, ['Código', 'Nombre', 'Datos'], g.filas.map(f => [celda(f.cod), celda(f.nombre), Object.entries(f.campos).map(([k, x]) => celda(`${k}: ${x}`)).join('<br>') || '—']));
  if (icd) tabla('Quién usa cada interfaz', ['Interfaz', 'Conexión', 'Con', 'Contrato'], fila.interfaces.flatMap(({ interfaz: t, usos }) => usos.flatMap(u => u.con.map(e =>
    [celda(`${cod(t)} ${t.nombre}`), celda(cod(u.conexion)), celda(nom(e)), celda(R.contratos.get('CTR.' + [fila.componente.id, e.id].sort().join('.')))]))));
  if (!c.requisitos) L.push('## Requisitos', '', 'No se han podido leer los requisitos.', '');
  else tabla('Requisitos', ['Elemento', 'Requisitos'], c.requisitos.map(r => [celda(r.cod), celda(r.refs.join(', '))]));
  tabla('Versiones aprobadas', ['Versión', 'Fecha', 'Aprobada por', 'Visto bueno'], [...ac.versiones].reverse().map(x => [`v${x.n}`, celda(String(x.ts).slice(0, 10)), celda(x.por), celda(x.vistoBueno?.por)]));
  return L.join('\n').replace(/\n+$/, '\n');
}

/* ---- SVG y PNG (necesitan DOM) ---- */
const ESTILO = `.caja .fondo{fill:#f1f4f8;stroke-width:1.5}
text{fill:#1d2733;font-family:system-ui,Segoe UI,Arial,sans-serif;font-size:12px}
text.letra{fill:#fff;font-weight:700;font-size:11px}
text.codigo{font-family:ui-monospace,Consolas,monospace;font-size:11px;fill:#5b6876}
text.nombre{font-size:12.5px}
text.vacio{fill:#5b6876;font-size:14px}
text.leyenda-txt{fill:#5b6876;font-size:11.5px}
.arista{fill:none;stroke:#5b6876;stroke-width:1.5}
.arista.depende,.arista.intercambia,.arista.conecta{stroke:#2f7fd8}
.etiqueta-arista{font:11px sans-serif;fill:#2f5f9e;paint-order:stroke;stroke:#fff;stroke-width:3px}
.arista.contribuye{stroke-dasharray:6 3}
.punta{fill:#5b6876}`;

/* Serializa un SVG de vista con fondo blanco, estilos incrustados y tamaño explícito. */
export function svgAutonomo(svg) {
  const c = svg.cloneNode(true);
  const [, , w, h] = c.getAttribute('viewBox').split(/\s+/).map(Number);
  c.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  c.setAttribute('width', w); c.setAttribute('height', h);
  c.removeAttribute('class');
  c.querySelectorAll('[tabindex]').forEach(n => n.removeAttribute('tabindex'));
  const NS = 'http://www.w3.org/2000/svg';
  const st = document.createElementNS(NS, 'style'); st.textContent = ESTILO;
  const fondo = document.createElementNS(NS, 'rect');
  for (const [k, v] of Object.entries({ width: w, height: h, fill: '#ffffff' })) fondo.setAttribute(k, v);
  c.insertBefore(fondo, c.firstChild); c.insertBefore(st, c.firstChild);
  return '<?xml version="1.0" encoding="UTF-8"?>\n' + new XMLSerializer().serializeToString(c);
}
export const svgABlob = svg => new Blob([svgAutonomo(svg)], { type: 'image/svg+xml;charset=utf-8' });

/* SVG → PNG a `escala`× mediante Image (URL blob:) y canvas. */
export function svgAPng(svg, escala = 2) {
  const c = svgABlob(svg), url = URL.createObjectURL(c);
  const [, , w, h] = svg.getAttribute('viewBox').split(/\s+/).map(Number);
  return new Promise((ok, no) => {
    const img = new Image();
    img.onload = () => {
      const cv = document.createElement('canvas'); cv.width = Math.round(w * escala); cv.height = Math.round(h * escala);
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      URL.revokeObjectURL(url);
      cv.toBlob(b => b ? ok(b) : no(new Error('No se pudo generar el PNG.')), 'image/png');
    };
    img.onerror = () => { URL.revokeObjectURL(url); no(new Error('No se pudo generar el PNG.')); };
    img.src = url;
  });
}
