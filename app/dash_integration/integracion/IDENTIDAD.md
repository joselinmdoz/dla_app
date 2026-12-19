# Identidad, datos y sincronización de V10

## Participación voluntaria

Al acceder con una cuenta de jugador sin apodo se ofrece elegir uno o **Jugar sin apodo**. Si hay un invitado pendiente de vincular a una cuenta vacía, se ofrece resolver la vinculación primero. El usuario también puede entrar por **Ranking → Mi equipo**. El ranking de ensayo requiere una sesión de jugador. La publicación en Internet está desactivada.

El servidor devuelve `identity` junto al perfil. Sus campos son `alias`, `team`, `visible`, `moderated`, `price` y `lockedUntil`. Un apodo **oculto** mantiene la reserva. Se retiran de las tablas todas las marcas del titular y las nuevas carreras se guardan sin apodo competitivo. Al volver a figurar, solo reaparecen las marcas obtenidas cuando estaba visible. Un apodo antiguo que incumpla la moderación queda fuera del ranking hasta que se corrija.

### Elección y cambio de apodo

Enviar `POST /api/identity` desde la sesión vigente, con CSRF, la revisión consultada y un identificador de operación aleatorio. Un ejemplo de primera elección es el siguiente.

```json
{
  "rev": 0,
  "op": "a97dd1a0f61842e186127b8708eef0bd",
  "data": {"alias":"Tocororo10","team":15,"visible":true,"price":0}
}
```

- El primer apodo es gratuito. Un cambio posterior cuesta **50.000 monedas** e incluye cambios de mayúsculas o acentos. El juego pide una segunda confirmación. Para ocultar el perfil o cambiar solo la provincia se conserva el apodo y se envía `price:0`. El precio confirma lo que vio el jugador. El servidor calcula el importe y rechaza discrepancias.
- Dentro de la misma transacción se validan la revisión, la ausencia de partida activa, la moderación, las reservas, el saldo y la representación. Se registra el cambio, se descuenta el importe y se actualizan el perfil y su revisión. El recibo de cambio de nombre incluye `coins:-50000`. Repetir el mismo cuerpo con el mismo `op` devuelve el recibo original. Reutilizarlo con otros datos devuelve 409. Una caída durante la escritura revierte la transacción.
- Se aceptan de 3 a 16 caracteres, empezando por una letra española. Se admiten números y guiones bajos. Deben quedar tres caracteres al retirar los guiones y pueden usarse hasta cuatro dígitos. Se rechazan símbolos de contacto, direcciones, insultos habituales y denominaciones oficiales. La reserva compara minúsculas, letras sin acentos, guiones bajos y variantes visuales de letras y cifras. Los nombres anteriores siguen reservados para su titular. Los filtros automáticos pueden equivocarse y requieren supervisión humana.
- El registro de una primera elección en `preferences` o en los ajustes de `start` se conserva por compatibilidad. Ninguna de esas rutas permite renombrar, borrar la reserva o descontar monedas por el apodo. Los invitados quedan fuera del registro de nombres.

### Corrección por un administrador

Solo el rol `admin` puede consultar o corregir nombres desde el panel. `POST /api/admin/alias` con `{uid}` devuelve la revisión, el nombre y los últimos 50 movimientos. Se emplea el UUID interno del perfil obtenido en el panel, que puede diferir de la referencia estable de la cuenta después de una vinculación.

La corrección requiere `{uid,rev,alias,reason,op}`. Emplear 32 caracteres hexadecimales aleatorios en `op` y un motivo de 8 a 180 caracteres en una línea, sin datos personales. El nombre debe cumplir las reglas habituales. El titular conserva sus monedas y su opción de visibilidad. El historial guarda el nombre anterior, el nuevo, fecha, operador, coste, revisión y motivo. La auditoría `alias.correccion` se escribe en la misma transacción. El reintento idéntico devuelve el recibo original. El rol de empleado de mostrador carece de esta facultad.

### Representación y tablas nacionales

El mapa de carrera (`city`, de 0 a 15) y la representación (`team`, de 0 a 15, o −1 para ninguna) son independientes. La provincia queda fijada después de competir por ella hasta que hayan terminado tanto el mes como la semana de esa carrera, en UTC. Cada nueva marca representativa vuelve a calcular el cierre. La semana comienza el lunes. Si se compite el jueves 31 de diciembre de 2026, la representación se libera el lunes 4 de enero de 2027 a las 00:00 UTC, siempre que no haya otra carrera entre tanto. `lockedUntil` indica el instante en milisegundos UTC o cero. Ocultarse mantiene el bloqueo. Un cambio posterior conserva la representación de cada carrera anterior.

