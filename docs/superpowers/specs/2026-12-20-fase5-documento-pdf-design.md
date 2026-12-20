# Fase 5.4 · Documento de arquitectura en PDF — diseño

Fase 5 = cuatro piezas: 1) importar Excel, 2) flujos L3/P3, 3) líneas base (hechas), 4) **documento de arquitectura (este)**.

## Para qué

Entregar al cliente o a una revisión un documento técnico con la arquitectura aprobada, generado desde la herramienta,
igual que hoy se exporta un Markdown. El usuario eligió un documento **técnico**: sin marca de clasificación ni tabla de
control de versiones.

- Objetivos: un PDF con portada, índice, una sección por vista aprobada (con su diagrama) y anexos; origen elegible: el
  estado actual o una línea base cerrada.
- No objetivos: Word; marca de clasificación; tabla de control; plantillas o logotipos; editar el texto antes de generar.
- Anti-objetivo: que el documento de una línea base mezcle contenido del estado actual.

## Enfoques

- **Elegido:** el generador de PDF y su plugin de tablas ya incluidos en `app/vendor/` (sin estrenar), cargados bajo
  demanda como el de Excel. Texto y tablas reales (se pueden buscar y copiar) y los diagramas como PNG del mismo dibujo.
- Descartados: imprimir una página HTML con el diálogo del navegador (resultado distinto en cada navegador, sin control
  de saltos ni pie); construir Word a mano (el usuario eligió PDF).

## Contenido

1. **Portada:** «Documento de arquitectura», nombre y código del proyecto, origen («Estado actual: vistas aprobadas» o
   «Línea base <nombre>, cerrada el <fecha> por <quién>, hash <primeros 12>»), fecha de generación y quién lo genera.
2. **Índice** con el número de página de cada vista y anexo.
3. **Una sección por vista aprobada** (o por vista de la línea base), en el orden C, S, L, P, A del Markdown:
   código y nombre NAF, nombre de la vista, propósito, **diagrama** ajustado al ancho (página nueva si no cabe), tabla de
   elementos (ID, nombre, tipo NAF, capa C3, descripción), trazabilidad de servicios y recursos (capa, actividad L4,
   capacidad C1, requisitos), supuestos y avisos de esos elementos.
4. **Anexos:** A) matriz de trazabilidad; B) catálogo de flujos L3 y su cobertura en P3; C) bloqueantes; D) solo con línea
   base: vistas que quedaron fuera.
5. **Pie** en todas las páginas salvo la portada: proyecto · origen · «Página N de M».

Todo sale del modelo elegido: con una línea base, del modelo congelado (`modeloDe`) y sus trazas; nada del actual.
Las fuentes estándar del PDF no tienen «→»; se escribe «->». Sin vistas aprobadas (estado actual) no se genera y se avisa.

## Interfaz

Botón «Documento PDF…» junto a «Exportar proyecto (Markdown)», para cualquiera que pueda abrir el módulo (es lectura).
Diálogo: origen = «Estado actual» o cada línea base cerrada (las alteradas no se ofrecen). Fichero
`arquitectura-<proyecto>[-<id línea base>].pdf`.

## Restricciones

Sin bibliotecas nuevas; solo `app/modulos/arquitectura/` y sus pruebas. En el artefacto no funcionará (como Excel: el
generador no se puede revisar entero para subirlo).

## Lo que queda al constructor

Tamaños de letra, márgenes y colores de las tablas (A4 vertical; diagramas anchos en una página apaisada si mejora).
