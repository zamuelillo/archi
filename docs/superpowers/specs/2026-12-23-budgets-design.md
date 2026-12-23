# Presupuestos técnicos (Budgets): diseño

**Estado:** aprobado

## Por qué

- Un ASR fija un límite: latencia, disponibilidad, capacidad de enlace. Hoy nadie reparte ese límite entre equipos y enlaces, y el problema se ve al final, cuando ya no cabe.
- Es la cuarta fase del proceso ASR → ADR → SAD → ICD → Budgets.

## Qué se consigue

- Cada límite repartido en cuotas por equipo y enlace, con su estimación y su margen al día.
- Saber qué presupuestos repasar cuando cambia el requisito.
- Los límites superados quedan aceptados como riesgo por alguien, no escondidos.

## Qué queda fuera

- **SWaP** (masa, volumen, centro de gravedad, potencia y energía): lo reparte el Trader de Configuración, ver el apartado 9.
- Convertir unidades: todo va en la unidad del requisito.
- Calcular el camino de una latencia: las partidas se eligen a mano.
- Registro de riesgos completo, y bloquear aprobaciones por presupuesto: perfiles de rigor.
- Llevar la estimación a Requisitos (su campo «actual») o tomarla de V&V.
- Exportar presupuestos a Excel o ArchiMate, o importarlos.

## Enfoques

| | Qué es | Por qué sí o no |
|---|---|---|
| **A. Documento propio (elegido)** | Un presupuesto por límite de un ASR, con sus partidas | Sirve para cualquier magnitud y para enlaces |
| B. Atributos del elemento | Cada recurso lleva su masa, potencia… | No permite cuotas ni caminos |
| C. Solo Requisitos | El reparto SWaP entre requisitos padre e hijos | Solo SWaP, y no llega a equipos ni enlaces |

## 1. El presupuesto

**Guardado:** código `PTO-0001`, nombre, requisito, regla de cálculo, notas, partidas, revisión del requisito y límite con los que se repasó por última vez, riesgo aceptado, estado (Abierto o Retirado) e historial.

- **El límite se lee siempre de Requisitos:** su criterio numérico. Se usa el *objetivo*, no el aceptable ni el límite con tolerancia. Si está en unidades de masa, volumen, potencia o energía (g, kg, L, m³, W, Wh…), no se puede repartir aquí.
- Se crea desde un ASR propuesto o confirmado que tenga límite numérico.
- **Puede haber varios para el mismo límite.** Así se resuelven los modos: un presupuesto «Latencia, en misión» y otro «Latencia, en espera».

**Partida:** un recurso, software, plataforma o conexión física (sin repetir en el mismo presupuesto), cuota asignada, estimación actual y madurez.

## 2. El cálculo

**Previsto de una partida** = estimación con el crecimiento de su madurez, el que tenga configurado Requisitos (por defecto Estimado 20 %, Calculado 10 %, Medido 5 %). Suma si el límite es un máximo (≤) y resta si es un mínimo (≥). Sin estimación se cuenta la cuota.

| Regla | Total | Para |
|---|---|---|
| Suma | Suma de lo previsto | Latencia de un camino, capacidad de enlace |
| Producto | Multiplica las partidas, sin crecimiento | Disponibilidad. Con unidad «%», 99,5 cuenta como 0,995 |
| Peor caso | El mayor con ≤, el menor con ≥ | Temperatura, caudal de una cadena |

**Margen** = lo que falta para llegar al límite, en la unidad y en %. **Sin repartir** = límite menos la suma de cuotas, solo en la regla Suma con un máximo.

| Estado (se calcula) | Cuándo |
|---|---|
| Incompleto | Sin partidas, o alguna sin cuota ni estimación |
| Dentro | El total cumple el límite |
| Excedido | No lo cumple |
| Riesgo aceptado | No lo cumple, pero un Responsable ya aceptó ese total o uno peor |

Se guardan los números tal como se escriben, con coma o punto. No se admiten negativos.

## 3. Quién hace qué

- **Quien edita Arquitectura:** crea, cambia, retira y da por repasado. **No hay ciclo de aprobación:** las estimaciones cambian a menudo. El historial dice quién cambió qué valor.
- **Responsable de Arquitectura:** acepta el riesgo de un presupuesto excedido, con motivo, persona encargada y fecha de revisión. No puede ser quien lo editó por último.
- **La aceptación caduca sola** si el total empeora o cambia el límite. Si cambia el presupuesto mientras el Responsable lo lee, se detiene.