La clasificación se consulta con `POST /api/ranking`. Siempre devuelve `public:false`. Se usa el apodo vigente. Cada respuesta se limita a datos deportivos y de representación, sin UUID, saldos, contacto, historial de nombres ni información de sesión.

| Campo | Valores admitidos |
| --- | --- |
| `group` | `province` da la mejor marca por territorio. `individual` muestra hasta 16 jugadores, con la mejor carrera de cada uno. `map` agrupa por mapa. |
| `map` | `null` para todas las zonas. Con `group:"map"`, un número de 0 a 15 devuelve las cinco mejores carreras de ese mapa. |
| `period` | `week`, `month` o `all` para consultar la semana, el mes o el histórico completo de las reglas actuales. |
| `metric` | `points` o `skill` en carreras normales. `equal` muestra solo la Copa ordenada por habilidad. |

Las 16 posiciones territoriales incluyen Isla de la Juventud. La interfaz señala los territorios sin marca. Se requieren carrera finalizada con repetición comprobada, elegibilidad, cuenta registrada, apodo válido y visible, y contrato de reglas vigente. Quedan fuera retiradas, invitados, partidas anteriores con reglas incompatibles y datos locales. Los empates se resuelven por el instante de cierre, después por el identificador interno de carrera.

### Tarjeta para compartir

