# Operaciones y migración de V10

## Arquitectura de datos

El laboratorio usa SQLite con claves foráneas, diario WAL, sincronización FULL y exclusión de escritura mediante `BEGIN IMMEDIATE`. Los recibos se confirman junto al cambio de perfil. El trabajador de repetición corre fuera del bloqueo de escritura. El servidor vuelve a comprobar identidad, estado y revisión al confirmar. Antes de aceptar tráfico se aplican los archivos de [migraciones](migraciones/) en orden de `PRAGMA user_version` y después la actualización de [premios.sql](premios.sql) mediante `premios.cjs`. No ejecutar estos SQL indiscriminadamente sobre la web de DLA.

| Versión | Persistencia |
|---|---|
| `001-juego.sql` | `players` contiene instantánea JSON, saldo, inventario y revisión. `identities` mapea identidad del anfitrión. `guests` guarda reservas y `archives` fichas de historial. `runs` conserva el resultado reproducible, `commands` asocia operación, huella y recibo. |
| `002-modalidad.sql` | `run_rules` separa contrato, modalidad, maniobras y motivo de elegibilidad. |
| `003-identidad.sql` | Añade visibilidad y `alias_history`, reservas de nombres y trazabilidad de correcciones. Los antiguos apodos registrados se conservan. |
| `004-continuidad.sql` | `identities.account_uid` permanece estable aunque se reasigne el libro del invitado. `start_ops` evita reservas repetidas. Se inicializa la matriz de fichas. |
| Libro de premios | Campañas versionadas, carreras y cajas, autorización temporal, cupones y auditoría. Se reconstruye el libro antiguo en transacción cuando carece de versión de distribución. Revisar [Premios](PREMIOS.md). |

Usar un directorio privado nuevo para cada instalación. El laboratorio V10 guarda `integracion/.privado/v10/`. No carga la base de otra versión. Las herramientas nunca deben apuntar a clientes reales. La migración conserva los tickets antiguos como crédito en el primer canje que los necesite. Los saldos y skins existentes se conservan. Las recompensas y marcas anteriores siguen en el historial, excluidas de nuevas competiciones incompatibles.

## Ensayo de actualización

1. Detener la aceptación de nuevas carreras en la versión anterior y esperar a que concluyan las activas. Conservar los artefactos web y un respaldo verificado de la base en su esquema original. Anotar la huella del motor y el espacio de nombres. Guardar claves de acceso por separado. No copiar en caliente solo un archivo SQLite mientras tenga operaciones WAL pendientes.
2. Iniciar una instalación V10 vacía en un puerto de pruebas. Para ensayar la migración con una **copia sintética** de una base previa, llevar la copia consolidada y comprobada a `integracion/.privado/v10/` con un nombre nuevo del formato `recuperado-AAAAMMDDhhmmss-xxxxxxxxxxxx.sqlite` (doce dígitos hexadecimales en minúsculas). Iniciar `node integracion/local.cjs --puerto 8790 --base NOMBRE.sqlite`. El nombre de recuperación evita la carga de muestras iniciales.
3. Antes de habilitar clientes comprobar estructura, identidades estables, número de jugadores, monedas, tickets, perfiles de muestra, skins equipadas, misiones, cartera, fichas, reservas de presupuesto y estado de cada cupón. Reabrir una segunda vez y comparar. No cambiar el contrato del motor en caliente. Las reservas antiguas incompatibles o vencidas se cancelan al consultar el perfil.
4. Para volver atrás, retirar el tráfico, conservar una copia de lo ocurrido tras el cambio y restaurar **en otro destino** la instantánea anterior con su código. Conciliar gastos, emisiones y canjes posteriores antes de servir nuevas peticiones. Nunca recuperar el derecho a canjear porque una copia esté atrasada.

## Copia y recuperación de la maqueta

Ejecutar desde la raíz privada. Los comandos aceptan nombres de archivo y trabajan dentro del directorio del laboratorio. El respaldo usa la API de copia de SQLite y crea un manifiesto con recuentos y SHA-256 en `copias/`. La verificación comprueba integridad, relaciones y conciliación del libro. La restauración siempre crea un nombre distinto.

```powershell
node integracion/operaciones.cjs verificar
node integracion/operaciones.cjs respaldo
# Sustituir el siguiente nombre por el recibido
node integracion/operaciones.cjs verificar copia-AAAAMMDDhhmmss-xxxxxxxxxxxx.sqlite
node integracion/operaciones.cjs restaurar copia-AAAAMMDDhhmmss-xxxxxxxxxxxx.sqlite
node integracion/local.cjs --puerto 8790 --base recuperado-AAAAMMDDhhmmss-xxxxxxxxxxxx.sqlite
node integracion/local.cjs --puerto 8790 --detener
```

Una huella al lado del archivo detecta corrupción accidental. Para producción conservar manifiestos autenticados, acceso restringido, copias cifradas y una réplica de auditoría independiente. El archivo del laboratorio con la clave temporal y las sesiones no forma parte de la copia de base.

## Pruebas reproducibles en una extracción privada

Node.js 24.24.0 fue el entorno utilizado. Ejecutar cada script como proceso independiente desde la raíz del paquete de integración. Las semillas deterministas destinadas a verificar intervalos están solo en las pruebas.

```powershell
node integracion/pruebas.cjs
node integracion/pruebas-premios.cjs
node integracion/operaciones.cjs ensayo
node qa/v10/comercio.cjs
node qa/v10/ciclo.cjs
node qa/v10/identidad/servidor.cjs
node qa/v10/economia/reglas.cjs
node qa/v10/economia/pista.cjs
node qa/v10/economia/simular.cjs
```

Para navegador se requiere Edge y el paquete de desarrollo `playwright-core@1.56.1` disponible en Node. No se necesitan para servir la aplicación. Usar una instalación de desarrollo aislada. `DLA_QA_EDGE` permite indicar otra ubicación del ejecutable. No usar perfiles de clientes.

```powershell
node integracion/pruebas-panel.cjs
node qa/v10/identidad/interfaz.cjs
node qa/v10/dispositivos.cjs
node qa/v10/pwa.cjs
```

Para la actualización de V10.0.2 a V10.1, consultar el informe de pruebas en la raíz privada y qa/v101/actualizacion-web.json. Mantener el laboratorio y sus datos fuera del alojamiento estático.
