/* Datos de demostración de Arquitectura (sin DOM): la C1 de examples/C1-capability-taxonomy-c2-fuerza-desplegada.md,
   una L4, una S1 y una P1 que se trazan a ella. Los textos son los del ejemplo, en español. */
import { abrirModelo } from './almacen.js';
import { crearTraza } from '../../../motor/enlaces.js';
import * as MOD from '../../../motor/modulos.js';

const OC = 'Operational Capabilities';
/* [código, nombre, descripción, capa C3, padre] — C1-0 es el objetivo; el resto, capacidades. */
export const C1 = [
  ['C1-0', 'Misión: Respuesta a Crisis Conjunta', 'Ambición que justifica la taxonomía: desplegar y sostener una fuerza conjunta en un teatro de operaciones.', 'Operational Context', null],
  ['C1-1', 'Mando y Control', 'Ejercer la autoridad y dirección sobre las fuerzas asignadas.', OC, 'C1-0'],
  ['C1-1.1', 'Planeamiento Operativo', 'Elaborar, evaluar y difundir planes y órdenes de operaciones.', OC, 'C1-1'],
  ['C1-1.2', 'Mando y Control Conjunto', 'Dirigir y coordinar las operaciones de los componentes terrestre, marítimo y aéreo.', OC, 'C1-1'],
  ['C1-1.3', 'Conciencia Situacional', 'Mantener una imagen operativa común (COP) actualizada.', OC, 'C1-1'],
  ['C1-2', 'Inteligencia', 'Obtener, procesar y difundir inteligencia para la toma de decisiones.', OC, 'C1-0'],
  ['C1-2.1', 'Obtención ISR', 'Dirigir los medios de inteligencia, vigilancia y reconocimiento.', OC, 'C1-2'],
  ['C1-2.2', 'Análisis y Fusión', 'Correlacionar fuentes y elaborar productos de inteligencia.', OC, 'C1-2'],
  ['C1-3', 'Sostenimiento', 'Mantener la fuerza operativa durante todo el despliegue.', OC, 'C1-0'],
  ['C1-3.1', 'Apoyo Logístico', 'Abastecimiento, transporte y mantenimiento.', OC, 'C1-3'],
  ['C1-3.2', 'Apoyo Sanitario', 'Atención y evacuación sanitaria.', OC, 'C1-3'],
  ['C1-4', 'Consulta y Comunicaciones', 'Proporcionar los servicios CIS que habilitan las demás capacidades.', '', 'C1-0'],
  ['C1-4.1', 'Conectividad Desplegable', 'Enlaces SATCOM, radio táctica y red desplegada del JFHQ.', 'Communications Services', 'C1-4'],
  ['C1-4.2', 'Servicios Corporativos Comunes', 'Mensajería, colaboración, identidad y servicios geoespaciales.', 'Core Enterprise Services', 'C1-4'],
  ['C1-4.3', 'Seguridad CIS', 'Confidencialidad, integridad y disponibilidad de la información.', 'Information Assurance', 'C1-4'],
  ['C1-4.4', 'Gestión y Control de Servicios', 'Supervisar y gestionar los servicios CIS desplegados.', 'SMC', 'C1-4'],
];
const ACTIVIDADES = [['Elaborar y difundir órdenes de operaciones', 'Redactar, aprobar y distribuir las órdenes a los componentes.'],
  ['Mantener la imagen operativa común', 'Fusionar y publicar la situación de las fuerzas propias y del entorno.'],
  ['Coordinar los componentes', 'Sincronizar la acción de los componentes terrestre, marítimo y aéreo.']];
const SERVICIOS = [['Mensajería CES', 'Core Enterprise Services', 'Mensajería formal e informal entre puestos de mando.'],
  ['COP COI Service', 'COI Services', 'Servicio de imagen operativa común para la comunidad de interés.'],
  ['Colaboración CES', 'Core Enterprise Services', 'Salas de colaboración, chat y compartición de documentos.']];
const RECURSOS = [['recurso', 'Pasarela de mensajería desplegable', 'Core Enterprise Services', 'Pasarela de mensajes del JFHQ.'],
  ['software', 'Aplicación COP del JFHQ', 'COI Services', 'Aplicación que construye y publica la imagen operativa común.'],
  ['software', 'Suite de colaboración táctica', 'Core Enterprise Services', 'Chat, salas y documentos compartidos.']];

