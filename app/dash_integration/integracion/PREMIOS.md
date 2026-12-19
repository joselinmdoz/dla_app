# Premios de DLA Dash V10

**Laboratorio privado. Los cupones son NO CANJEABLES y carecen de valor comercial.** La apertura requiere cajas de una carrera que el servidor haya validado. No hay compra de cajas ni conversión de saldo del juego en descuentos. El entorno estático solo entrega premios virtuales.

## Distribución de servidor v10.1

[distribucion.cjs](distribucion.cjs) es la fuente de los pesos y el catálogo para el [emisor](premios.cjs) y el [simulador](simulador.cjs). Ambos usan la misma tabla congelada. Ni el panel, ni la configuración de una campaña, ni la API del simulador admiten porcentajes de emisión o pesos de sustitución.

| Posición del sorteo, inclusive | Resultado | Producto de ensayo | Peso sobre 100.000 | Probabilidad |
|---|---|---|---:|---:|
| 0–91.798 | Monedas | — | 91.799 | 91,799 % |
| 91.799–99.798 | Fichas de un diseño y un personaje | — | 8.000 | 8,000 % |
| 99.799–99.848 | $5 · 12×12×12 | DLA-12 | 50 | 0,050 % |
| 99.849–99.898 | $5 · 14×14×14 | DLA-14 | 50 | 0,050 % |
| 99.899–99.948 | $5 · 16×16×16 | DLA-16 | 50 | 0,050 % |
| 99.949–99.998 | $5 · 18×18×18 | DLA-18 | 50 | 0,050 % |
| 99.999 | $10 · 15×15×15 | DLA-15 | 1 | 0,001 % |

La versión de distribución es independiente de la versión de la economía virtual. Cada caja usa una posición uniforme de `crypto.randomInt(100000)`. Primero se fija el resultado de esa posición y después se comprueba la disponibilidad. Si la categoría no está autorizada, se entregan monedas. No hay nuevos sorteos ni desplazamiento de franjas. Sin campaña elegible quedan un 92 % de monedas y un 8 % de fichas.

La [economía virtual](../src/economia.js) decide la cantidad de monedas y la mejora aplicable, o el personaje, diseño, lote y conversión de fichas sobrantes. [juego.cjs](juego.cjs) anota la recompensa y el saldo juntos. Las aperturas de un lote se calculan en orden usando el saldo actualizado por la caja anterior. Los tickets antiguos se conservan como crédito separado.

## Campañas privadas

`POST /api/admin/campaigns` devuelve la política de solo lectura, plantilla inactiva, campañas y revisiones. `POST /api/admin/configure` acepta exclusivamente los campos de la plantilla. No incluye `weights`, `policy` ni una modalidad de producción. Una revisión desactualizada falla con 409. Solo puede haber una revisión vigente activa de V10 entre todas las campañas.

- En cada posición de `products` se puede elegir el único par autorizado de identificador e importe, por ejemplo `{"id":"DLA-12","cents":500}` en la primera posición, o `null` si se desactiva esa categoría en `enabled`. La API verifica ambos valores y la posición. Para autorizar productos adicionales hace falta revisar el catálogo en código, preservar categorías y versiones históricas, actualizar sus pruebas y desplegar una nueva versión.
- Los límites son un presupuesto de 500 a 100.000 centavos ficticios, de 1 a 200 cupones por campaña, un máximo por persona hasta el de campaña y un límite de 0 a 200 por categoría. Activar una categoría exige al menos una unidad. Se reserva en el momento de emitir. Vencimientos, canjes y revocaciones siguen consumiendo límites en las revisiones siguientes.
- El inicio es inclusivo y el fin exclusivo, en milisegundos Unix. La campaña puede durar hasta 366 días. La vigencia del cupón tras la emisión es de 1 a 90 días de 24 horas. El multiplicador mínimo admite ×1 a ×97. El nombre admite 3 a 70 caracteres. Reglas, elegibilidad y condiciones admiten de 10 a 1.000 caracteres por campo.
- La revisión debe estar publicada y vigente cuando comienza la partida, cuando se verifica y cuando se abre la caja. El servidor exige una cuenta registrada y la autorización explícita del verificador. Invitados, retiradas, Copa y carreras cortas reciben solo premios virtuales. La vinculación posterior de un invitado no vuelve elegibles sus cajas anteriores.
- Una revisión nueva, pausa o final de campaña conserva los cupones emitidos y cierra la emisión desde cajas de la revisión anterior. El texto descriptivo no ejecuta condiciones de negocio adicionales. Si cambia un requisito de elegibilidad debe implementarse y verificarse en servidor.

## Datos e integridad

