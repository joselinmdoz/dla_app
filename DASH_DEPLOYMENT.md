# Despliegue independiente de DLA Dash

El juego vive en `services/dash/`, fuera de las rutas de Next.js. Tiene su
propia imagen, API, PostgreSQL, sesiones y despliegue. La carpeta anterior
`app/dash_integration` se trasladó a `services/dash/game`; el laboratorio
original permanece como referencia privada y no se incluye en la imagen final.

## Arquitectura

```text
Servidor A                              Servidor B
www.tudominio.com                       juego.tudominio.com
DLA / Next.js                          Caddy (HTTPS) → Dash / Node
PostgreSQL de DLA                       PostgreSQL exclusivo de Dash
        ↑                                        |
        └── acceso inicial y conciliación ────────┘
        └── administración por API ──────────────→
```

Para resistir una caída completa del servidor A, B debe ser otra máquina.
Dos contenedores en A solo aíslan fallos de procesos. El DNS del juego debe
apuntar a B y su proxy no debe pasar por A. Conserva el dominio del juego
durante futuras actualizaciones para mantener las sesiones y el almacenamiento
local de los navegadores.

La web enlaza `/dash`, que redirige al subdominio al configurar
`DASH_PUBLIC_URL`. Los usuarios deben guardar el enlace directo del juego o
instalar su PWA para entrar cuando DLA esté caída.

## Qué incluye esta implementación

- Formularios propios de inicio de sesión y registro dentro del juego. El navegador
  envía las credenciales al servidor Dash del mismo origen; Dash las reenvía a DLA
  por el canal servidor a servidor protegido con el secreto compartido. Dash solo
  las mantiene en memoria durante la validación y no las guarda ni registra. DLA
  devuelve un código de un solo uso de 60 segundos, protegido con PKCE, que Dash
  canjea para abrir la sesión.
- Sesiones propias en PostgreSQL y cookies HttpOnly, Secure en HTTPS, de 30 días
  por defecto. Reiniciar cualquiera de las aplicaciones no pierde el progreso.
- Perfil, preferencias, apodo, provincia, partidas verificadas por el motor,
  monedas virtuales, mejoras, trajes 0–10, fichas, cajas e historial persistentes.
- Compras y finales idempotentes, revisiones de perfil y transacciones para
  impedir dobles acreditaciones por concurrencia o reintentos.
- Invitados verificables vinculables a una cuenta vacía; clasificación opcional.
- `/admin/dash` en DLA, protegido por `dash.manage`: actividad, configuración,
  clasificación, mantenimiento y suspensión/restablecimiento de acceso.
- Panel propio en `https://juego.tudominio.com/panel/`: inicio con una cuenta
  DLA que tenga `dash.manage`, sesión administrativa independiente de una hora,
  informes y auditoría de PostgreSQL, búsqueda y corrección de apodos,
  suspensión de jugadores, configuración y simulación sin cupones reales.
  La sesión del panel y la del jugador son independientes; la pérdida de permisos
  se concilia con DLA cada cinco minutos mientras ambos servicios estén disponibles.
- Conciliación de cuentas desactivadas o eliminadas en DLA cada cinco minutos.
  Si DLA no responde, conserva las sesiones vigentes. La suspensión manual en
  el admin del juego revoca inmediatamente sus sesiones y no se deshace durante
  la conciliación. Reactivar DLA permite iniciar sesión otra vez.
- La PWA guarda los archivos del juego para partidas locales sin conexión.

**No se emiten cupones comerciales.** El paquete recibido generaba cupones
`PRUEBA`, no canjeables. Aquí las cajas entregan monedas o fichas virtuales;
no se han conectado a cobros, ventas ni descuentos de DLA. Los SQL de SQLite,
usuarios ficticios y panel del laboratorio no se importan en producción.

## 1. Preparar el servidor del juego

