# Economía virtual de DLA Dash V10.1

## Colección de Aventuras

Dani (0) y Leo (1) conservan cada uno el original (0), los cinco diseños anteriores (1–5) y las cinco incorporaciones (6–10). Los identificadores se interpretan por personaje. Cada creación nueva se compra con monedas. Los lotes de fichas y el crédito de tickets anteriores siguen limitados a los diseños 1–5. Esta edición conserva intacto el reparto de las cajas.

| ID | Rareza | Dani | Leo | Monedas por diseño |
| --- | --- | --- | --- | ---: |
| 6 | Común | Aventurero | Marinerito | 15.000 |
| 7 | Rara | Pelotero | Chef | 35.000 |
| 8 | Épica | Corsario del Caribe | Hechicero | 75.000 |
| 9 | Legendaria | Samurai | Guardián de Hielo | 150.000 |
| 10 | Mítica | Dragón Imperial | Fénix | 300.000 |

Las diez incorporaciones cuestan en conjunto **1.150.000 monedas**. Comprar los veinte diseños exclusivamente con monedas cuesta **2.300.000**. Las cifras de canje y simulaciones de V10 que siguen se refieren únicamente al conjunto de diez diseños 1–5. La prueba `node integracion/pruebas-vestuario.cjs` comprueba el coste de las diez incorporaciones y la conservación del inventario.

## Estudio histórico de V10

**Recomendación para el ensayo local.** Conservar los precios del Taller V8 y los cinco pares de precios propuestos para el vestuario. Con el piloto medio ×20 se obtienen 263 monedas y 2,06 cajas por minuto de carrera. La compra de una mítica concreta requiere unas 19,0 horas de ahorro y su canje por fichas, unas 18,7 horas de media. La primera apariencia de cualquier rareza tarda unos 49 minutos de mediana combinando ambas vías y contando pausas.

Estas estimaciones corresponden a perfiles sintéticos de juego. La dificultad de la ruta, la habilidad, la elección de mejoras, la duración real de las pausas y el azar cambian los tiempos. Ningún plazo garantiza un desbloqueo.

## Diez apariencias de V10 con dos vías de adquisición

Dani y Leo conservan su original gratuito. Cada combinación de protagonista y diseño tiene su propio saldo. Por ejemplo, las fichas de Guajiro de Dani solo sirven para Guajiro de Dani. La moneda se puede gastar en cualquier diseño. La compra exige el precio íntegro en monedas o el precio íntegro en fichas. El atuendo solo cambia el aspecto.

| Rareza | Dani | Leo | Monedas | Fichas | Peso entre los lotes | Fichas por lote | Monedas por ficha repetida |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| Común | Guajiro | Guajiro | 15.000 | 5 | 33 % | 2 o 3 | 15 |
| Rara | Deportista | Explorador | 35.000 | 10 | 25 % | 2 o 3 | 20 |
| Épica | Aviador | Aviador | 75.000 | 15 | 17 % | 3 o 4 | 25 |
| Legendaria | Tropical | Tropical | 150.000 | 25 | 15 % | 3 o 4 | 35 |
| Mítica | Élite | Élite | 300.000 | 40 | 10 % | 4 o 5 | 45 |

**Cajas virtuales.** El 92 % entrega monedas. Los ocho importes equiprobables son 10, 15, 20, 25, 30, 35, 45 y 60. La mejora de caja añade un 12 % del importe de base por nivel y redondea cada premio. El valor esperado por caja contando esta rama es de 27,60 monedas en base y 44,16 al máximo.

El 8 % entrega un lote para una sola apariencia. Se elige la rareza según la tabla, luego el protagonista al 50 % y después uno de los dos tamaños del lote al 50 %. Abrir varias juntas aplica la misma regla a cada caja. El primer lote tarda 12,5 cajas en promedio. Queda una probabilidad del 12,4 % de seguir sin lote después de 25 aperturas.

