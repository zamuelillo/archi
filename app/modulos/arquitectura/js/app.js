/* Arquitectura: página del módulo. Usa del motor el proyecto activo, la identidad y el registro de usuarios,
   y la interfaz común (cabecera, buscador y tutorial). El modelo vive en js/almacen.js. */
import * as PR from '../../../motor/proyecto.js';
import { montarCabecera } from '../../../motor/interfaz/cabecera.js';
import { abrirBuscador } from '../../../motor/interfaz/buscador.js';
import { crearTutorial } from '../../../motor/interfaz/tutorial.js';
import { crearBuzon } from '../../../motor/buzon.js';
import * as MEN from '../../../motor/mensajes.js';
import { abrirModelo } from './almacen.js';
import { VISTAS } from './catalogo.js';
import { dibujarVista } from './dibujo.js';
import { montarLienzo } from './lienzo.js';

const ID = 'arquitectura', NOMBRE = "Arquitectura";
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const toast = m => { const t = $('#toast'); t.textContent = m; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => t.hidden = true, 3500); };
const X = { io: null, ident: null, P: '', R: null, almacen: null, mensajes: [], vista: null, colorPor: 'tipo', lienzo: null, marcas: undefined, seleccion: null };
const INICIO = '../../inicio.html?elegir';
const IR_A = [{ titulo: 'Pantalla inicial', sub: 'Proyecto, usuario y módulos', href: INICIO }, { titulo: 'Usuarios y roles', sub: 'Registro de usuarios del proyecto', href: '../../usuarios.html?volver=modulos/' + ID + '/index.html' }];

const roles = () => PR.rolesEn(X.R, X.ident.cuenta, ID);
const modelo = () => X.almacen.modelo();
const vistasOrdenadas = () => [...modelo().vistas.values()].sort((a, b) => a.id < b.id ? -1 : 1);
const buscar = q => [...modelo().elementos.values()].filter(e => !q || `${e.id} ${e.codigo} ${e.nombre}`.toLowerCase().includes(q.toLowerCase()))
  .map(e => ({ id: e.id, titulo: `${e.codigo ? e.codigo + ' · ' : ''}${e.nombre}`, sub: e.id, abrir: () => { const v = vistasOrdenadas().find(x => (x.elementos || []).includes(e.id)); if (v && v.id !== X.vista) redibujar(v.id); X.lienzo?.seleccionar(e.id); } }));
let tutorial = null;
const ITINERARIOS = [{ id: 'basico', titulo: 'Primeros pasos', desc: 'La cabecera común, la vista y el lienzo.', pasos: [
  { t: 'Bienvenido a ' + NOMBRE, x: 'Este módulo dibuja las vistas NAFv4 del modelo de arquitectura guardado en la carpeta del proyecto.' },
  { t: 'Tus roles', x: 'Aquí ves tus roles en este módulo. Los asigna su administrador en la pantalla inicial.', sel: '#mis-roles' },
  { t: 'El lienzo', x: 'Rueda para acercar, arrastra el fondo para desplazar y haz clic en una caja para seleccionarla.', sel: '#lienzo' },
  { t: 'Buscar', x: 'Pulsa «Buscar» o Ctrl K para encontrar un elemento.', sel: '#vx-buscar' }] }];

async function iniciar() {
  X.io = await PR.abrirIo(PR.ESCRITORIO ? null : PR.identidadDemo()); X.ident = await PR.identidad(X.io); X.P = await PR.carpetaProyecto(X.io);
  if (!PR.ESCRITORIO) await PR.asegurarDemo(X.io, X.P);
  const cab = montarCabecera($('#cab'), { modulo: NOMBRE, perfil: INICIO,
    buscar: () => abrirBuscador({ placeholder: 'Buscar elementos de ' + NOMBRE + '…', buscar, irA: IR_A }),
    tutorial: () => (tutorial ||= crearTutorial({ modulo: NOMBRE, intro: 'Visitas guiadas por el módulo.', itinerarios: ITINERARIOS, clave: 'tutorial-' + ID })).abrirLista() });
  const buzon = crearBuzon({ perfil: ID, io: () => X.io, P: () => X.P, ident: () => X.ident, nombre: () => PR.nombreDe(X.R, X.ident.cuenta, X.ident.usuario), mensajes: () => X.mensajes, enlaces: () => [],
    conRol: () => roles().length > 0, recargar: cargar, toast, claseBoton: 'btn sm' });
  cab.ponerBuzon(buzon.boton);
  X.almacen = await abrirModelo(X.io, X.P, { quien: () => X.ident.cuenta, cliente: X.ident.equipo || '', alCambio: () => programar() });
  if (!PR.ESCRITORIO) window.__arq = { almacen: X.almacen, redibujar };      // solo para las pruebas
  X.vista = new URLSearchParams(location.search).get('vista');
  await cargar(); buzon.actualizar();
}
async function cargar() {
  X.R = await PR.leerRegistro(X.io, X.P).catch(() => null);
  X.mensajes = await MEN.leerMensajes(X.io, X.P).catch(() => []);
  pintar();
}