Necesitas Docker Engine con Compose v2, DNS para el subdominio, puertos 80/443
disponibles y almacenamiento para PostgreSQL y sus copias. Copia el repositorio
actualizado en B; basta con `services/dash` si no quieres conservar toda la web.
La imagen utiliza la misma base Node 26.12.1 del Dockerfile del proyecto. Para
ejecutarlo sin Docker, el paquete declara Node >=24; las pruebas de esta entrega
se realizaron con la imagen Node 26.12.1 del proyecto.

```bash
cd /ruta/dla_app/services/dash
cp .env.example .env
chmod 600 .env
openssl rand -hex 32
openssl rand -hex 32
openssl rand -hex 32
```

Usa las tres salidas distintas para `POSTGRES_PASSWORD`, `DASH_BRIDGE_SECRET`
y `DASH_NONCE_SECRET`. Edita `.env`:

```dotenv
NODE_ENV=production
DASH_ORIGIN=https://juego.tudominio.com
DLA_ORIGIN=https://www.tudominio.com
DASH_HOST=juego.tudominio.com
DASH_PORT=8787
POSTGRES_PASSWORD=valor_hex_aleatorio
DASH_BRIDGE_SECRET=otro_valor_hex_aleatorio
DASH_NONCE_SECRET=otro_valor_hex_aleatorio_distinto
DASH_SESSION_DAYS=30
DASH_IMAGE_TAG=release-1
```

Los orígenes son dominios completos con protocolo, sin rutas, parámetros ni
credenciales. `DLA_ORIGIN` debe ser el origen canónico que realmente utiliza
la web, incluyendo `www` si corresponde; no una URL que redirija a otra.
Usa una contraseña hexadecimal para evitar caracteres que necesiten escape
dentro de `DATABASE_URL`. Nunca uses los valores de ejemplo.

`DASH_BRIDGE_SECRET` debe coincidir en ambos servidores. `DASH_NONCE_SECRET`
solo pertenece al juego y se conserva al actualizar; cambiarlo afecta a las
reservas de partidas activas. Guarda estos secretos fuera del repositorio.

## 2. Construir, migrar y arrancar el juego

Desde `services/dash`:

```bash
docker compose build game
docker compose up -d --wait db
docker compose run --rm migrate
docker compose up -d game
docker compose ps
curl --fail http://127.0.0.1:8787/healthz
```

La migración usa exclusivamente la base de datos del juego. La imagen no
incluye el panel ficticio ni herramientas de pruebas. PostgreSQL no publica
su puerto al host; la API queda en `127.0.0.1:8787` para el proxy.

Para usar el Caddy incluido, con el DNS apuntando a este servidor:

```bash
docker compose --profile https up -d edge
curl --fail https://juego.tudominio.com/healthz
```

Caddy obtiene y renueva el certificado. Si ya tienes Nginx/Caddy u otro proxy
en B, no arranques `edge`: configura HTTPS y envía todas las rutas de ese
subdominio a `127.0.0.1:8787`, conservando el encabezado `Host` original.
No caches `/api/`, `/auth/` ni `/internal/`. No reescribas ni minifiques el HTML
o los JS del juego: la PWA comprueba que pertenecen a la misma versión.
Evita registrar parámetros de `/auth/callback`, que contienen códigos efímeros.

## 3. Configurar DLA en el servidor principal

En `.env.docker` de la web añade:

```dotenv
DASH_PUBLIC_URL=https://juego.tudominio.com
DASH_BRIDGE_SECRET=el_mismo_secreto_del_servidor_del_juego
```

En la raíz del proyecto DLA, tras actualizar el código:

```bash
docker compose build prod
docker compose run --rm --no-deps prod npx prisma migrate deploy
docker compose up -d --force-recreate --no-deps prod
```

La migración de DLA crea `DashAuthorizationCode`, una tabla de códigos
temporales vinculados a usuarios. No guarda partidas en la base principal.
Los códigos se consumen una vez; no necesitan incluirse en las salvas.
Al restaurar o migrar DLA conserva los identificadores de sus usuarios: son
el vínculo estable con los perfiles del juego, no sus correos electrónicos.

