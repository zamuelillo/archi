/* =====================================================================
   Vértice · Arquitectura — paquete de diseño (sin DOM): los ficheros de texto del .zip, uno o más por vista elegida.
   ficherosPaquete(M, { vistas, notacion, proyecto, fecha, origen, requisitosDe }) → { ficheros: [{ ruta, texto }], avisos }
   El PDF (documento.pdf) y el .zip los pone app.js.
   ===================================================================== */
import { VISTAS } from './catalogo.js';
import { porVista } from './archimate.js';
import { exportarPlantuml } from './plantuml.js';
import { vistaMarkdown, nombreFichero } from './exportar.js';

const sinTildes = s => String(s ?? '').normalize('NFD').replace(/\p{M}/gu, '');
const celda = s => String(s ?? '').replace(/\s+/g, ' ').trim().replace(/\\/g, '\\\\').replace(/\|/g, '\\|');

/* Carpeta de una vista: «C1-Capacidades»; las repetidas (Windows no distingue mayúsculas) llevan _2, _3… */
function carpeta(v, usadas) {
  const base = `${nombreFichero(v.codigoNaf, 'X')}-${nombreFichero(sinTildes(v.nombre).slice(0, 60), 'vista').replace(/\.{2,}/g, '.')}`;
  let c = base, n = 1; while (usadas.has(c.toLowerCase())) c = `${base}_${++n}`;
  usadas.add(c.toLowerCase());
  return c;
}

export function ficherosPaquete(M, { vistas, notacion = 'naf', proyecto = '', fecha = '', origen = '', requisitosDe = () => [] }) {
  const usadas = new Set(), avisos = new Set(), ficheros = [], filas = [];
  for (const v of vistas.map(id => M.vistas.get(id)).filter(Boolean).sort(porVista)) {
    const c = carpeta(v, usadas), ruta = ext => `${c}/${c}.${ext}`;
    const puml = exportarPlantuml(M, { vistas: [v.id], notacion, proyecto, fecha, requisitosDe: id => requisitosDe(id).map(r => String(r).replace(/^req:/, '')) });
    puml.avisos.forEach(a => avisos.add(a));
    ficheros.push({ ruta: ruta('puml'), texto: puml.texto }, { ruta: ruta('md'), texto: vistaMarkdown(M, v.id, { requisitosDe }) });
    filas.push(`| ${celda(v.codigoNaf)} · ${celda(VISTAS[v.codigoNaf]?.nombre)} | ${celda(v.nombre)} | ${celda(v.estado)} | [Ficha](${ruta('md')}) | [PlantUML](${ruta('puml')}) |`);
  }
  const leeme = [`# Paquete de diseño — ${celda(proyecto) || 'proyecto'}`, '',
    `- **Fecha:** ${celda(fecha)}`, `- **Origen:** ${celda(origen)}`, `- **Notación de los PlantUML:** ${notacion === 'archimate' ? 'ArchiMate' : 'NAF'}`,
    '- **Documento con todas las vistas:** [documento.pdf](documento.pdf)', '',
    '| Vista | Nombre | Estado | Ficha | Diagrama |', '|---|---|---|---|---|', ...filas, ''].join('\n');
  return { ficheros: [{ ruta: 'LEEME.md', texto: leeme }, ...ficheros], avisos: [...avisos] };
}
