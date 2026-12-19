/* API pública de Arquitectura (Task 12 la reescribe). Por ahora solo cuenta lo guardado en la colección
   (arquitectura/vertice/{elementos,relaciones,vistas}); ya no hay documento único. Sin dependencias del DOM. */
import { carpetaDatos } from '../../../motor/modulos.js';

/* Número de ficheros JSON de una colección (0 si la carpeta aún no existe). */
export async function contar(io, P, coleccion) {
  try { return (await io.listar(carpetaDatos(P, 'arquitectura') + '/vertice/' + coleccion)).filter(e => !e.d && e.n.endsWith('.json')).length; }
  catch { return 0; }
}
export async function resumen(io, P) {
  const [elementos, relaciones, vistas] = await Promise.all(['elementos', 'relaciones', 'vistas'].map(c => contar(io, P, c)));
  return { elementos, relaciones, vistas };
}