[servidor.cjs](servidor.cjs) resuelve sesión, identidad, rol y reloj. Exige origen y protección CSRF. Las escrituras se realizan con `BEGIN IMMEDIATE`, sin esperar E/S asíncrona dentro de la transacción. SQLite aplica las restricciones y disparadores de [premios.sql](premios.sql). Al fallar una operación se revierte su efecto. Una denegación se registra aparte sin volcar el cuerpo de la petición.

| Registro | Datos que se conservan |
|---|---|
| `prize_campaigns` | Revisión completa, actor, hora, catálogo asignado, límites, textos y versión de política. La vista `prize_current` conserva la revisión más reciente. |
| `prize_runs` | Partida validada, propietario y posible revisión elegible. Una fila aunque no haya cajas. |
| `prize_boxes` | UUID y ordinal por partida. Cada apertura almacena versión, posición sorteada, pesos efectivos, tipo y cantidad. Las fichas guardan personaje, diseño y conversión. Para cupones se congela producto, tamaño, centavos, nombre, reglas, elegibilidad, condiciones y días de vigencia. |
| `prize_coupons` | Código único con prefijo PRUEBA, titular interno, caja, categoría, importes, campaña, revisión, fechas y estado. El indicador de prueba es obligatorio. El canje añade empleado, fecha y referencia única. La revocación añade responsable, fecha y motivo. |
| `prize_confirmations` | Solo la huella de una autorización de consulta, ligada al cupón, empleado y sesión. Vida máxima de 120 segundos, acotada por el vencimiento del cupón. |
| `prize_audit` | Eventos, actor, hora y detalles. Los disparadores rechazan ediciones y borrados. Un operador con privilegios sobre el archivo podría cambiar el esquema. |

Al iniciar, `install(db)` se ejecuta después de las migraciones del juego. Si el libro anterior limitaba la cantidad a tres tickets, se reconstruye únicamente la tabla de cajas dentro de una transacción. Se conservan identificadores, orden e importes, se reconstruyen las condiciones de la revisión histórica y se etiqueta cada apertura antigua con `legacy`. No se inventa una posición de sorteo. Las cajas pendientes siguen disponibles. Las campañas con otra política se muestran pausadas hasta que se confirme una revisión V10. La migración comprueba las relaciones del libro antes de confirmar y reactiva las claves foráneas incluso al fallar. Usar una copia verificada y probar la restauración antes de migrar datos persistentes.

[fixture-premios.cjs](fixture-premios.cjs) inserta dos aperturas sintéticas auditadas en un laboratorio vacío tras validar las dos carreras de muestra. Deja un cupón disponible, otro canjeado y la campaña desactivada. El instalador no está expuesto como operación HTTP.

## Consulta y canje de ensayo

El jugador consulta únicamente su cartera. El QR representa el mismo código de 32 caracteres que admite la entrada manual. El servidor resuelve el identificador estable de cuenta a partir de la relación de identidad, incluso si el libro procede de una vinculación.

1. El empleado o administrador envía `POST /api/staff/query` con `code`. La respuesta contiene los datos de la emisión original y su estado. Consultar de nuevo desde la misma sesión sustituye la autorización previa. Una consulta nunca consume el cupón.
2. El empleado coteja titular, producto, fechas y condiciones contra la operación ficticia. En `POST /api/staff/redeem` presenta `ticket`, identificador estable `owner`, referencia ficticia única `reference` y `confirm` igual a `true`. El servidor normaliza la referencia en mayúsculas, vuelve a verificar la sesión, comprueba titular y vigencia y exige que el cupón siga disponible.
3. La confirmación, la referencia, la eliminación de autorizaciones pendientes y la auditoría comparten la transacción. Dos confirmaciones simultáneas solo pueden producir un canje. Ante una respuesta perdida, consultar otra vez el código. El administrador también puede revocar un cupón disponible con motivo de 5 a 200 caracteres.

La referencia de operación es una declaración del empleado. **El laboratorio no consulta un sistema de ventas DLA ni verifica una identidad física.** Cualquier uso comercial requeriría integración de esos controles, autorización de negocio, conciliación, custodia de códigos y revisión de seguridad y condiciones.

## Verificación reproducible

Desde la raíz, ejecutar `node integracion/pruebas-premios.cjs` y `node integracion/pruebas-panel.cjs` con Node 24 y el navegador de pruebas del proyecto. Los [resultados de SQLite](../qa/v10/premios/premios.json) cubren las 100.000 posiciones, stock y presupuesto, titulares, intervalos, estadísticas, reversión de transacciones y conexiones simultáneas. Solo el proceso de pruebas controla la posición del sorteo. La [guía del panel](PANEL.md) explica la comprobación de interfaz y los CSV.