| Diseño concreto de un protagonista | Probabilidad por caja | Fichas esperadas por 1.000 cajas | Cajas medias hasta reunir el precio |
| --- | ---: | ---: | ---: |
| Común | 1,32 % | 33,0 | 170,45 |
| Rara | 1,00 % | 25,0 | 431,25 |
| Épica | 0,68 % | 23,8 | 689,34 |
| Legendaria | 0,60 % | 21,0 | 1.250,65 |
| Mítica | 0,40 % | 18,0 | 2.312,50 |

La probabilidad de recibir un lote y el número medio de fichas por diseño disminuyen en cada escalón. Aumentar el tamaño de los lotes raros evita una espera excesiva. Con una ficha por lote y las mismas probabilidades, una mítica exigiría 10.000 cajas en promedio, unas 81 horas en ×20. Con los lotes elegidos se reduce a 2.312,5 cajas. Es posible ahorrar simultáneamente para comprar otro atuendo o mejorar el equipo.

El cálculo incluye sobrantes. Para reunir **k** fichas con lotes de tamaño **b** o **b + 1**, la espera en lotes es **E(k) = 1 + [E(k − b) + E(k − b − 1)] / 2**, con E(k) igual a cero para k ≤ 0. Se divide la espera por la probabilidad del diseño concreto. La prueba con un millón de aperturas virtuales produjo 80.396 lotes de fichas y 919.604 premios de monedas. Las probabilidades configuradas siguen siendo 8 % y 92 %.

## Rendimiento de pista y cajas

Los ritmos son cocientes de totales. Las columnas de pista excluyen las aperturas. El total suma a la pista el valor esperado de abrir todas las cajas sin duplicados. La última columna estima el aumento del ingreso total si el jugador ya tiene las diez apariencias y todas las fichas se convierten.

| Perfil y Taller | s/partida | Monedas pista/partida | Monedas pista/min | Cajas/partida | Cajas/min | Monedas totales/partida | Monedas totales/min | Extra por duplicados |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Inicial ×1, base | 29,9 | 75,6 | 151,7 | 0,86 | 1,72 | 99,3 | 199,2 | 5,42 % |
| Inicial ×1, máximo | 31,1 | 89,8 | 173,0 | 0,84 | 1,63 | 127,0 | 244,8 | 4,17 % |
| Medio ×20, base | 65,9 | 226,4 | 206,2 | 2,27 | 2,06 | 288,9 | 263,1 | 4,92 % |
| Medio ×20, máximo | 86,1 | 325,4 | 226,6 | 2,69 | 1,87 | 444,1 | 309,3 | 3,80 % |
| Medio ×30, base | 72,5 | 256,7 | 212,5 | 2,42 | 2,00 | 323,5 | 267,9 | 4,69 % |
| Medio ×30, máximo | 77,2 | 286,8 | 222,9 | 2,45 | 1,91 | 395,2 | 307,1 | 3,89 % |
| Avanzado ×57, base | 176,1 | 851,9 | 290,3 | 5,91 | 2,01 | 1.015,0 | 345,8 | 3,65 % |
| Avanzado ×57, máximo | 163,3 | 799,4 | 293,6 | 5,31 | 1,95 | 1.034,0 | 379,8 | 3,22 % |
| Avanzado ×97, base | 155,6 | 753,3 | 290,6 | 4,50 | 1,74 | 877,5 | 338,5 | 3,22 % |
| Avanzado ×97, máximo | 154,1 | 769,2 | 299,4 | 4,34 | 1,69 | 961,0 | 374,1 | 2,83 % |

Se incluyen [los 97 niveles de salida](../qa/v10/economia/niveles.tsv) con piloto medio fijo, Taller base y una carrera por territorio. Ese barrido permite comparar la dificultad con los mismos controles. La tabla anterior emplea 64 carreras por fila y adapta el piloto a cada etapa. Ambas muestras responden a preguntas distintas y sus medias pueden diferir.