**Compartir resultado** abre una vista previa creada en el dispositivo. Incluye DLA Dash, apodo, provincia representada, personaje, mapa, puntos, metros y el enlace fijo [https://dlaenvios.com/dash/](https://dlaenvios.com/dash/). En Copa muestra puntos de habilidad. Una cuenta oculta figura como anónima y omite su representación. El jugador puede guardar la tarjeta o copiar el enlace. En navegadores compatibles, pulsar Compartir abre el selector del sistema con la imagen o con texto. La vista previa no publica resultados ni acredita la verificación de una marca.

## Responsabilidades de la web anfitriona

DLA conserva su registro de clientes y su mecanismo de inicio de sesión. La integración se realiza en el backend. Si la web gestiona sus sesiones con cookies, resolver su cookie opaca mediante el almacén de sesiones autorizado. Si utiliza un proveedor de identidad, dejar que el backend existente valide la identidad y construya la sesión del sitio. El juego solo necesita una sesión del mismo origen, una consulta y operaciones JSON protegidas. El navegador no transporta contraseñas de clientes hacia el laboratorio.

[adaptador-ejemplo.cjs](adaptador-ejemplo.cjs) traduce una interfaz de referencia hacia [integrateDLA](cuentas.cjs). La tecnología y los nombres reales de DLA se decidirán con su responsable. Inyectar `connect({identity,env})` como `provider` de `createApp` solo con identidades ficticias en la prueba de contrato. La API de producción deberá tener su propio arranque, HTTPS, origen, base, permisos, límites y registro. El servidor de ensayo rechaza `NODE_ENV=production`. El archivo [.env.example](.env.example) documenta nombres de ejemplo. No carga valores automáticamente.

```js
const {connect} = require('./adaptador-ejemplo.cjs')
const {createApp} = require('./servidor.cjs')
const provider = connect({identity, env: process.env})
const sandbox = createApp({provider})
// Prueba dentro de una función asíncrona con datos sintéticos.
async function ensayo(){
  try{
    const origin = await sandbox.listen(0)
    // Ejecutar aquí las peticiones de prueba desde el mismo origen.
  }finally{
    await sandbox.close()
  }
}
ensayo().catch(console.error)
```

### Contrato de entrada del adaptador

El anfitrión implementa `identity.validateRequest(req)`. Debe devolver `null` para una sesión ausente, inválida, revocada o vencida. Los valores de la tabla proceden de la identidad resuelta en el servidor.

| Campo | Forma y procedencia |
| --- | --- |
| `opaqueUserId` | Cadena interna estable, opaca e inmutable. No reutilizar para otro cliente ni usar correo, teléfono o apodo. |
| `opaqueSessionId` | Cadena de sesión única. Cambia con un acceso nuevo, una elevación de permisos o rotación. |
| `expiresAtMs` | Instante máximo aceptado en milisegundos UTC. Resolver también la expiración por inactividad en DLA. |
| `grants` | Lista de permisos actuales, resueltos de nuevo por petición. |
| `strongAuthentication` | Booleano respaldado por el segundo factor vigente para el personal. |
| `dashCsrf` | Cadena aleatoria ligada a esa sesión, al menos 32 caracteres. Entregarla en la consulta de sesión, mantenerla en memoria, rotarla al cambiar la sesión y verificarla por petición. |

`identity.logout(req,res)` invalida la sesión en el sistema de DLA y retira la cookie pertinente. Acordar con la web si la salida afecta a todo el sitio o solo al servicio delegado. El servicio de juego vuelve a comprobar la sesión después de reproducir una carrera y antes de aceptar el resultado. La resolución no debe confiar en cabeceras de identidad arbitrarias ni cuerpos enviados desde el juego.

Definir tres permisos distintos. `DLA_DASH_ROLE_PLAYER` permite gestionar la propia partida. `DLA_DASH_ROLE_STAFF` habilita consulta y canje con segundo factor. `DLA_DASH_ROLE_ADMIN` habilita el panel completo, incluido el simulador, con segundo factor. Si coinciden permisos, el de mayor privilegio verificado selecciona la vista del personal. La cuenta de personal no modifica saldos de jugador en ese contexto. Sin segundo factor vigente, solo puede quedar el rol de jugador cuando también se le concedió ese permiso. Sin permiso aplicable, el rol es `none`. Separar el contexto de cliente del contexto administrativo si un empleado también juega.

El adaptador calcula un identificador de sujeto a partir de `DLA_DASH_NAMESPACE` y el identificador estable de DLA. Mantener el espacio de nombres fijo en todas las instancias de un entorno. La tabla `identities` resuelve el sujeto a un UUID de juego y contiene restricciones únicas en ambos sentidos. El hash conserva su carácter de dato seudonimizado. No exponerlo en el ranking. Con proveedor externo se bloquea el inicio de sesión simulado. El invitado verificable opcional usa `guest/verified` y una cookie de posesión separada. La sesión de DLA tiene prioridad.

## Almacenamiento y migración

El servidor lee `PRAGMA user_version` y aplica las migraciones pendientes en una transacción. El esquema de V10 es el 4. Rechaza versiones posteriores. [001-juego.sql](migraciones/001-juego.sql) instala perfiles, invitados, carreras y operaciones. [002-modalidad.sql](migraciones/002-modalidad.sql) identifica la Copa. [003-identidad.sql](migraciones/003-identidad.sql) añade visibilidad e historial e importa los apodos vigentes de cuentas registradas. [004-continuidad.sql](migraciones/004-continuidad.sql) conserva la referencia de cuenta y permite reintentar salidas. Después, [premios.sql](premios.sql) instala los objetos del libro de premios. Las claves foráneas están activas. Ensayar primero en una [copia aislada](OPERACIONES.md). Adaptar tipos, nombres, permisos y transacciones antes de integrar el modelo en la web.

| Entidad | Fuente de autoridad |
| --- | --- |
| `players.profile` | Documento del servidor de formato 6, compatible con V7. Guarda selección de provincia y personaje, configuración, inventario, multiplicador, misiones, estadísticas por personaje y totales. El contrato de [perfil](API.md) detalla sus campos. |
| `players.rev` y `commands` | Revisión monotónica, identidad de operación, resumen del contenido y recibo original. |
| `players.alias_key`, `players.board_visible`, `alias_history` | Reserva normalizada, permiso para aparecer y movimientos de apodo. Los registros impiden actualizaciones y borrados. |
| `identities.account_uid` | Referencia estable de la cuenta, incluso si la vinculación cambia el UUID interno del perfil en `identities.uid`. |
| `guests` y `archives` | Prueba de posesión del invitado, caducidad y consumo. Ficha local histórica de una sola asociación, excluida de todo cálculo. |
| `run_rules` | Una fila por nueva reserva de juego con `id` vinculado a la carrera, `equalized` para Copa y `contract` de reglas. Al validar se anotan `actions`, `rows_passed` y `reason`. Se conservan las carreras antiguas fuera de la clasificación de V10. |
| `runs` | Reserva, semilla, versión, perfil inicial, límites de tiempo, controles aceptados, resultado y elegibilidad. Récords por mapa calculados con máximos del usuario. La clasificación descarta abandonos, invitados y carreras sin apodo. |
| `prize_runs` y `prize_boxes` | Relación de cada caja con la carrera reproducida, su orden, la campaña aplicable y la apertura. El contador sin abrir coincide con el libro. |
| `prize_campaigns`, `prize_coupons`, `prize_confirmations`, `prize_audit` | Versiones de campaña, estado del premio, confirmaciones breves y trazabilidad. Ver [Premios](PREMIOS.md). |

### Qué sucede con cada tipo de jugador

- **Invitado local.** V10 sigue usando `dlaDash.cuba.v6` y su respaldo `dlaDash.cuba.v6.backup`. Conserva el progreso y guarda hasta 150 aperturas recientes como historial local. Las claves antiguas se leen mediante la migración existente. Se necesita el mismo origen y almacenamiento del navegador para volver a verlas. Cambiar de dirección, navegador, instalación o dispositivo puede cambiar el almacenamiento disponible. No se puede leer la partida de la IP de la red doméstica desde el futuro dominio oficial.
- **Historial anterior.** En un mismo origen, desde **Premios → Mi cuenta → Adjuntar historial local** se puede asociar la distancia, récord, cantidad de misiones y partidas, personaje y territorio de una partida previa. Existe un registro por cuenta y una huella única de la ficha. La acción es voluntaria. El documento del navegador sigue intacto. Ningún dato editable de esta ficha se incorpora al saldo, la clasificación o los incentivos.
- **Invitado verificable del laboratorio.** Una cookie HttpOnly distinta conserva el derecho a reclamar durante siete días el perfil del navegador. Antes de vincular se exige una cuenta vacía, posesión de la cookie, confirmación explícita, ausencia de una carrera abierta y una sesión válida. La transacción consume la reserva y reasocia el mismo perfil. El saldo y las compras se conservan sin volver a sumarse. Las cajas previas siguen siendo virtuales. En una PC compartida, utilizar un perfil privado independiente y cerrarlo al terminar.
- **Cuenta conectada.** El servidor conserva la revisión y el saldo. Al iniciar se carga el perfil. Una salida impide otra carrera simultánea. El cliente finaliza con el identificador secreto de repetición y la secuencia temporal. En red interrumpida conserva el final pendiente por UUID si el navegador admite almacenamiento. Se puede reintentar con la misma cuenta. Si el navegador cierra abruptamente antes de guardar o la reserva caduca, la partida puede quedar sin acreditar. El usuario puede revisar antes de descartar una reserva. Una respuesta perdida tras procesar un comando se resuelve consultando el estado o repitiendo el mismo identificador con los mismos datos. Ante 409, recargar y revisar antes de comprar. La segunda sesión nunca suma dos veces el saldo de la primera.

### Versiones y cambio de dispositivo

La web comunica `DLA-API-Version: 2.0` y devuelve `apiVersion:"2.0"` y `rules:"10.0"` al consultar la sesión. El cliente conectado contrasta las reglas antes de iniciar el juego con la cuenta. V10 envía `op`, `equal` y `rules` en cada salida. El servicio fija la modalidad junto a la carrera y exige reproducirla con el mismo motor. Nunca derivar la identidad de la modalidad, la provincia, el apodo ni el identificador de perfil en caché.

La conexión de un segundo navegador recupera la cartera y la progresión mediante el proveedor de sesión. La traza pendiente del primer navegador permanece local en una clave separada por UUID de usuario. Terminarla en ese navegador antes de cambiar de equipo. El segundo dispositivo puede consultar que existe una reserva. Si la descarta, el final pendiente deja de poder acreditarse. El servicio no guarda el secreto original de esa reserva en texto plano.

Las comprobaciones de V10 usan perfiles sintéticos. Desde la raíz del proyecto, `node qa/v10/identidad/servidor.cjs` prueba la migración, las sesiones y el ranking en memoria. Con el paquete web construido y el entorno de pruebas del proyecto disponible, `node qa/v10/identidad/interfaz.cjs` recorre el juego en Edge con pantalla móvil emulada, Web Share y portapapeles simulados. Para un cambio real de alojamiento consultar los [requisitos de integración](REQUISITOS_INTEGRACION_DLA.md).

## Cartera en el perfil del sitio

El componente del juego usa `GET session` y `POST profile`. Aplicar el mismo contrato en el área privada del cliente o exponer una vista reducida de `wallet`, siempre obtenida de la sesión. Dibujar el QR con el campo `code` únicamente y solo cuando `state` sea `available`. No incluir en la imagen el propietario ni datos de sesión. Mostrar código manual, tamaño, descuento, emisión, vencimiento, condiciones y estado. Si se integra una interfaz propia, insertar los valores en nodos de texto, impedir caché y ocultar la ficha al finalizar sesión. El libro conserva todas las operaciones. La API de cartera devuelve hasta 250 aperturas recientes y los cupones del perfil. Para una operación de gran volumen añadir paginación por cursor. El servidor vuelve a validar el estado en el mostrador incluso si la vista del cliente sigue abierta.