## 4. Propagación

- **Cambia el requisito, o deja de ser un ASR** → «Por revisar» sus presupuestos, y ninguno más, con el límite de antes y el de ahora. Con el ASR otra vez al día, quien edita Arquitectura marca «Repasado».
- **El límite desaparece del requisito** → «Por revisar», y el cálculo sigue con el último límite conocido.
- **Se sustituye un ADR** → la partida de un elemento «por revisar» lo indica, y deja de hacerlo cuando se revisa el elemento. No hay una segunda marca que quitar.
- **Un elemento retirado o borrado** sigue en su partida, señalado, y cuenta en el total hasta que alguien lo quite.
- Si no se han podido leer los Requisitos, se calcula con el último límite conocido, sale «sin comprobar» y no se puede crear, repasar ni aceptar un riesgo.

## 5. Avisos

Ninguno bloquea:

- Presupuesto excedido, incompleto o por revisar.
- Cuotas que suman más que el límite.
- Partida que supera su cuota, o cuyo elemento ya no está.
- Fecha de revisión de un riesgo aceptado ya pasada.
- «ASR sin ADR» **deja de salir** si el ASR tiene un presupuesto abierto con partidas.

## 6. Pantalla «Presupuestos»

Junto a «Decisiones». Lista con código, nombre, ASR, límite, previsto, margen y estado; debajo, la ficha:

```
PTO-0001 · Latencia de vídeo           [Dentro]
Límite ≤ 250 ms · PL-L0-001, rev 1 · Suma
Partida                 Cuota   Estimación  Madurez     Previsto
P3-1 Terminal SATCOM      60       45       Calculado     49,5
CNX-1 SATCOM JFHQ–LCC    150      130       Estimado     156    supera su cuota
```

- Un formulario crea y edita el presupuesto con todas sus partidas.
- **Ficha de cada elemento:** los presupuestos en los que tiene partida, con cuota y previsto.
- **Ficha del ASR:** sus presupuestos y, si tiene SWaP, su límite con la nota «se reparte en Configuración». **ICD y contratos:** las cuotas de sus componentes y conexiones; es informativo, no cuenta como cambio del ICD.

## 7. Salidas y ejemplo

- **Markdown** desde la ficha.
- **Paquete:** carpeta `presupuestos/` con los que tienen alguna partida en las vistas elegidas, y tabla en `LEEME.md`.
- **PDF:** anexo «Presupuestos», con las mismas reglas.
- **Líneas base: sí los congelan**, al revés que ICD y ADR. Aquellos guardan sus versiones aprobadas; un presupuesto cambia sin dejar versión, y sin foto no se sabría qué margen había en el hito. Se guarda el resultado ya calculado de los que tocan sus vistas, y sale en el PDF y en el paquete de esa línea base. Al comparar, se dicen los añadidos, los quitados y los que cambian de límite, previsto o estado.
- **Ejemplo:** uno dentro, uno excedido, uno con el riesgo aceptado y uno por revisar.

## 8. Datos

- Colección nueva, `arquitectura/vertice/presupuestos/`, un fichero por presupuesto. Un proyecto sin ella se abre igual.
- El identificador de un elemento borrado que tiene partida no se reutiliza.
- Conflictos entre dos usuarios, como en los ICD. «Aplicar mi versión» no arrastra una aceptación de riesgo.
- Las líneas base cerradas antes siguen siendo íntegras. Una nueva con presupuestos, abierta con una versión anterior de la aplicación, saldría como «ALTERADA».

## 9. SWaP: reparto entre módulos

| Módulo | Qué manda |
|---|---|
| **Requisitos** | El límite global, en el requisito con SWaP activado |
| **Configuración** (Trader, en Modular, sin activar) | El reparto por sistema y la negociación del margen |
| **Arquitectura** | Nada: enseñará la asignación y el margen de cada equipo, enlazado con su pieza (`cfg:…`) |

Pendiente para llevar a Modular al activar Configuración:

- El límite debe ir de Requisitos al Trader. Hoy la masa máxima, el volumen y lo eléctrico se escriben allí a mano, y su manual describe el camino contrario.
- Si el Trader no puede cumplirlo, pide un cambio del requisito; no lo cambia.
- Las unidades difieren: por defecto kg y L en Requisitos, g y m³ en Configuración.
