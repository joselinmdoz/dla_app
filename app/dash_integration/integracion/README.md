# DLA Dash V10.1 · Laboratorio de integración

**Entrega privada para el informático de DLA.** El juego se puede probar sin registro. La referencia de cuentas, clasificación y promociones se limita a esta PC, a usuarios sintéticos y a cupones NO CANJEABLES. No conecta con la web oficial.

## Actualización de vestuario

El catálogo conserva los identificadores del niño (Dani, 0) y el búho (Leo, 1). Los trajes de Aventuras ocupan las posiciones 6–10 en cada inventario y se adquieren con monedas. El contenido de las cajas no cambia. [Economía y claves](ECONOMIA.md) y [contrato de compra](API.md).

Si hay cuentas conectadas, actualizar también las reglas de compra y persistencia del servidor. Antes de habilitar las nuevas compras, ejecutar `node integracion/pruebas-vestuario.cjs` desde la raíz privada. La prueba usa dos sesiones, un servidor temporal de bucle local y SQLite en memoria con saldos ficticios. Validar los mismos casos en el adaptador de DLA antes del despliegue.

## Primera prueba en diez minutos

1. Descomprime el ZIP de integración en una carpeta privada nueva. Mantén juntos `integracion/`, `src/`, `web/` y `qa/`. El laboratorio usa Node.js 24 con `node:sqlite`. Se verificó con 24.24.0. No necesita instalar paquetes para arrancar.
2. Desde la carpeta que contiene esos directorios ejecuta `node integracion/local.cjs` o abre **Iniciar laboratorio V10.cmd** en Windows. La terminal muestra una clave temporal. No la envíes ni la copies en un archivo. Si la consola ya está abierta se puede volver a consultar ejecutando el mismo comando.
3. En [la entrada del laboratorio](http://127.0.0.1:8787/) selecciona **Jugador registrado**, introduce la clave y elige apodo y equipo. Termina una partida. En otro perfil del navegador entra como el mismo jugador para comprobar la sincronización. El juego sin cuenta está en [la ruta estática](http://127.0.0.1:8787/dash/).
4. Para comprobar la cartera, entra como **Cliente · cupón disponible** y abre **Mis recompensas**. En una ventana privada separada entra como **Empleado autorizado** y escanea el QR o escribe su código. Comprueba el titular y el tamaño, introduce una referencia ficticia distinta y confirma. La cartera abierta se actualiza periódicamente. Para probar campañas, informes y moderación usa **Administrador**. Nunca introduzcas datos reales.
5. Para comprobar la vinculación empieza con **Invitado con progreso vinculable**, termina la carrera y elige una cuenta todavía vacía desde la entrada del laboratorio en ese navegador. Acepta la vinculación antes de configurar el apodo. Si la cuenta ya tiene actividad, no se sumarán los perfiles.
6. Detén el proceso con `node integracion/local.cjs --detener`. El proceso local expira a las ocho horas. Para reservar un puerto distinto añade `--puerto 8790` a ambos comandos.

## Qué contiene

| Necesidad | Archivo o guía |
|---|---|
| Información solicitada al responsable técnico | [Requisitos de integración](REQUISITOS_INTEGRACION_DLA.md) |
| Autenticación, operaciones y resultados | [Contrato HTTP 2.0](API.md), [adaptador](adaptador-ejemplo.cjs) y [.env.example](.env.example) |
| Nickname, provincias, sincronización y Copa | [Identidad](IDENTIDAD.md) |
| Monedas, fichas, tickets antiguos y simulaciones | [Economía](ECONOMIA.md) |
| Campañas y probabilidad v10.1 | [Premios](PREMIOS.md) y [política fija](distribucion.cjs) |
| Escáner, confirmación, auditoría y CSV | [Panel](PANEL.md) |
| Esquema 4, recuperación y pruebas | [Operaciones](OPERACIONES.md) |
| Riesgos pendientes y condiciones de salida | [Seguridad](SEGURIDAD.md) |
| Recursos y atribuciones | [Créditos](CREDITOS.md) |

## Límites entre componentes

`web/dash/` reproduce el paquete estático sin cuentas activadas. Solo ese árbol está destinado a alojamiento estático. `src/` es la copia editable de las reglas que utiliza el servidor. `integracion/` contiene lógica privada, migraciones, interfaz autorizada y laboratorio. `qa/` contiene pruebas y evidencia con participantes ficticios. El servidor de referencia niega el modo de producción y solo escucha en 127.0.0.1.

El navegador envía acciones. `cuentas.cjs` resuelve la sesión verificada. `juego.cjs` aplica transacciones, `motor.cjs` reproduce controles en un trabajador y `identidad.cjs` calcula marcas compatibles. `premios.cjs` gestiona cajas, cartera, consulta y canje. `distribucion.cjs` contiene las probabilidades comerciales. El panel utiliza las mismas operaciones del servidor que el resto del sistema. No se entregan contraseñas, claves de prueba, bases de clientes ni sesiones.