El multiplicador afecta a la puntuación y al ritmo de salida. Las monedas dependen de los objetos recogidos y las cajas abiertas. Tres misiones permanentes elevan el multiplicador hasta ×97. El ritmo de ×30 con mejoras base sirve de referencia para la Copa. El piloto avanzado completó menos tiempo medio en ×57 con todas las mejoras. La entrada de la bici cambia el instante de las maniobras y los errores del piloto pueden acortar una partida.

## Tiempo hasta cada desbloqueo

Cada celda muestra **horas de carrera para comprar con monedas / horas esperadas para reunir las fichas** de un diseño concreto, desde saldo cero y abriendo todas las cajas. Se aplica el ritmo medio del perfil sin otras compras, conversiones ni pausas. Para las monedas se divide el precio por el ingreso medio. Para las fichas se divide el número esperado de cajas por el ritmo de recogida.

| Perfil | Común | Rara | Épica | Legendaria | Mítica |
| --- | ---: | ---: | ---: | ---: | ---: |
| Inicial ×1 | 1,25 / 1,65 | 2,93 / 4,17 | 6,27 / 6,67 | 12,55 / 12,09 | 25,10 / 22,36 |
| Medio ×20 | 0,95 / 1,38 | 2,22 / 3,48 | 4,75 / 5,57 | 9,50 / 10,10 | 19,00 / 18,68 |
| Medio ×30 | 0,93 / 1,42 | 2,18 / 3,58 | 4,67 / 5,73 | 9,33 / 10,40 | 18,67 / 19,22 |
| Avanzado ×57 | 0,72 / 1,41 | 1,69 / 3,57 | 3,61 / 5,71 | 7,23 / 10,36 | 14,46 / 19,15 |
| Avanzado ×97 | 0,74 / 1,64 | 1,72 / 4,14 | 3,69 / 6,62 | 7,39 / 12,01 | 14,77 / 22,21 |
| Avanzado ×97 con Taller máximo | 0,67 / 1,68 | 1,56 / 4,25 | 3,34 / 6,79 | 6,68 / 12,33 | 13,37 / 22,79 |

En ×97 con Taller máximo, una rara concreta por fichas requiere 2,73 veces el ahorro con monedas. Es la mayor diferencia de los perfiles evaluados. Comprar permite priorizar un diseño y apartar el azar. Quien dedica sus monedas al Taller sigue acumulando simultáneamente las diez colecciones de fichas. La ventaja de este segundo camino aparece sobre todo al buscar varias apariencias.

### Progreso de la colección de V10

Las diez apariencias cuestan **1.150.000 monedas** si se compran directamente, o **190 fichas** repartidas según el catálogo. Al ritmo medio ×20, ahorrar el importe íntegro exige 72,85 horas efectivas antes de conversiones. Los tiempos por fichas de los diez diseños no se suman, ya que se generan en paralelo.

Para estimar partidas completas se remuestrearon los 64 recorridos de cada fila de base, con cuatro segundos entre carreras, en 1.000 trayectorias por perfil. La vía mixta canjea primero las apariencias con fichas suficientes y compra después las más baratas que puede pagar, en orden de identificador y protagonista. Las otras metas de ahorro se calculan por separado, sin restar su coste del experimento de colección. El percentil 90 señala el tiempo que alcanzó o superó el 10 % más lento.

| Perfil | Primera apariencia mixta, mediana en min | Diez por fichas, mediana en h | Diez por ambas vías, mediana en h | Diez por ambas vías, p90 en h |
| --- | ---: | ---: | ---: | ---: |
| Inicial ×1 | 61,5 | 29,2 | 28,8 | 36,2 |
| Medio ×20 | 48,9 | 22,8 | 22,5 | 27,8 |
| Avanzado ×57 | 44,4 | 22,5 | 20,6 | 27,0 |
| Avanzado ×97 | 46,0 | 26,2 | 23,6 | 29,2 |

