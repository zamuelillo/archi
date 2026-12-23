/* =====================================================================
   Vértice · Arquitectura — catálogo NAFv4.1 + C3 (solo datos, sin DOM).
   Tipos de elemento, relaciones admitidas, capas C3, vistas y estados.
   ===================================================================== */

const t = (prefijo, nombre, nombreNaf, fila, trazable, letra) => ({ prefijo, nombre, nombreNaf, fila, trazable, letra });

export const TIPOS = {
  objetivo:    t('OBJ', 'Objetivo', 'Enterprise Goal', 'C', null, 'O'),
  capacidad:   t('CAP', 'Capacidad', 'Capability', 'C', 'capacidad', 'C'),
  fase:        t('FAS', 'Fase', 'Enterprise Phase', 'C', null, 'F'),
  servicio:    t('SRV', 'Servicio', 'Service', 'S', 'servicio', 'S'),
  interfaz:    t('SIF', 'Interfaz de servicio', 'Service Interface', 'S', null, 'I'),
  nodo:        t('NOD', 'Nodo', 'Node', 'L', 'nodo', 'N'),
  actividad:   t('ACT', 'Actividad', 'Logical Activity', 'L', 'actividad', 'A'),
  informacion: t('INF', 'Flujo de información', 'Information Exchange', 'L', 'flujo', 'X'),
  recurso:     t('REC', 'Recurso', 'Resource', 'P', 'recurso', 'R'),
  software:    t('SW', 'Software', 'Software', 'P', 'recurso', 'W'),
  plataforma:  t('PLT', 'Plataforma', 'Platform', 'P', 'recurso', 'P'),
  rol:         t('ROL', 'Rol / Personal', 'Role/Personnel', 'P', 'recurso', 'L'),
  conexion:    t('CNX', 'Conexión física', 'Physical Connection', 'P', 'recurso', 'K'),
  funcion:     t('FUN', 'Función de recurso', 'Resource Function', 'P', 'recurso', 'U'),
  estandar:    t('EST', 'Estándar', 'Standard', 'A', null, 'E'),
};

// Marcadores en `permitidas`: '=' (mismo tipo en ambos extremos) y '*' (cualquier tipo).
const rl = (nombre, permitidas) => ({ nombre, permitidas });
const PARES_REC = ['recurso', 'software', 'plataforma'];
const aPares = (de, a) => de.flatMap(d => a.map(x => [d, x]));

export const RELACIONES = {
  descompone: rl('descompone', [['=', '='], ['objetivo', 'capacidad']]),
  depende:    rl('depende de', [['capacidad', 'capacidad']]),
  contribuye: rl('contribuye a', [['actividad', 'capacidad']]),
  soporta:    rl('soporta', [['servicio', 'actividad']]),
  implementa: rl('implementa', aPares(PARES_REC, ['servicio'])),
  realiza:    rl('realiza', aPares([...PARES_REC, 'rol', 'funcion'], ['actividad'])),
  ejecuta:    rl('ejecuta', aPares([...PARES_REC, 'rol'], ['funcion'])),
  asigna:     rl('se asigna a', aPares(['nodo'], [...PARES_REC, 'rol'])),
  intercambia: rl('intercambia con', [['nodo', 'nodo']]),
  emite:      rl('emite', [['nodo', 'informacion']]),
  recibe:     rl('recibe', [['informacion', 'nodo']]),
  transporta: rl('transporta', [['conexion', 'informacion']]),
  /* Un enlace físico pasa siempre por su conexión: A → CNX → B (así la disposición en capas la pone entre los dos). */
  conecta:    rl('se conecta con', [...aPares(['recurso', 'plataforma'], ['conexion']), ...aPares(['conexion'], ['recurso', 'plataforma'])]),
  cumple:     rl('cumple', [['*', 'estandar']]),
};

export const CAPAS_C3 = [
  'Operational Context', 'Operational Capabilities', 'User Applications', 'COI Services',
  'Core Enterprise Services', 'Communications Services', 'Information Assurance', 'SMC',
];

const vt = (nombre, nombreNaf, tipos, relaciones, disposicion) => ({ nombre, nombreNaf, tipos, relaciones, disposicion });

