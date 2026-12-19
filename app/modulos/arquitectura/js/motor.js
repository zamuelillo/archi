/* Ganchos de Arquitectura para el motor (motor/modulos.js los llama por el manifiesto). Sin dependencias del DOM.
   La colección se crea al guardar el primer elemento: no hace falta preparar nada al crear el proyecto. */
import { resumen } from './publico.js';

export async function crear() { return null; }
export async function info(io, P) { const r = await resumen(io, P); return { hay: r.elementos + r.vistas > 0, ...r }; }
export async function sembrarDemo() { return false; }
export function comprobarPaquete(por, ficheros = []) {
  const n = ficheros.filter(f => f.ruta.startsWith('arquitectura/vertice/') && f.ruta.endsWith('.json')).length;
  return { problemas: [], texto: n ? `${n} ficheros de Arquitectura` : '' };
}
