/* =====================================================================
   Vértice · Arquitectura — lienzo navegable: zoom con rueda, desplazar arrastrando el fondo,
   seleccionar con clic (Esc deselecciona) y «Ajustar».
   ===================================================================== */
const ZOOM_MIN = 0.2, ZOOM_MAX = 4, UMBRAL_ARRASTRE = 4;

/* montarLienzo(contenedor, svg, { alSeleccionar(id|null), estado }) → { ajustar, zoom, seleccionar, estado, destruir }
   `estado` (el devuelto por estado()) restaura zoom y desplazamiento solo si el dibujo mide lo mismo. */
export function montarLienzo(contenedor, svg, { alSeleccionar = () => {}, estado: previo } = {}) {
  contenedor.replaceChildren(svg);
  const [, , cw, ch] = svg.getAttribute('viewBox').split(' ').map(Number);
  const contenido = { w: cw, h: ch };
  let vb = { x: 0, y: 0, w: cw, h: ch }, base = { ...vb }, sel = null;

  const aplicar = () => svg.setAttribute('viewBox', `${vb.x} ${vb.y} ${vb.w} ${vb.h}`);
  const caja = () => contenedor.getBoundingClientRect();

  /* Encaja el contenido en el contenedor conservando la proporción de este (z = 1). */
  function ajustar() {
    const r = caja(), a = r.width && r.height ? r.width / r.height : contenido.w / contenido.h;
    let w = contenido.w, h = contenido.h;
    if (w / h < a) w = h * a; else h = w / a;
    base = { x: (contenido.w - w) / 2, y: (contenido.h - h) / 2, w, h };
    vb = { ...base }; aplicar();
  }
  const nivel = () => base.w / vb.w;
  function zoom(f, cx, cy) {
    const z = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, nivel() * f)), w = base.w / z, h = base.h / z;
    if (cx === undefined) { cx = vb.x + vb.w / 2; cy = vb.y + vb.h / 2; }
    /* El punto bajo el cursor (cx, cy) no se mueve. */
    vb = { x: cx - (cx - vb.x) * w / vb.w, y: cy - (cy - vb.y) * h / vb.h, w, h }; aplicar();
  }
  function deshacerSeleccion() { svg.querySelectorAll('g.sel').forEach(g => g.classList.remove('sel')); }
  function seleccionar(id) {
    deshacerSeleccion(); sel = null;
    if (id) { const g = [...svg.querySelectorAll('g[data-id]')].find(x => x.getAttribute('data-id') === id); if (g) { g.classList.add('sel'); sel = id; } }
    alSeleccionar(sel);
  }

  function puntoSvg(ev) {
    const r = caja();
    return { x: vb.x + (ev.clientX - r.left) / r.width * vb.w, y: vb.y + (ev.clientY - r.top) / r.height * vb.h };
  }
  svg.addEventListener('wheel', ev => { ev.preventDefault(); const p = puntoSvg(ev); zoom(ev.deltaY < 0 ? 1.15 : 1 / 1.15, p.x, p.y); }, { passive: false });

  let arrastre = null;
  svg.addEventListener('pointerdown', ev => {
    if (ev.button !== 0) return;
    arrastre = { x: ev.clientX, y: ev.clientY, vb: { ...vb }, mov: false };
  });
  svg.addEventListener('pointermove', ev => {
    if (!arrastre) return;
    const dx = ev.clientX - arrastre.x, dy = ev.clientY - arrastre.y;
    if (!arrastre.mov && Math.hypot(dx, dy) < UMBRAL_ARRASTRE) return;
    if (!arrastre.mov) { arrastre.mov = true; try { svg.setPointerCapture(ev.pointerId); } catch { } contenedor.classList.add('arrastrando'); }
    const r = caja();
    vb = { ...vb, x: arrastre.vb.x - dx * vb.w / r.width, y: arrastre.vb.y - dy * vb.h / r.height }; aplicar();
  });
  const soltar = () => { contenedor.classList.remove('arrastrando'); setTimeout(() => { arrastre = null; }, 0); };
  svg.addEventListener('pointerup', soltar);
  svg.addEventListener('pointercancel', soltar);
  svg.addEventListener('click', ev => {
    if (arrastre?.mov) return;
    const g = ev.target.closest('g[data-id]');
    seleccionar(g ? g.getAttribute('data-id') : null);
  });
  svg.addEventListener('keydown', ev => {
    if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches?.('g[data-id]')) { ev.preventDefault(); seleccionar(ev.target.getAttribute('data-id')); }
  });
  const alTeclado = ev => { if (ev.key === 'Escape' && sel) seleccionar(null); };
  document.addEventListener('keydown', alTeclado);

  const botones = document.createElement('div');
  botones.className = 'lienzo-botones';
  for (const [txt, titulo, f] of [['+', 'Acercar', () => zoom(1.25)], ['−', 'Alejar', () => zoom(1 / 1.25)], ['Ajustar', 'Ajustar la vista al lienzo', ajustar]]) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn sm'; b.textContent = txt; b.title = titulo; b.onclick = f; botones.append(b);
  }
  contenedor.append(botones);

  ajustar();
  if (previo && previo.w === cw && previo.h === ch) { base = { ...previo.base }; vb = { ...previo.vb }; aplicar(); }
  return { ajustar, zoom, seleccionar, estado: () => ({ w: cw, h: ch, base: { ...base }, vb: { ...vb } }), destruir: () => document.removeEventListener('keydown', alTeclado) };
}