export const VISTAS = {
  C1: vt('Taxonomía de Capacidades', 'C1 Capability Taxonomy', ['objetivo', 'capacidad'], ['descompone'], 'arbol'),
  C3: vt('Dependencias de Capacidades', 'C3 Capability Dependencies', ['capacidad'], ['depende'], 'capas'),
  L2: vt('Estructura Lógica', 'L2 Logical Structure', ['nodo'], ['intercambia'], 'capas'),
  L3: vt('Interacciones Lógicas', 'L3 Logical Interactions', ['nodo'], ['intercambia'], 'capas'),
  L4: vt('Actividades Lógicas', 'L4 Logical Activities', ['actividad', 'capacidad'], ['descompone', 'contribuye'], 'arbol'),
  'L4-P4': vt('Correspondencia de Actividades y Funciones', 'L4-P4 Activity to Function Mapping', ['actividad', 'funcion', ...PARES_REC, 'rol'], ['ejecuta', 'realiza', 'descompone'], 'capas'),
  S1: vt('Taxonomía de Servicios', 'S1 Service Taxonomy', ['servicio'], ['descompone'], 'arbol'),
  P1: vt('Taxonomía de Recursos', 'P1 Resource Taxonomy', ['recurso', 'software', 'plataforma', 'rol'], ['descompone'], 'arbol'),
  P2: vt('Estructura de Recursos', 'P2 Resource Structure', ['recurso', 'software', 'plataforma', 'rol'], ['descompone'], 'arbol'),
  P3: vt('Interacciones de Recursos', 'P3 Resource Interactions', ['recurso', 'plataforma', 'conexion', 'estandar'], ['conecta', 'cumple'], 'capas'),
};

export const ESTADOS = ['Propuesto', 'En revisión', 'Aprobado', 'Retirado'];

/* Atributos propios de algunos tipos (campo `atributos` del elemento). Con `valores`, lista cerrada: el primero es el valor por defecto. */
export const HORIZONTES = ['Actual', 'Objetivo', 'Actual y objetivo'];
export const CRITICIDADES = ['Baja', 'Media', 'Alta', 'Crítica'];
export const CLASIFICACIONES = ['SIN CLASIFICAR', 'DIFUSIÓN LIMITADA', 'CONFIDENCIAL', 'RESERVADO', 'SECRETO'];
export const SENTIDOS = ['unidireccional', 'bidireccional'];
export const HORIZONTE_DEFECTO = 'Actual y objetivo';
export const CAPAS_FUNCION = ['Tecnología', 'Aplicación', 'Negocio'];
const at = (clave, nombre, valores) => ({ clave, nombre, ...(valores ? { valores } : {}) });
const AMBITO = [at('ambito', 'Ámbito', ['Propio', 'Externo'])];
export const ATRIBUTOS = {
  informacion: [at('contenido', 'Información intercambiada'), at('sentido', 'Sentido', SENTIDOS), at('criticidad', 'Criticidad', CRITICIDADES),
    at('periodicidad', 'Periodicidad'), at('latencia', 'Latencia'), at('volumen', 'Volumen'), at('clasificacion', 'Clasificación', CLASIFICACIONES),
    at('escenario', 'Escenario de misión'), at('horizonte', 'Horizonte', HORIZONTES)],
  conexion: [at('medio', 'Medio'), at('capacidad', 'Capacidad'), at('horizonte', 'Horizonte', HORIZONTES)],
  /* Un protocolo es un tipo de norma (NAFv4.1); sin clase, norma. */
  estandar: [at('clase', 'Clase', ['Norma', 'Protocolo'])],
  funcion: [at('capaFuncion', 'Capa de la función', CAPAS_FUNCION)],
  nodo: AMBITO, recurso: AMBITO, software: AMBITO, plataforma: AMBITO, rol: AMBITO,
};
/* Fuera del sistema que se diseña: sus fronteras dan ICD. */
export const esExterno = e => e?.atributos?.ambito === 'Externo';

/* «se conecta con» directa entre dos recursos o plataformas (formato anterior a la fase 5.2): se lee, se avisa y se convierte. */
export const esEnlaceDirecto = (r, M) => r?.tipo === 'conecta' && ['recurso', 'plataforma'].includes(M.elementos.get(r.de)?.tipo) && ['recurso', 'plataforma'].includes(M.elementos.get(r.a)?.tipo);
