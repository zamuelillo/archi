/* =====================================================================
   Vértice · Arquitectura — pinta el documento de arquitectura (contenido de documento.js) con jsPDF y su plugin de
   tablas: portada, índice, una sección por vista con su diagrama y anexos, y pie con «Página N de M».
   imagenes: Map<vistaId, { png: Uint8Array, ancho, alto }> (píxeles del dibujo, para la proporción).
   ===================================================================== */
import { pdfTexto as T } from './documento.js';

const A4 = { w: 210, h: 297 }, MARGEN = 18, PIE = 12, ANCHO = A4.w - 2 * MARGEN;
const COLOR = [47, 95, 158];

export function pintarPdf(jsPDF, contenido, imagenes = new Map()) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  let y = MARGEN;
  const fondo = () => A4.h - MARGEN - PIE;
  const nueva = () => { doc.addPage(); y = MARGEN; };
  const texto = (s, { tam = 10, negrita = false, color = [29, 39, 51], antes = 0, despues = 2 } = {}) => {
    if (!String(s ?? '').trim()) return;
    doc.setFont('helvetica', negrita ? 'bold' : 'normal'); doc.setFontSize(tam); doc.setTextColor(...color);
    const alto = tam * 0.42;
    y += antes;
    for (const linea of doc.splitTextToSize(T(s), ANCHO)) { if (y + alto > fondo()) nueva(); doc.text(linea, MARGEN, y + alto); y += alto; }
    y += despues;
  };
  const tabla = (cabecera, filas) => {
    if (!filas.length) { texto('Ninguno.', { color: [91, 104, 118] }); return; }
    doc.autoTable({ startY: y, margin: { left: MARGEN, right: MARGEN, bottom: MARGEN + PIE }, head: [cabecera.map(T)], body: filas.map(f => f.map(T)),
      styles: { font: 'helvetica', fontSize: 8, cellPadding: 1.5, overflow: 'linebreak' }, headStyles: { fillColor: COLOR } });
    y = doc.lastAutoTable.finalY + 5;
  };

  /* Portada (sin pie ni número). */
  const P = contenido.portada;
  y = 90;
  texto(P.titulo, { tam: 26, negrita: true, color: COLOR, despues: 8 });
  texto(P.proyecto, { tam: 16, despues: 14 });
  texto(P.origen, { tam: 11, despues: 4 });
  texto(`Generado el ${P.fecha}${P.autor ? ' por ' + P.autor : ''}`, { tam: 10, color: [91, 104, 118] });

  /* Índice: página reservada; se rellena al final con los números ya conocidos.
     shortcut: el índice cabe en una página (~40 entradas); si un proyecto tiene más vistas, paginarlo. */
  nueva(); const paginaIndice = doc.getNumberOfPages(), entradas = [];
  const numero = () => doc.getNumberOfPages() - 1;

  for (const v of contenido.vistas) {
    nueva(); entradas.push([v.titulo, numero()]);
    texto(v.titulo, { tam: 15, negrita: true, color: COLOR, despues: 4 });
    texto('Propósito: ' + (v.proposito || '—'), { despues: 4 });
    const img = imagenes.get(v.id);
    if (img) {
      let w = ANCHO, h = w * img.alto / img.ancho;
      const max = fondo() - MARGEN;
      if (h > fondo() - y) { if (fondo() - y < 60) nueva(); if (h > fondo() - y) { h = Math.min(h, fondo() - y); w = h * img.ancho / img.alto; } }
      if (h > max) { h = max; w = h * img.ancho / img.alto; }
      doc.addImage(img.png, 'PNG', MARGEN + (ANCHO - w) / 2, y, w, h, undefined, 'FAST'); y += h + 5;
    }
    texto('Elementos', { tam: 11, negrita: true, antes: 2 });
    tabla(['ID', 'Nombre', 'Tipo NAF', 'Capa C3', 'Descripción'], v.elementos);
    if (v.trazabilidad.length) { texto('Trazabilidad', { tam: 11, negrita: true }); tabla(['Elemento (S/P)', 'Capa C3', 'Actividad (L4)', 'Capacidad (C1)', 'Requisitos'], v.trazabilidad); }
    texto('Supuestos y huecos', { tam: 11, negrita: true }); texto(v.supuestos || 'Ninguno.', { despues: 4 });
    if (v.avisos.length) { texto('Avisos', { tam: 11, negrita: true }); for (const a of v.avisos) texto('- ' + a); }
  }
  for (const a of contenido.anexos) {
    nueva(); entradas.push([a.titulo, numero()]);
    texto(a.titulo, { tam: 15, negrita: true, color: COLOR, despues: 4 });
    tabla(a.cabecera, a.filas);
  }

  doc.setPage(paginaIndice); y = MARGEN;
  texto('Índice', { tam: 15, negrita: true, color: COLOR, despues: 6 });
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(29, 39, 51);
  for (const [t, n] of entradas) {
    if (y > fondo()) break;
    doc.text(doc.splitTextToSize(T(t), ANCHO - 15)[0], MARGEN, y); doc.text(String(n), A4.w - MARGEN, y, { align: 'right' }); y += 6;
  }

  const total = doc.getNumberOfPages() - 1, pie = T(`${P.proyecto} · ${P.origen}`);
  for (let i = 2; i <= total + 1; i++) {
    doc.setPage(i); doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(91, 104, 118);
    doc.text(doc.splitTextToSize(pie, ANCHO - 35)[0], MARGEN, A4.h - MARGEN / 2);
    doc.text(T(`Página ${i - 1} de ${total}`), A4.w - MARGEN, A4.h - MARGEN / 2, { align: 'right' });
  }
  return doc;
}