Entra en `/admin/dash`. Un administrador completo ya tiene acceso; para un
operador asigna el permiso **DLA Dash** en la gestión de usuarios. Los clientes
no necesitan permisos administrativos para jugar.

Para usar el panel independiente visita `https://juego.tudominio.com/panel/`
y pulsa **Entrar con DLA**. La primera autorización requiere que DLA esté
disponible. Tras entrar, la sesión del panel dura una hora y puede seguir
consultando el juego si DLA se interrumpe. Cerrar el panel no cierra la sesión
del jugador ni la de DLA. La simulación usa reglas hipotéticas del laboratorio:
no guarda campañas ni crea o canjea cupones. Los CSV se limitan a las filas
mostradas por cada informe; la auditoría muestra hasta 200 eventos por período.

La clasificación comienza desactivada. Actívala desde esa vista si quieres
mostrar resultados de jugadores que hayan elegido compartir su apodo.

## 4. Comprobar la integración

1. Abre `https://juego.tudominio.com/dash/` y pulsa **Entrar con mi cuenta DLA**.
   El formulario aparece dentro del juego; al validar una cuenta DLA debe volver
   a la partida. **Regístrate gratis** crea una cuenta DLA nueva.
2. Elige apodo, termina una partida y recarga. Verifica el progreso desde otro
   navegador entrando con la misma cuenta. El servidor solo acredita partidas
   reproducidas y verificadas.
3. Reinicia únicamente `game` y comprueba que permanecen la sesión y el perfil.
4. En un entorno de prueba, detén solo la web principal y usa el enlace directo
   del juego: una cuenta con sesión vigente debe seguir jugando y guardando.
5. Reanuda la web y consulta `/admin/dash`; la actividad debe aparecer.
6. Prueba en un dispositivo real la instalación de la PWA y el modo sin conexión
   después de cargar sus recursos. Revisa Safari/iOS y Android antes de anunciar
   disponibilidad offline para esos dispositivos.

No es necesario detener producción para probar el aislamiento: utiliza primero
un despliegue de preproducción con otros dominios, secretos y volúmenes.

## Qué ocurre cuando algo falla

| Fallo | Resultado |
|---|---|
| Web o PostgreSQL de DLA fuera de servicio | Las sesiones existentes del juego continúan; nuevos accesos/vinculaciones esperan. |
| DLA permanece caída más allá de la sesión del jugador | Puede jugar como invitado local; renovar la cuenta requiere DLA. |
| API o PostgreSQL del juego fuera de servicio | No se confirman operaciones de servidor; puede elegir invitado local si los recursos están disponibles. |
| Dispositivo sin Internet | La PWA previamente cargada permite juego local; no emite recursos de la cuenta sin verificación. |
| Caída durante el envío del final | El cliente conserva el final pendiente y reintenta con la misma identidad; no duplica recompensas. |

Una reserva de carrera vence a los 45 minutos. Un final reenviado después puede
ser rechazado; no se promete sincronización ilimitada de carreras offline. Las
partidas nuevas de invitado local no se convierten automáticamente en saldo de
servidor. El cierre de sesión de DLA tampoco cierra la sesión independiente del
juego: usa **Cerrar sesión** dentro del juego en dispositivos compartidos.

Las desactivaciones hechas en DLA se aplican en la conciliación siguiente cuando
ambos servicios están disponibles. Durante una caída de DLA no es posible
conocer cambios de cuenta nuevos: se mantiene la sesión previamente validada.

## Progreso de la versión anterior

Cambiar de dominio cambia el almacenamiento local del navegador. Los datos
guardados en el dominio principal no aparecen automáticamente en el subdominio.
El juego anterior sigue accesible en el dominio principal mediante
`/dash/index.html`; no se borran esos archivos ni sus partidas locales.

Las cuentas sincronizadas comienzan con un perfil de servidor nuevo. La opción
de adjuntar historial local conserva solo estadísticas no competitivas que ya
estén en el mismo origen del juego. No importa monedas, trajes ni cupones de
documentos del navegador. El invitado **verificable** del nuevo servicio sí puede
transferir su progreso validado a una cuenta vacía en ese navegador durante
siete días, con confirmación del jugador. No se fusionan dos saldos existentes.

