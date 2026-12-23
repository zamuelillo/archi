/* =====================================================================
   Vértice · Arquitectura — paquete de diseño (sin DOM): los ficheros de texto del .zip, uno o más por vista elegida y los ICD
   y contratos que las tocan.
   ficherosPaquete(M, { vistas, notacion, proyecto, fecha, origen, requisitosDe }) → { ficheros: [{ ruta, texto }], avisos }
   El PDF (documento.pdf) y el .zip los pone app.js.
   ===================================================================== */
import { VISTAS } from './catalogo.js';
import { porVista } from './archimate.js';
import { exportarPlantuml } from './plantuml.js';
import { vistaMarkdown, acuerdoMarkdown, nombreFichero } from './exportar.js';
import { acuerdosDeVistas, resumen } from './acuerdos.js';

const sinTildes = s => String(s ?? '').normalize('NFD').replace(/\p{M}/gu, '');
const celda = s => String(s ?? '').replace(/\s+/g, ' ').trim().replace(/\\/g, '\\\\').replace(/\|/g, '\\|');

const seguro = (s, defecto) => nombreFichero(sinTildes(s).slice(0, 60), defecto).replace(/\.{2,}/g, '.');
/* Nombre sin repetir (Windows no distingue mayúsculas): los siguientes llevan _2, _3… */
function unico(base, usadas) {
  let c = base, n = 1; while (usadas.has(c.toLowerCase())) c = `${base}_${++n}`;
  usadas.add(c.toLowerCase());
  return c;
}

export function ficherosPaquete(M, { vistas, notacion = 'naf', proyecto = '', fecha = '', origen = '', requisitosDe = () => [] }) {
  const usadas = new Set(), avisos = new Set(), ficheros = [], filas = [];
  for (const v of vistas.map(id => M.vistas.get(id)).filter(Boolean).sort(porVista)) {
    const c = unico(`${nombreFichero(v.codigoNaf, 'X')}-${seguro(v.nombre, 'vista')}`, usadas), ruta = ext => `${c}/${c}.${ext}`;
    const puml = exportarPlantuml(M, { vistas: [v.id], notacion, proyecto, fecha, requisitosDe: id => requisitosDe(id).filter(Boolean).map(r => String(r).replace(/^req:/, '')) });
    puml.avisos.forEach(a => avisos.add(a));
    ficheros.push({ ruta: ruta('puml'), texto: puml.texto }, { ruta: ruta('md'), texto: vistaMarkdown(M, v.id, { requisitosDe }) });
    filas.push(`| ${celda(v.codigoNaf)} · ${celda(VISTAS[v.codigoNaf]?.nombre)} | ${celda(v.nombre)} | ${celda(v.estado)} | [Ficha](${ruta('md')}) | [PlantUML](${ruta('puml')}) |`);
  }
  const acuerdos = acuerdosDeVistas(M, vistas).map(id => {
    const { ac, icd, fila, componentes } = resumen(M, id, requisitosDe), dir = icd ? 'icd' : 'contratos', ruta = unico(`${dir}/${seguro(ac.referencia, dir)}`, usadas) + '.md';
    ficheros.push({ ruta, texto: acuerdoMarkdown(M, id, { requisitosDe }) });
    return `| ${celda(ac.referencia)} | ${celda(componentes.map(e => `${e.codigo || e.id} ${e.nombre}`).join(' / '))} | ${celda(fila.estado)} | [Ficha](${ruta}) |`;
  });
  const leeme = [`# Paquete de diseño — ${celda(proyecto) || 'proyecto'}`, '',
    `- **Fecha:** ${celda(fecha)}`, `- **Origen:** ${celda(origen)}`, `- **Notación de los PlantUML:** ${notacion === 'archimate' ? 'ArchiMate' : 'NAF'}`,
    '- **Documento con todas las vistas:** [documento.pdf](documento.pdf)', '',
    '| Vista | Nombre | Estado | Ficha | Diagrama |', '|---|---|---|---|---|', ...filas, '',
    ...(acuerdos.length ? ['| ICD o contrato | Componentes | Estado | Ficha |', '|---|---|---|---|', ...acuerdos, ''] : [])].join('\n');
  return { ficheros: [{ ruta: 'LEEME.md', texto: leeme }, ...ficheros], avisos: [...avisos] };
}
