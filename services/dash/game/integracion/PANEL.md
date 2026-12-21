# Panel de recompensas de DLA Dash V10

**Laboratorio privado. Todos los cupones son NO CANJEABLES.** La confirmación cambia un registro de prueba de forma irreversible. No aplica descuentos a operaciones comerciales.

## Acceso

Abre [el laboratorio](http://127.0.0.1:8787/) desde el equipo que lo ejecuta. Usa la clave temporal de la consola. Dos pestañas normales comparten sesión. Para representar al jugador y al empleado a la vez, usa ventanas con perfiles independientes.

| Perfil de prueba | Acceso |
|---|---|
| Administrador | Resumen, Jugadores, Canjes, Cupones, Campañas, Simular, Auditoría, CSV y corrección de apodos |
| Empleado autorizado y Segundo empleado | Consulta de un código y confirmación de canje de prueba |
| Jugadores, invitados, usuarios sin permisos y visitantes sin sesión | Sin acceso al panel |

El servidor comprueba el rol en cada operación. El panel revisa la sesión al abrir, al recuperar la visibilidad y periódicamente. Se bloquea tras 15 minutos de inactividad. Si la sesión cambia o vence, oculta los datos y solicita identificación. Al terminar, cierra la sesión con conexión al servidor.

## Practicar el canje

1. Entra como **Cliente · cupón disponible**. Si aparece el formulario inicial, puedes elegir **Jugar sin apodo**. Abre **Premios** y localiza el cupón. Identifica el código, el QR, el producto y la referencia del titular. Puedes guardar una captura legible del QR con su margen blanco para ensayar sin cámara.
2. En una sesión independiente, entra como **Empleado autorizado**. En [Canjes](http://127.0.0.1:8787/panel/), activa la cámara o pulsa **Leer QR en una imagen**. También puedes introducir el código alfanumérico completo con el prefijo PRUEBA y pulsar **Consultar código**.
3. Comprueba el estado, titular, tamaño de la caja, producto, importe, fechas, reglas y condiciones frente a la operación simulada. Una lectura solo abre la consulta. No se puede confirmar un cupón vencido, revocado o ya utilizado.
4. Pulsa **Verificar operación**. Escribe el identificador de la cuenta que figure en la operación de ensayo y una referencia ficticia única de hasta 64 caracteres. La referencia empieza por letra o número y admite puntos, barras y guiones normales o bajos. Usa datos sintéticos. Marca la casilla tras comprobar la correspondencia y pulsa **Confirmar canje**.
5. Comprueba **Canjeado** en la cartera del cliente al actualizar. Vuelve a consultar el código. El perfil **Cliente · cupón canjeado** permite observar directamente ese estado.

La autorización de consulta está vinculada al operador y su sesión durante dos minutos como máximo. Una consulta nueva para el mismo cupón la sustituye. Al desconectar, el panel descarta la autorización. Si la conexión falla durante una confirmación, vuelve a consultar el estado y revisa la referencia antes de repetir nada. No hay canjes en cola. Ningún servicio de ventas externo valida la referencia ficticia.

## Campañas y catálogo

En **Campañas**, elige una campaña o pulsa **Nueva campaña**. Revisa inicio y fin locales, presupuesto ficticio en USD, topes total y por jugador, vigencia, mínimo de nivel, reglas, elegibilidad y condiciones. Solo se permite una simulación activa simultánea. Una revisión anterior al contrato V10 se muestra pausada hasta volver a guardarla.

En **Reparto de premios** se muestran las probabilidades de solo lectura y su versión. Cada categoría de cupón ofrece el producto y descuento de ensayo autorizados o **Sin asignar**. Dejarla sin producto desmarca su activación. También puedes pausar una categoría conservando el producto y definir el límite de unidades. El servidor rechaza otros productos, intercambios entre categorías, descuentos distintos y campos de probabilidad. Las posiciones de categorías no disponibles entregan monedas. Consulta el [catálogo y las reglas de emisión](PREMIOS.md).

Para guardar, revisa el estado **Simular emisiones** y pulsa **Revisar cambios**. Confirma la revisión solo después de comprobar los valores. Para pausar, desmarca esa casilla y guarda. Las cajas de una revisión sustituida quedan limitadas a premios virtuales. Cada cupón ya emitido conserva sus condiciones originales. En **Cupones**, abre **Revisar** e indica un motivo de 5 a 200 caracteres si necesitas revocar uno disponible. La revocación y el vencimiento conservan la reserva.

## Jugadores y apodos

En **Jugadores**, al final de la página, busca una cuenta por apodo o identificador. Se muestran hasta 50 resultados de cuentas con apodo. Pulsa **Revisar** y comprueba la cuenta y sus últimos cambios. Escribe la corrección y un motivo de 8 a 180 caracteres en una línea sin datos personales. Confirma el cambio. La operación se audita y conserva el saldo del jugador. Si el perfil cambia o está en carrera, vuelve a consultar la cuenta al terminar.

La corrección respeta las reglas de apodos, reservas, visibilidad y moderación. No modifica la provincia representada. La clasificación muestra el apodo actual en las marcas válidas del contrato vigente y excluye invitados, Copa, retiros y cuentas sin visibilidad.

## Estadísticas y CSV

Usa **Filtros** y **Aplicar**. El período incluye los dos días elegidos, en hora local. Cada exportación se genera en servidor con los mismos filtros. Los importes internos de cupones y presupuesto se expresan en centavos y las fechas en milisegundos Unix.

| Vista | Archivo de la API | Definición |
|---|---|---|
| Jugadores | `summary` | Altas según creación del perfil y tipo actual. Activos con al menos una partida validada. Partidas, retiros, Copa, cajas obtenidas y abiertas, economía virtual y totales de cupones. |
| Jugadores | `provinces`, `maps`, `heroes` | Jugadores distintos, partidas, metros, monedas de pista y cajas obtenidas por provincia representada, mapa y personaje. Una persona puede aparecer en varios grupos. |
| Jugadores | `skins` | Adquisiciones por diseño y personaje, compras con monedas, canjes con fichas, fichas recibidas y monedas por duplicados en cajas. Equipar de nuevo un diseño no cuenta como adquisición. Los recibos antiguos sin diseño se agrupan como históricos. El CSV añade `design` al final para distinguir las dos apariencias de cada rareza. |
| Resumen | `ranking`, `rewards` | Mejor marca ordinaria visible por provincia y detalle de aperturas con versión, tipo, cantidad, personaje, diseño y conversión cuando corresponda. |
| Cupones | `coupons` | Emisión y estado actual, campaña y revisión, producto, tamaño, importe y vigencia. |
| Auditoría | `audit` | Fecha del evento, responsable, operación y detalles internos. |

- Las altas y la economía usan solo el período. Las partidas, activos, clasificación y cajas obtenidas admiten campaña. Las aperturas, cupones y eventos asociados admiten también categoría y estado. En cupones se filtra por emisión. El saldo de presupuesto descuenta todas las emisiones de la campaña, incluso fuera del período.
- Las monedas generadas incluyen pista, cajas y conversiones de fichas al abrir cajas o adquirir diseños. Las gastadas se separan entre Taller, diseños y cambios de apodo. Si una compra devuelve monedas por fichas, se contabilizan el precio íntegro y la conversión por separado. Las fichas recibidas incluyen las convertidas inmediatamente. El crédito antiguo se contabiliza aparte.
- Cupones y auditoría muestran hasta 200 filas recientes. El CSV se limita a 50.000 filas. Acota las fechas si se supera ese límite. Se neutralizan fórmulas y se omiten códigos y autorizaciones de canje. Los archivos de auditoría contienen identificadores internos y motivos. Restringe su acceso y retención.

## Simulador privado

En **Simular**, compara dos escenarios de actividad, mejorando o reduciendo una variable de cada vez. Puedes copiar A en B y cambiar la duración de las carreras, las cajas por carrera, las monedas de pista o el nivel de mejora de cajas. Presupuesto, límites de emisión y tasa de uso son hipótesis del cálculo. La tasa de uso estima qué proporción de cupones emitidos se utilizaría.

El modelo usa las franjas fijas de la campaña completa antes de aplicar topes. Informa la media, la cota unilateral de Cantelli al 95 %, el valor de uso previsto y el techo de emisión. Los límites por persona, presupuesto y categoría pueden reducir las emisiones. Las esperas de cada diseño parten de cero y consideran el tamaño del lote, el personaje y la rareza. Se excluyen el crédito anterior y las monedas de duplicados. La comparación se audita sin emitir premios ni modificar campañas.

## Cámara y pruebas

El lector solicita vídeo solo al pulsar **Activar cámara** en un origen seguro o local. Cierra el vídeo tras la lectura, al salir de la sección, al ocultar la página o tras 90 segundos. Admite JPG, PNG y WebP estáticos de hasta 12 MiB, 18 megapíxeles y 8.192 píxeles por lado. Las imágenes se procesan localmente. Se transmite solo el código válido de prueba. El lector descarta enlaces y otros formatos de QR.

Mantén el panel independiente del juego estático, sin caché pública y fuera del Service Worker. El laboratorio usa la interfaz de bucle local. No expongas su selector de identidades a la red.

Ejecuta `node integracion/pruebas-panel.cjs` desde la raíz con Node 24, Playwright y Edge del proyecto. La [batería](pruebas-panel.cjs) usa SQLite en memoria, sesiones aisladas y vídeo simulado, sin dispositivos físicos. Consulta el [resultado](../qa/v10/premios/panel.json) y las capturas de [jugadores](../qa/v10/premios/panel-jugadores.png), [catálogo móvil](../qa/v10/premios/panel-productos-390.png), [corrección](../qa/v10/premios/panel-correccion.png) y [confirmación](../qa/v10/premios/panel-confirmacion-390.png). Quedan pendientes la cámara física y Safari en iPhone.

## Bibliotecas locales

Las dos bibliotecas se sirven sin CDN. Los SHA-256 corresponden a los archivos JavaScript extraídos de los paquetes npm, conservados sin modificaciones.

| Biblioteca | Uso y licencia | SHA-256 |
|---|---|---|
| [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) [1.4.4](https://registry.npmjs.org/qrcode-generator/-/qrcode-generator-1.4.4.tgz) | Generación en cartera, [MIT](qr/qrcode-generator-LICENSE.txt) | `18ae399f81182bc9de916e9c77b195df20cc58d6f2d55a62b085a299f1bf1780` |
| [jsQR](https://github.com/cozmo/jsQR) [1.4.0](https://registry.npmjs.org/jsqr/-/jsqr-1.4.0.tgz) | Lectura en panel, [Apache 2.0](qr/jsqr-LICENSE.txt) | `bc40c8a15196236b2314db0856f72ca0b49980cd5413b8c852a7349f5fee0859` |