export async function sembrarDemo(io, P, usuarios) {
  const cuenta = usuarios?.[0]?.cuenta || 'DEMO\\ana';
  const A = await abrirModelo(io, P, { quien: () => cuenta, cliente: 'NAVEGADOR', sondeoMs: 3600000 });
  let capacidad;
  try {
    if (A.modelo().vistas.size || A.modelo().elementos.size) return false;   // idempotente: ya hay datos (aunque sea una siembra a medias)
    const idDe = new Map();
    for (const [codigo, nombre, descripcion, capaC3, padre] of C1) {
      const e = await A.crearElemento({ tipo: padre ? 'capacidad' : 'objetivo', codigo, nombre, descripcion, capaC3 });
      idDe.set(codigo, e.id);
    }
    for (const [codigo, , , , padre] of C1) if (padre) await A.crearRelacion({ tipo: 'descompone', de: idDe.get(padre), a: idDe.get(codigo) });
    capacidad = idDe.get('C1-1.2');
    const acts = [], srvs = [], recs = [];
    for (const [nombre, descripcion] of ACTIVIDADES) acts.push((await A.crearElemento({ tipo: 'actividad', codigo: 'L4-' + (acts.length + 1), nombre, descripcion })).id);
    for (const [nombre, capaC3, descripcion] of SERVICIOS) srvs.push((await A.crearElemento({ tipo: 'servicio', codigo: 'S1-' + (srvs.length + 1), nombre, descripcion, capaC3 })).id);
    for (const [tipo, nombre, capaC3, descripcion] of RECURSOS) recs.push((await A.crearElemento({ tipo, codigo: 'P1-' + (recs.length + 1), nombre, descripcion, capaC3 })).id);
    for (const a of acts) await A.crearRelacion({ tipo: 'contribuye', de: a, a: capacidad });
    for (let i = 0; i < 3; i++) { await A.crearRelacion({ tipo: 'soporta', de: srvs[i], a: acts[i] }); await A.crearRelacion({ tipo: 'implementa', de: recs[i], a: srvs[i] }); }
    const vista = async (codigoNaf, elementos, proposito, supuestos) => {
      const v = await A.crearVista({ codigoNaf, proposito }); await A.guardarVista({ ...v, elementos, supuestos, porUltimo: cuenta });
    };
    await vista('C1', [...idDe.values()], '¿Qué capacidades necesita la Fuerza Conjunta Desplegada para cumplir su misión y cómo se descomponen? Es el punto de partida al que se trazan las actividades (L4), los servicios (S1) y los recursos (P1).',
      'El nivel de mando es un JFHQ de nivel operacional, no táctico. Se usan tres niveles de descomposición; Fuegos, Protección de la Fuerza y CIMIC quedan fuera para acotar el ejemplo. C1-4 es una capacidad habilitadora para poder trazar después los servicios CIS.');
    await vista('L4', [...acts, capacidad], '¿Qué actividades lógicas contribuyen a la capacidad Mando y Control Conjunto (C1-1.2)?',
      'Solo se modelan tres actividades de ejemplo; la lista completa saldría del análisis de procesos del JFHQ.');
    await vista('S1', srvs, '¿Qué servicios CIS soportan las actividades de Mando y Control Conjunto?',
      'Los servicios se clasifican según la capa C3 indicada en cada uno; cada servicio soporta una de las actividades de la L4.');
    await vista('P1', recs, '¿Qué recursos implementan esos servicios?', 'Los recursos son genéricos: aún no se ha elegido producto ni plataforma concretos.');
  } finally { A.parar(); }
  /* Traza de C1-1.2 al requisito EPS-L1-001, solo si Requisitos ya lo ha sembrado (con su versión actual). */
  try {
    const obj = (await MOD.llamar('objetosTrazables', io, P)).requisitos?.find(o => o.ref === 'req:EPS-L1-001');
    if (obj) await crearTraza(io, P, { de: 'arq:' + capacidad, a: obj.ref, por: usuarios?.[0]?.nombre || cuenta, cuenta, perfil: 'arquitectura', motivo: 'Demo', versiones: { [obj.ref]: obj.version } });
  } catch (e) { console.error('Traza de la demo de Arquitectura:', e); }
  return true;
}