La dispersión importa. En el piloto medio, el 10 % más lento tardó unas 28 horas o más en reunir las fichas de Élite de Dani. Estos resultados mantienen constante el perfil de salida para aislar la economía. Un jugador real avanza entre niveles y puede guardar sus monedas para diseños más caros.

## Taller y coste del apodo

Se conservan seis ramas de cinco niveles. Cada una requiere 21.600 monedas y el Taller completo, 129.600. Los minutos de cada columna son **adicionales** al ahorrar al ritmo de base, sin pausas.

| Nivel del Taller | Precio | Inicial ×1 | Medio ×20 | Avanzado ×57 |
| --- | ---: | ---: | ---: | ---: |
| 1 | 400 | 2,0 | 1,5 | 1,2 |
| 2 | 1.200 | 6,0 | 4,6 | 3,5 |
| 3 | 3.000 | 15,1 | 11,4 | 8,7 |
| 4 | 6.000 | 30,1 | 22,8 | 17,4 |
| 5 | 11.000 | 55,2 | 41,8 | 31,8 |

| Mejora | Base | Aumento por nivel | Máximo |
| --- | ---: | ---: | ---: |
| Bicicleta | 20 s | 4 s | 40 s |
| Imán | 6 s y 8,21 unidades | 1,2 s y 0,95 | 12 s y 12,96 |
| Escudo | 5 s | 0,6 s | 8 s y una carga |
| Turbo | 2,6 s | 0,32 s | 4,2 s |
| Puntos dobles | 7 s | 1,6 s | 15 s |
| Caja | Importe base | 12 % del importe base | +60 % en premios de monedas |

La primera mejora llega en unos 2,7 minutos de mediana en ×1, contando las pausas y el cierre de partida. El ahorro para todas las ramas ocupa unas 10,84 horas efectivas en ×1, 8,21 en ×20 y 6,25 en ×57 si se conserva el ritmo de base. El Taller máximo elevó el ingreso por minuto un 22,9 %, 17,6 % y 9,8 % en esos perfiles.

**El primer apodo de una cuenta registrada es gratuito.** Los cambios voluntarios posteriores cuestan 50.000 monedas, el mismo importe que una común y una rara juntas o el 38,6 % del Taller entero. El perfil de invitado local conserva su apodo local. No se le atribuye este coste de cuenta.

| Ritmo | Minutos de carrera para 50.000 | Mediana simulada con pausas | Partidas equivalentes al ingreso medio |
| --- | ---: | ---: | ---: |
| Inicial ×1 | 251,0 | 284,9 | 503,3 |
| Medio ×20 | 190,0 | 202,4 | 173,1 |
| Avanzado ×57 | 144,6 | 149,9 | 49,3 |
| Avanzado ×97 | 147,7 | 153,4 | 57,0 |

El precio hace del cambio una decisión ocasional. En ×20 equivale a unas 3 horas y 10 minutos de carrera efectiva. Para quien empieza, pesa más que completar dos ramas del Taller. Conviene mantener visibles el coste y el saldo final antes de confirmar y conservar la vía de corrección administrativa para los casos de moderación.

## Migración, duplicados e inflación

