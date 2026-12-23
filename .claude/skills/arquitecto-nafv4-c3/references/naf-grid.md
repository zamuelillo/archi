# Matriz NAFv4.1 (NAF Grid) — referencia rápida

Filas = Sujetos de interés. Columnas = Aspectos de interés. El código de cada vista es la letra de la fila más el número de la columna (`r` = Roadmap). Nombres del índice de «NAFv4.1 ArchiMate Implementation» (OTAN), que además trata tres vistas combinadas: C1-S1 Service to Capability Mapping, L2-L3 Logical Concept y L4-P4 Activity to Function Mapping.

| Aspecto → | 1 Taxonomy | 2 Structure | 3 Connectivity | 4 Processes | 5 States | 6 Sequences | 7 Information | 8 Constraints | r Roadmap |
|---|---|---|---|---|---|---|---|---|---|
| **C – Concepts** | C1 Capability Taxonomy | C2 Enterprise Vision | C3 Capability Dependencies | C4 Standard Processes | C5 Effects | — | C7 Performance Criteria | C8 Planning Constraints | Cr Capability Roadmap |
| **S – Service Specifications** | S1 Service Taxonomy | S2 Service Structure | S3 Service Interfaces | S4 Service Functions | S5 Service States | S6 Service Sequence | S7 Service Interface Parameters | S8 Service Constraints | Sr Service Roadmap |
| **L – Logical Specifications** | L1 Logical Taxonomy | L2 Logical Structure | L3 Logical Interactions | L4 Logical Activities | L5 Logical States | L6 Logical Sequence | L7 Information Model | L8 Logical Constraints | Lr Logical Roadmap |
| **P – Physical Resource Specifications** | P1 Resource Taxonomy | P2 Resource Structure | P3 Resource Interactions | P4 Resource Functions | P5 Resource States | P6 Resource Sequence | P7 Data Model | P8 Resource Constraints | Pr Resource Roadmap |
| **A – Architecture Foundation** | A1 Metadata Definitions | A2 Architecture Products | A3 Architecture Correspondence | A4 Architecture Methodology | A5 Architecture Status | A6 Architecture Versions | A7 Architecture Metadata | A8 Architecture Standards | Ar Architecture Roadmap |

## Qué vista usar para cada pregunta habitual

| Pregunta del usuario | Vista(s) |
|---|---|
| ¿Qué capacidades necesitamos y cómo se jerarquizan? | C1 |
| ¿Qué capacidad depende de cuál? | C3 |
| ¿Cuándo se entrega cada capacidad (fases)? | Cr |
| ¿Qué servicios existen y cómo se agrupan? | S1, S2 |
| ¿Qué interfaces expone un servicio? | S3, S7 |
| ¿Qué nodos operativos intervienen y qué información intercambian? | L1, L2, L3 |
| ¿Qué actividades operativas se realizan? | L4 |
| ¿En qué orden se intercambian los mensajes? | L6, S6, P6 |
| ¿Qué sistemas, plataformas y personal hay? | P1, P2 |
| ¿Cómo se conectan físicamente (redes, enlaces)? | P3 |
| ¿Qué estándares aplican? | A8 |
| Glosario y metadatos de la arquitectura | A1, A7 |

## Relaciones de trazabilidad clave

- **C1 → L4:** una actividad lógica contribuye a una capacidad.
- **L4 → S4/S1:** un servicio soporta una actividad lógica.
- **S1 → P1/P4:** un recurso físico implementa un servicio.
- **L3 → P3:** un intercambio de información lógico se realiza sobre una conexión física.
