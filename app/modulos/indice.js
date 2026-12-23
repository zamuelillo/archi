// Generado por herramientas/indice-modulos.py a partir del modulo.json de cada carpeta de app/modulos. No editar a mano.
export const MODULOS = [
 {
  "formato": "vertice-modulo",
  "version": 3,
  "id": "requisitos",
  "nombre": "Requisitos",
  "descripcion": "Redactar, revisar y aprobar los requisitos del sistema.",
  "icono": "documento",
  "entrada": "index.html",
  "tecla": "1",
  "datos": "requisitos",
  "tarjeta": {
   "puntos": [
    "Redacción EARS, criterios y márgenes SWaP",
    "Árbol L0 → L1 → L2, derivación y diagrama",
    "Decisiones por rol en la carpeta compartida"
   ]
  },
  "exportaPaquete": true,
  "mensajes": {
   "peticion": {
    "nombre": "Petición de verificación",
    "para": "vv",
    "estilo": "pet"
   }
  },
  "trazas": {
   "prefijo": "req",
   "objetos": {
    "requisito": "Requisito (por su ID, p. ej. req:EPS-L1-001)",
    "sistema": "Sistema o subsistema: req:sis/<código>"
   }
  },
  "resumen": "requisitos/resumen.json",
  "marcadores": [
   "requisitos/requisitos.json",
   "requisitos.json"
  ],
  "paquete": {
   "incluir": [
    "requisitos/**"
   ],
   "excluir": [
    "**/*.lock",
    "**/copia-*",
    "**/prueba-concurrencia/**"
   ],
   "historial": [
    "requisitos/historial/**"
   ],
   "documentos": [
    "requisitos/requisitos.json"
   ]
  },
  "navegador": [
   "vertice-requisitos-local"
  ],
  "ganchos": "js/motor.js",
  "publico": "js/publico.js",
  "roles": {
   "admin": "admin",
   "resp": "autoridad",
   "tec": "autor",
   "rev": "validador"
  },
  "ayudaRoles": {
   "admin": "Sistemas, configuración, copias, migración y roles de Requisitos.",
   "resp": "Aprueba formalmente los requisitos, reabre los aprobados y cierra baselines.",
   "tec": "Crea, edita y propone requisitos y planes VV; responde a las solicitudes de V&V.",
   "rev": "Revisa, acepta o rechaza; valida las derivaciones y confirma el estado VV."
  },
  "registro": {
   "clave": "req",
   "siempre": true
  },
  "atienden": {
   "cambio": [
    "tec"
   ]
  },
  "demo": {
   "porCuenta": {
    "DEMO\\ana": [
     "admin",
     "tec",
     "rev"
    ],
    "DEMO\\luis": [
     "tec",
     "rev"
    ],
    "DEMO\\eva": [
     "resp"
    ]
   }
  }
 },
 {
  "formato": "vertice-modulo",
  "version": 3,
  "id": "arquitectura",
  "nombre": "Arquitectura",
  "descripcion": "Arquitectura NAFv4.1 y Taxonomía C3: capacidades, nodos, actividades, servicios y recursos, con vistas y trazas.",
  "icono": "cubo",
  "entrada": "index.html",
  "tecla": "2",
  "datos": "arquitectura",
  "tarjeta": {
   "puntos": [
    "Elementos de Arquitectura en la carpeta del proyecto",
    "Roles propios en el registro común",
    "Mensajes y trazas con los demás módulos"
   ]
  },
  "roles": {
   "admin": "admin",
   "resp": "resp",
   "tec": "tec",
   "rev": "rev"
  },
  "ayudaRoles": {
   "admin": "Configura Arquitectura y asigna sus roles.",
   "resp": "Aprueba y da la conformidad de Arquitectura.",
   "tec": "Crea y edita los elementos.",
   "rev": "Revisa los elementos."
  },
  "registro": {
   "clave": "arq",
   "siempre": false
  },
  "exportaPaquete": false,
  "mensajes": {},
  "atienden": {},
  "trazas": {
   "prefijo": "arq",
   "objetos": {
    "capacidad": "Capacidad, p. ej. arq:CAP-0001",
    "nodo": "Nodo lógico, p. ej. arq:NOD-0001",
    "actividad": "Actividad lógica, p. ej. arq:ACT-0001",
    "servicio": "Servicio, p. ej. arq:SRV-0001",
    "recurso": "Recurso, p. ej. arq:REC-0001",
    "flujo": "Flujo de información, p. ej. arq:INF-0001"
   }
  },
  "resumen": null,
  "marcadores": [
   "arquitectura/vertice/vistas"
  ],
  "paquete": {
   "incluir": [
    "arquitectura/**"
   ],
   "excluir": [
    "**/*.lock"
   ],
   "documentos": []
  },
  "navegador": [],
  "ganchos": "js/motor.js",
  "publico": "js/publico.js",
  "demo": {
   "porCuenta": {
    "DEMO\\ana": [
     "admin"
    ],
    "DEMO\\luis": [
     "tec"
    ],
    "DEMO\\eva": [
     "resp"
    ],
    "DEMO\\nferrer": [
     "rev"
    ]
   }
  }
 }
];
export default MODULOS;