- Se conservan los saldos de monedas, las cajas pendientes, los equipos, el historial y todas las apariencias adquiridas. El saldo de tickets anterior se mantiene en una sola cartera. La primera lectura añade los diez contadores de fichas. Leer el perfil repetidas veces conserva el mismo saldo.
- El canje de una apariencia sin fichas cuesta los mismos 1, 2, 3, 4 o 6 tickets antiguos que antes. Con progreso parcial se cobra solo el número entero mínimo de tickets necesario y se convierte el sobrante de fichas. Para una rara con 7 de 10 fichas, se puede gastar 1 ticket anterior, consumir 5 fichas y recuperar 40 monedas por las otras dos. El jugador confirma el importe. La vía de monedas nunca consume tickets anteriores.
- Las fichas que exceden la meta o corresponden a una apariencia adquirida se convierten de inmediato. Al comprar con monedas, el saldo de fichas de ese diseño se convierte una vez en la misma operación. Una compra de Guajiro con tres fichas exige 15.000 monedas disponibles y devuelve 45. Ni la mejora de caja ni los puntos dobles multiplican estos importes.
- La conversión máxima de todos los saldos retenidos al comprar las diez apariencias sería 6.650 monedas, el 0,58 % del coste de catálogo. Las fichas futuras siguen generando ingresos. Con todo adquirido, el valor esperado adicional es de **6,27 monedas por caja**, de 2,83 % a 5,42 % sobre el ingreso total según la tabla de perfiles. En la simulación mixta ×20 se convirtieron unas 10.746 monedas de media hasta completar el catálogo, incluyendo duplicados recibidos después de cada compra.
- Con Taller y colección completos en ×57 se obtendrían unas 23.521 monedas por hora de carrera. El saldo seguirá creciendo si no hay gastos. No se aplica caducidad. Para una revisión posterior conviene comparar mediana y percentil 90 de saldo libre y espera hasta la primera apariencia con datos de uso autorizados.

## Reproducción y alcance

Ejecutar desde la raíz con Node.js. Los archivos de resultados se escriben en `qa/v10/economia/`.

1. `node qa/v10/economia/pista.cjs` genera [los recorridos](../qa/v10/economia/pista.json) con el motor local a 120 pasos por segundo. Son 640 ejecuciones de perfiles y 1.552 del barrido. Se reutilizan semillas entre grupos para comparar resultados. Los pilotos inicial, medio y avanzado deciden cada 15, 10 y 8 pasos y omiten el 7,8 %, 2,7 % y 0,6 % de las filas. Conocen la ruta y alternan protagonistas y los 16 mapas. El corte de 330 s interrumpió 37 de los 640 recorridos de perfiles. Las medias de partida incluyen esos tramos y pueden infravalorar las carreras largas.
2. `node qa/v10/economia/simular.cjs` lee esos recorridos y calcula [el balance](../qa/v10/economia/balance.json) y [la tabla por nivel](../qa/v10/economia/niveles.tsv). Usa la semilla 16122026 para la muestra de cajas y suma a ella cien veces el nivel y el nivel de Taller para las trayectorias. El juego conserva su generador aleatorio propio.
3. `node qa/v10/economia/reglas.cjs` comprueba [las dos vías en los diez diseños](../qa/v10/economia/reglas.json), las 400 combinaciones del sorteo de fichas, 200 combinaciones de progreso y tickets anteriores, 390 intentos sin saldo, 30 casos de duplicados y 40 repeticiones de compra.
4. `node qa/v10/economia/movil.cjs` usa el lanzador local de Playwright y Edge en el entorno de desarrollo. El [informe de navegador](../qa/v10/economia/movil.json) cubre cinco tamaños, recarga, confirmación, cancelación, apertura, compra simultánea en dos pestañas y reversión por fallo de escritura. Véanse el [vestuario a 320 px](../qa/v10/economia/vestuario-320.jpg), la [confirmación con monedas](../qa/v10/economia/confirmar-monedas.jpg), el [canje](../qa/v10/economia/canje.jpg) y la [apertura con repetidas](../qa/v10/economia/fichas.jpg).

Cada operación local guarda saldo, propiedad, equipo e historial juntos. El historial de invitado conserva hasta 150 movimientos de apertura y adquisición. El almacenamiento del navegador es editable y carece de autoridad competitiva. La cuenta verificada usa las mismas [reglas virtuales](../src/economia.js) dentro de la transacción del servidor.

Estas cifras modelan las cajas exclusivamente virtuales. El [simulador del panel](PANEL.md) trata por separado la distribución del ensayo privado y supone actividad constante y sorteos independientes. Sus estimaciones de demanda antes de límites y las condiciones de reserva se explican en [Premios](PREMIOS.md). La simulación de este informe no abre campañas ni emite premios reales.
