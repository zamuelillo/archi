/* =====================================================================
   Vértice · Arquitectura — formularios modales (elemento, relación, vista y confirmación).
   Cada función devuelve una promesa: el objeto rellenado, o null si se cancela. Todo texto entra escapado.
   ===================================================================== */
import { TIPOS, RELACIONES, VISTAS, CAPAS_C3, ESTADOS } from './catalogo.js';
import { relacionPermitida } from './modelo.js';

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const opciones = (pares, actual) => pares.map(([v, t]) => `<option value="${esc(v)}"${v === actual ? ' selected' : ''}>${esc(t)}</option>`).join('');
const nombreTipo = t => `${TIPOS[t].nombre} (${TIPOS[t].nombreNaf})`;

/* Diálogo genérico: html del cuerpo; alMontar(box, cerrar, ok) puede añadir comportamiento; `leer(box)` da el valor al aceptar
   (devuelve un texto de error para no cerrar). */
export function dialogo({ titulo, cuerpo, boton = 'Aceptar', peligro = false, leer = () => true, alMontar }) {
  return new Promise(res => {
    const fondo = document.createElement('div'); fondo.className = 'scrim';
    fondo.innerHTML = `<form class="modal" role="dialog" aria-modal="true" aria-label="${esc(titulo)}"><h2>${esc(titulo)}</h2>${cuerpo}
      <p class="note err" id="f-err" hidden></p>
      <div class="row" style="justify-content:flex-end"><button type="button" class="btn" id="f-cancelar">Cancelar</button><button type="submit" class="btn ${peligro ? 'danger' : 'primary'}" id="f-ok">${esc(boton)}</button></div></form>`;
    document.body.append(fondo);
    const form = fondo.querySelector('form');
    const fin = v => { fondo.remove(); document.removeEventListener('keydown', tecla); res(v); };
    const tecla = e => { if (e.key === 'Escape') fin(null); };
    document.addEventListener('keydown', tecla);
    fondo.addEventListener('mousedown', e => { if (e.target === fondo) fin(null); });
    form.querySelector('#f-cancelar').onclick = () => fin(null);
    form.onsubmit = e => {
      e.preventDefault();
      const v = leer(form);
      if (typeof v === 'string') { const m = form.querySelector('#f-err'); m.textContent = v; m.hidden = false; return; }
      fin(v);
    };
    alMontar && alMontar(form);
    form.querySelector('input,select,textarea')?.focus();
  });
}

/* formularioElemento(el|null, { tiposPermitidos }) → Promise<El|null>  (en alta, sin id ni rev). */
export function formularioElemento(el, { tiposPermitidos = Object.keys(TIPOS) } = {}) {
  const e = el || { tipo: tiposPermitidos[0], codigo: '', nombre: '', descripcion: '', capaC3: '', estado: 'Propuesto' };
  const tipos = el ? [e.tipo] : tiposPermitidos;
  return dialogo({
    titulo: el ? 'Editar elemento' : 'Nuevo elemento', boton: el ? 'Guardar' : 'Crear',
    cuerpo: `<label class="f"><span>Tipo</span><select class="inp" name="tipo"${el ? ' disabled' : ''}>${opciones(tipos.map(t => [t, nombreTipo(t)]), e.tipo)}</select></label>
      <label class="f"><span>Código</span><input class="inp" name="codigo" value="${esc(e.codigo)}" maxlength="40"></label>
      <label class="f"><span>Nombre</span><input class="inp" name="nombre" value="${esc(e.nombre)}" maxlength="200"></label>
      <label class="f"><span>Descripción</span><textarea class="inp" name="descripcion" rows="3">${esc(e.descripcion)}</textarea></label>
      <label class="f" id="f-capa"><span>Capa de la Taxonomía C3 (C3 Taxonomy)</span><select class="inp" name="capaC3"><option value="">Sin capa</option>${opciones(CAPAS_C3.map(c => [c, c]), e.capaC3)}</select></label>
      <label class="f"><span>Estado</span><select class="inp" name="estado">${opciones(ESTADOS.map(s => [s, s]), e.estado)}</select></label>`,
    alMontar: f => { const ver = () => { f.querySelector('#f-capa').hidden = !['S', 'P'].includes(TIPOS[f.tipo.value]?.fila); }; f.tipo.onchange = ver; ver(); },
    leer: f => {
      if (!f.nombre.value.trim()) return 'El nombre es obligatorio.';
      const capa = ['S', 'P'].includes(TIPOS[f.tipo.value].fila) ? f.capaC3.value : '';
      return { ...e, tipo: f.tipo.value, codigo: f.codigo.value.trim(), nombre: f.nombre.value.trim(), descripcion: f.descripcion.value, capaC3: capa, estado: f.estado.value };
    },
  });
}

