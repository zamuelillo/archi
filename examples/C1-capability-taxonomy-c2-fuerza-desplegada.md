# Ejemplo de prueba — Fuerza Conjunta Desplegada

> Escenario ficticio para probar la skill `arquitecto-nafv4-c3`: un Cuartel General de Fuerza Conjunta (JFHQ) desplegado en una operación de respuesta a crisis.

## [Vista C1] Capability Taxonomy (Taxonomía de Capacidades)

**Propósito:** ¿Qué capacidades necesita la Fuerza Conjunta Desplegada para cumplir su misión y cómo se descomponen jerárquicamente? Es el punto de partida al que se trazarán las actividades lógicas (L4), los servicios (S1) y los recursos (P1).

**Celda NAF:** Concepts × Taxonomy (C1).

### Tabla de elementos

| ID | Nombre | Tipo NAF | Capa C3 | Descripción |
|---|---|---|---|---|
| C1-0 | Misión: Respuesta a Crisis Conjunta | Enterprise Goal | Operational Context | Ambición que justifica la taxonomía: desplegar y sostener una fuerza conjunta en un teatro de operaciones. |
| C1-1 | Mando y Control (Command and Control) | Capability | Operational Capabilities | Ejercer la autoridad y dirección sobre las fuerzas asignadas. |
| C1-1.1 | Planeamiento Operativo (Operational Planning) | Capability | Operational Capabilities | Elaborar, evaluar y difundir planes y órdenes de operaciones. |
| C1-1.2 | Mando y Control Conjunto (Joint C2) | Capability | Operational Capabilities | Dirigir y coordinar las operaciones de los componentes terrestre, marítimo y aéreo. |
| C1-1.3 | Conciencia Situacional (Situational Awareness) | Capability | Operational Capabilities | Mantener una imagen operativa común (COP) actualizada. |
| C1-2 | Inteligencia (Intelligence) | Capability | Operational Capabilities | Obtener, procesar y difundir inteligencia para la toma de decisiones. |
| C1-2.1 | Obtención ISR (ISR Collection) | Capability | Operational Capabilities | Dirigir los medios de inteligencia, vigilancia y reconocimiento. |
| C1-2.2 | Análisis y Fusión (Analysis and Fusion) | Capability | Operational Capabilities | Correlacionar fuentes y elaborar productos de inteligencia. |
| C1-3 | Sostenimiento (Sustainment) | Capability | Operational Capabilities | Mantener la fuerza operativa durante todo el despliegue. |
| C1-3.1 | Apoyo Logístico (Logistics Support) | Capability | Operational Capabilities | Abastecimiento, transporte y mantenimiento. |
| C1-3.2 | Apoyo Sanitario (Medical Support) | Capability | Operational Capabilities | Atención y evacuación sanitaria. |
| C1-4 | Consulta y Comunicaciones (Consultation and Communications) | Capability | Back-End Capabilities | Proporcionar los servicios CIS que habilitan las demás capacidades. |
| C1-4.1 | Conectividad Desplegable (Deployable Connectivity) | Capability | Back-End Capabilities (Communications Services) | Enlaces SATCOM, radio táctica y red desplegada del JFHQ. |
| C1-4.2 | Servicios Corporativos Comunes (Core Enterprise Services) | Capability | Back-End Capabilities (CES) | Mensajería, colaboración, identidad y servicios geoespaciales. |
| C1-4.3 | Seguridad CIS (Information Assurance) | Capability | Aspectos Transversales (IA) | Confidencialidad, integridad y disponibilidad de la información. |
| C1-4.4 | Gestión y Control de Servicios (SMC) | Capability | Aspectos Transversales (SMC) | Supervisar y gestionar los servicios CIS desplegados. |

### Diagrama

```mermaid
flowchart TB
  M["C1-0 Respuesta a Crisis Conjunta<br/>(Operational Context)"]

  M --> C2["C1-1 Mando y Control"]
  M --> INT["C1-2 Inteligencia"]
  M --> SUS["C1-3 Sostenimiento"]
  M --> CC["C1-4 Consulta y Comunicaciones"]

  C2 --> C11["C1-1.1 Planeamiento Operativo"]
  C2 --> C12["C1-1.2 Mando y Control Conjunto"]
  C2 --> C13["C1-1.3 Conciencia Situacional"]

  INT --> C21["C1-2.1 Obtención ISR"]
  INT --> C22["C1-2.2 Análisis y Fusión"]

  SUS --> C31["C1-3.1 Apoyo Logístico"]
  SUS --> C32["C1-3.2 Apoyo Sanitario"]

  CC --> C41["C1-4.1 Conectividad Desplegable"]
  CC --> C42["C1-4.2 Core Enterprise Services"]
  CC --> C43["C1-4.3 Seguridad CIS (IA)"]
  CC --> C44["C1-4.4 Gestión de Servicios (SMC)"]

  classDef ctx fill:#e8e8e8,stroke:#555
  classDef op fill:#dbe9f6,stroke:#2b5c8a
  classDef be fill:#e3f1de,stroke:#3d7a2e
  classDef tr fill:#fbe9d0,stroke:#a8681a
  class M ctx
  class C2,C11,C12,C13,INT,C21,C22,SUS,C31,C32 op
  class CC,C41,C42 be
  class C43,C44 tr
```

Leyenda: gris = Operational Context · azul = Operational Capabilities · verde = Back-End Capabilities · naranja = Aspectos Transversales.

### Trazabilidad

No aplica todavía: la vista C1 solo contiene capacidades, sin servicios ni recursos. La trazabilidad aparecerá cuando se elaboren L4 (Logical Activities), S1 (Service Taxonomy) y P1 (Resource Taxonomy), que referenciarán los IDs `C1-x.y` de esta tabla.

### Supuestos y huecos

**Supuestos**
- El nivel de mando es un JFHQ de nivel operacional, no táctico.
- Se usan tres niveles de descomposición; los niveles inferiores (p. ej. Fuegos, Protección de la Fuerza, CIMIC) quedan fuera para mantener el ejemplo acotado.
- C1-4 se modela como capacidad habilitadora para poder trazar después los servicios CIS a una capacidad.

**Información que falta del usuario**
- Taxonomía de capacidades de referencia que se debe seguir (p. ej. la NATO Capability Codes and Statements o una taxonomía nacional).
- Componentes que se integran (terrestre, marítimo, aéreo, ciber, espacio).
- Fases de la operación, necesarias para la Capability Roadmap (Cr).
- Dependencias entre capacidades, para elaborar la vista C3 Capability Dependencies.