/* El almacén avisa de cada cambio; se agrupan en un solo redibujado. */
let pendiente = 0;
function programar() { if (pendiente || !$('#lienzo')) return; pendiente = requestAnimationFrame(() => { pendiente = 0; redibujar(); }); }

function pintar() {
  const rs = roles(), vs = vistasOrdenadas();
  $('#main').innerHTML = `<div class="barra-vista">
      <label class="f">Vista<select class="inp" id="sel-vista">${vs.map(v => `<option value="${esc(v.id)}">${esc((v.codigoNaf ? v.codigoNaf + ' · ' : '') + (v.nombre || VISTAS[v.codigoNaf]?.nombre || v.id))}</option>`).join('') || '<option value="">Sin vistas</option>'}</select></label>
      <label class="f">Colorear por<select class="inp" id="sel-color"><option value="tipo">Tipo</option><option value="capa">Capa C3</option></select></label>
      <div id="mis-roles">${rs.length ? rs.map(r => `<span class="rol">${esc(PR.nombreRol(X.R, ID, r))}</span>`).join('') : '<span class="muted small">Sin rol en este módulo: solo lectura.</span>'}</div>
    </div>
    <div id="lienzo" aria-label="Lienzo de la vista"></div>`;
  $('#sel-vista').onchange = e => redibujar(e.target.value);
  $('#sel-color').value = X.colorPor;
  $('#sel-color').onchange = e => { X.colorPor = e.target.value; redibujar(); };
  X.lienzo?.destruir(); X.lienzo = null; redibujar();
}

/* Dibuja la vista pedida (o la actual, o la primera). Si es la misma, conserva el zoom y la selección. */
function redibujar(vistaId) {
  if (!X.almacen || !$('#lienzo')) return;
  const vs = vistasOrdenadas(), mismo = !vistaId || vistaId === X.vista;
  if (vistaId) X.vista = vistaId;
  if (!modelo().vistas.has(X.vista)) X.vista = vs[0]?.id || null;
  const sel = $('#sel-vista'); if (sel) {
    const ops = vs.map(v => v.id).join('|');
    if (sel.dataset.ops !== ops) { sel.innerHTML = vs.map(v => `<option value="${esc(v.id)}">${esc((v.codigoNaf ? v.codigoNaf + ' · ' : '') + (v.nombre || VISTAS[v.codigoNaf]?.nombre || v.id))}</option>`).join('') || '<option value="">Sin vistas</option>'; sel.dataset.ops = ops; }
    sel.value = X.vista || '';
  }
  const cont = $('#lienzo'), estado = mismo && X.lienzo ? X.lienzo.estado() : undefined, previa = mismo ? X.seleccion : null;
  X.lienzo?.destruir();
  if (!X.vista) { cont.innerHTML = '<p class="muted" style="padding:16px">Todavía no hay vistas en este proyecto.</p>'; X.lienzo = null; return; }
  X.lienzo = montarLienzo(cont, dibujarVista(modelo(), X.vista, { colorPor: X.colorPor, marcas: X.marcas }), { estado, alSeleccionar: id => { X.seleccion = id; } });
  X.seleccion = null; if (previa) X.lienzo.seleccionar(previa);
}
iniciar().catch(e => { console.error(e); $('#main').innerHTML = `<div class="note err">No se pudo iniciar: ${esc(e.message)}</div>`; });