/* Tipos de relación que admite `de` y destinos válidos en el modelo (siempre vía relacionPermitida). */
export function opcionesRelacion(M, de) {
  const out = [];
  for (const [tipo, def] of Object.entries(RELACIONES)) {
    const destinos = [...M.elementos.values()].filter(x => x.id !== de.id && relacionPermitida(tipo, de.tipo, x.tipo));
    if (destinos.length) out.push({ tipo, nombre: def.nombre, destinos });
  }
  return out;
}

/* formularioRelacion({ de, M }) → Promise<{tipo, de, a, descripcion}|null>. */
export function formularioRelacion({ de, M }) {
  const ops = opcionesRelacion(M, de);
  if (!ops.length) return dialogo({ titulo: 'Nueva relación', cuerpo: '<p class="muted">No hay elementos con los que este tipo pueda relacionarse.</p>', boton: 'Cerrar', leer: () => null });
  return dialogo({
    titulo: 'Nueva relación desde ' + (de.codigo || de.id), boton: 'Crear',
    cuerpo: `<label class="f"><span>Relación</span><select class="inp" name="tipo">${opciones(ops.map(o => [o.tipo, o.nombre]), ops[0].tipo)}</select></label>
      <label class="f"><span>Hacia</span><select class="inp" name="a"></select></label>
      <label class="f"><span>Descripción</span><input class="inp" name="descripcion" maxlength="200"></label>`,
    alMontar: f => {
      const llenar = () => { f.a.innerHTML = opciones(ops.find(o => o.tipo === f.tipo.value).destinos.map(x => [x.id, `${x.codigo ? x.codigo + ' · ' : ''}${x.nombre} (${TIPOS[x.tipo].nombre})`])); };
      f.tipo.onchange = llenar; llenar();
    },
    leer: f => ({ tipo: f.tipo.value, de: de.id, a: f.a.value, descripcion: f.descripcion.value.trim() }),
  });
}

/* formularioVista() → Promise<{codigoNaf, nombre, proposito}|null>. */
export function formularioVista() {
  const cods = Object.keys(VISTAS);
  return dialogo({
    titulo: 'Nueva vista', boton: 'Crear',
    cuerpo: `<label class="f"><span>Vista NAF</span><select class="inp" name="codigoNaf">${opciones(cods.map(c => [c, `${c} · ${VISTAS[c].nombre} (${VISTAS[c].nombreNaf})`]), cods[0])}</select></label>
      <label class="f"><span>Nombre</span><input class="inp" name="nombre" maxlength="200"></label>
      <label class="f"><span>Propósito</span><textarea class="inp" name="proposito" rows="3"></textarea></label>`,
    alMontar: f => { f.nombre.value = VISTAS[f.codigoNaf.value].nombre; f.codigoNaf.onchange = () => { f.nombre.value = VISTAS[f.codigoNaf.value].nombre; }; },
    leer: f => f.nombre.value.trim() ? { codigoNaf: f.codigoNaf.value, nombre: f.nombre.value.trim(), proposito: f.proposito.value } : 'El nombre es obligatorio.',
  });
}

/* confirmar(titulo, texto, { boton, peligro }) → Promise<boolean>. */
export const confirmar = (titulo, texto, { boton = 'Confirmar', peligro = false } = {}) =>
  dialogo({ titulo, cuerpo: `<p id="f-texto">${esc(texto)}</p>`, boton, peligro, leer: () => true }).then(v => v === true);

/* elegirRelacion(opciones [{tipo, nombre, de, a}], M) → Promise<opción|null>: cuando al unir dos cajas cabe más de una relación. */
export function elegirRelacion(opciones, M) {
  const nom = id => { const e = M.elementos.get(id); return e ? (e.codigo ? e.codigo + ' · ' : '') + e.nombre : id; };
  return dialogo({
    titulo: 'Elegir la relación', boton: 'Crear',
    cuerpo: `<label class="f"><span>Relación</span><select class="inp" name="opcion">${opciones.map((o, i) => `<option value="${i}">${esc(`${nom(o.de)} · ${o.nombre} · ${nom(o.a)}`)}</option>`).join('')}</select></label>`,
    leer: f => opciones[+f.opcion.value] || 'Elige una relación.',
  });
}

/* formularioAjustes(ajustes) → Promise<ajustes|null>. Solo el administrador; valen para todo el equipo. */
export function formularioAjustes(a) {
  return dialogo({
    titulo: 'Ajustes del módulo', boton: 'Guardar',
    cuerpo: `<p class="muted small">Se guardan en la carpeta del proyecto y valen para todo el equipo.</p>
      <label class="f chk"><input type="checkbox" name="exigirRequisitoEnServicios"${a.exigirRequisitoEnServicios ? ' checked' : ''}> <span>Exigir requisito también en servicios</span></label>
      <p class="muted small">Con esta casilla, Avisos muestra los servicios que no están trazados a ningún requisito (las capacidades se avisan siempre).</p>`,
    leer: f => ({ exigirRequisitoEnServicios: f.exigirRequisitoEnServicios.checked }),
  });
}