## Actualizaciones independientes

Guarda un respaldo antes de cambiar la versión y conserva la etiqueta de la
imagen anterior. Modifica `DASH_IMAGE_TAG` en `.env` para cada entrega.

```bash
cd /ruta/dla_app/services/dash
mkdir -p backups
chmod 700 backups
docker compose exec -T db pg_dump -U dash -d dash -Fc > "backups/dash-$(date +%Y%m%d-%H%M%S).dump"
docker compose build game
docker compose run --rm migrate
docker compose up -d --force-recreate game
docker compose ps
curl --fail http://127.0.0.1:8787/healthz
```

No reconstruyas la web principal para cambios exclusivos del juego. Si cambia
el motor, espera a que finalicen las partidas antes del despliegue: las reservas
de una versión incompatible se invalidan. Las compras confirmadas permanecen.
Los clientes aceptan la actualización de la PWA desde el menú del juego.

Las transacciones económicas usan un bloqueo PostgreSQL compartido entre
réplicas; el motor de verificación trabaja fuera de ese bloqueo. Esta primera
versión prioriza consistencia. Realiza pruebas de carga antes de ampliar el
número de jugadores o réplicas; no se ha certificado una capacidad de tráfico.

## Salvas y restauración

Las salvas de `/admin/system-backup` de DLA **no incluyen la base del juego**.
Programa el `pg_dump` anterior por separado, aplica retención y copia el archivo
a otro servidor. Verifica que el comando termine correctamente antes de dar
la salva por válida. Conserva además los secretos y las imágenes de las
versiones desplegadas. Los recursos gráficos del juego se incluyen en su imagen
y no dependen del volumen `public` de DLA.

Para restaurar en un servidor/volumen **nuevo y vacío**, primero configura
`.env` y arranca solo la base:

```bash
docker compose up -d --wait db
docker compose exec -T db pg_restore -U dash -d dash --exit-on-error < backups/dash-FECHA.dump
docker compose run --rm migrate
docker compose up -d game
docker compose --profile https up -d edge
```

No arranques migraciones antes de restaurar una salva completa en esa base
vacía. No uses `docker compose down -v`: eliminaría los datos. Una reversión de
código no exige restaurar un saldo antiguo; verifica compatibilidad de esquema
antes de volver a una imagen anterior.

## Desarrollo y pruebas automatizadas

Para desarrollo local usa dos puertos distintos, por ejemplo DLA en 3001 y
Dash en 8787. Configura ambos con `http://127.0.0.1` (no mezcles localhost),
`NODE_ENV=development`, los mismos secretos de puente y una base exclusiva.
En DLA usa `.env` en lugar de `.env.docker` si ejecutas Next fuera de Docker.

```bash
cd services/dash
npm ci
npm run build
# Exporta DATABASE_URL, DASH_ORIGIN, DLA_ORIGIN, DASH_BRIDGE_SECRET,
# DASH_NONCE_SECRET y NODE_ENV=development en esta terminal.
npm run migrate
npm start
```

Para las pruebas usa **otra base desechable cuyo nombre termine en `_test`**:

```bash
DASH_TEST_DATABASE_URL=postgresql://usuario:clave@127.0.0.1:5432/dash_test npm test
```

La prueba elimina y recrea el esquema de esa base. Comprueba acceso, CSRF,
vinculación, compras simultáneas de los diez trajes nuevos, reintentos, finales
verificados, cajas, ranking, reinicios, suspensión y caída del proveedor DLA.
No la ejecutes contra una base con datos que quieras conservar.

Para consultar incidencias:

```bash
docker compose logs --tail=100 game migrate db
docker compose --profile https logs --tail=100 edge
```

Un 503 en `/admin/dash` suele indicar un origen, secreto, certificado, conectividad
o migración pendiente. Los datos del juego permanecen en su PostgreSQL.
