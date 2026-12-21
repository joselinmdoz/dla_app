# DLA Dash V10.1 · Qué necesitamos del informático de DLA

El entregable reproduce los flujos en una computadora. La tecnología de la web oficial sigue sin confirmar. **No se ha accedido al sitio, a su administración ni a sus clientes.** El primer paso es un entorno privado de preproducción, con identidad y ventas ficticias. No enviar contraseñas, cookies, claves de acceso, bases completas ni datos de clientes por chat.

## Cambio de V10 a V10.1

Si existen perfiles de servidor, comprobar en preproducción que la API, el esquema de inventario y cualquier restricción de la base de datos admiten 0–10 por personaje al guardar propiedad, equipamiento y compras. Las fichas y los identificadores de premios de las cajas se quedan en 1–5. La referencia SQLite conserva el esquema 4. En una implementación propia, comprobar por separado las restricciones de cada tabla. [Consultar las claves y precios](ECONOMIA.md).

Cerrar las partidas activas antes de cambiar el cliente y el verificador. El código del motor cambia de huella aunque se conserven las reglas competitivas. Verificar reingreso y compra simultánea con `node integracion/pruebas-vestuario.cjs` y repetir el flujo contra el adaptador privado. En una reversión, bloquear escrituras del cliente anterior hasta conciliar las compras 6–10, ya que V10 podría descartar esas propiedades al volver a guardar.

## Información y componentes que debe aportar DLA

| Área | Entrega concreta | Prueba de aceptación |
|---|---|---|
| Alojamiento | Esquema de rutas, caché, versión de servidor y navegador admitida, proxy, alcance del Service Worker raíz, CSP y procedimiento de reversión. Reservar `/dash/` y una API de mismo origen fuera de esa ruta. | Acceso directo a la raíz y a `/dash/` con y sin sesión. La PWA del juego ignora el panel y la API. |
| Identidad | Función interna que valida y renueva o rechaza la sesión vigente. UUID opaco e inmutable por cuenta, ID opaco rotatorio de sesión, expiración UTC, CSRF ligado a sesión, permisos efectivos y confirmación de MFA. Proporcionar cierre e invalidación. | Segundo navegador recupera la misma cuenta. Cambio de usuario, cierre, expiración y revocación retiran la vista anterior. |
| Permisos | Nombres de los tres permisos independientes para jugar, canjear y administrar. Decidir si los roles internos jugarán con otra sesión. Entregar identidades ficticias diferenciadas para las pruebas. | Un empleado recibe denegación al configurar campañas. Una cuenta de jugador nunca consulta cupones ajenos. |
| Datos | Motor y versión de base de datos, política de migraciones y transacciones, cifrado, secretos gestionados, réplicas, región, retención, frecuencia de copias, tolerancia a pérdida y tiempo de recuperación. | Índices únicos y transacciones concurrentes conservan saldo, reservas y canje único. Restauración ensayada con conciliación. |
| Ventas | Catálogo oficial con correspondencia exacta de categoría, tamaño, divisa e importe. Entregar una operación de prueba que valide titular, referencia única, producto y estado de la venta. Definir devolución, cancelación, idempotencia y conciliación. | El servidor de venta y el de premios coinciden aun cuando se interrumpe una respuesta. Un QR copiado no basta para autorizar un descuento. |
| Premios | Titular de aprobación, presupuesto por campaña y agregado, fechas, límites, condiciones objetivas de elegibilidad, países y edades, bases, tratamiento de datos y atención de incidencias. | Verificación automatizada de requisitos y revisión jurídica antes de una autorización separada del propietario. |
| Competición | Política de visibilidad y consentimiento, criterios de sanción, moderador, apelación, control de automatización, volumen previsto, periodicidad y monitoreo. | Se revisan carreras anómalas y se ensaya carga. Copa, normales y versiones incompatibles quedan separadas. |
| Operación | Responsable técnico, canal de incidencias, alertas, revisión de código, registro externo de auditoría, custodia de exportaciones y procedimiento de emergencia. | Se ensayan retirada de permisos, pausa de campaña, interrupción de validación y recuperación sin reabrir cupones. |

## Contrato mínimo de la sesión

El [adaptador de referencia](adaptador-ejemplo.cjs) se ejecuta **en el backend**. Implementar `identity.validateRequest(req)` usando el mecanismo vigente de DLA. Devuelve `null` para anónimo o una sesión verificada como la siguiente, con valores producidos por el anfitrión.

```js
return {
  opaqueUserId: cuenta.idInternoEstable,
  opaqueSessionId: sesion.idOpaco,
  expiresAtMs: sesion.vencimientoUtcMs,
  grants: permisosEfectivos,
  strongAuthentication: sesion.mfaVerificada === true,
  dashCsrf: sesion.secretoAleatorioParaDash
}
```

`opaqueUserId` y `opaqueSessionId` son cadenas no vacías. `grants` es un vector de cadenas, `expiresAtMs` un entero Unix en milisegundos y `dashCsrf` una cadena aleatoria privada de al menos 32 caracteres, distinta por sesión. `identity.logout(req,res)` revoca la sesión en origen e invalida la cookie. Determinar con DLA si se cierra toda la sesión web o se usa una delegación revocable de Dash. El cliente solo recibe el CSRF derivado y un identificador de cuenta del juego. No recibe el secreto base ni contraseñas.

Instanciar `connect({identity,env})` con un espacio de nombres estable y tres permisos distintos. Mantener ese espacio de nombres al desplegar revisiones para no separar perfiles. El adaptador elige administrador o empleado únicamente con segundo factor. Si falta ese factor el resultado se reduce al permiso de juego disponible o a ningún permiso. Revalidar el origen incluso al usar un proxy. Para backend en otro lenguaje reproducir el contrato de [API](API.md) y las reglas transaccionales, o aislar el verificador Node como servicio privado. No hay obligación de migrar el sistema de cuentas.

## Montaje en preproducción

1. Conservar `/dash/` para los estáticos. El ZIP web funciona solo como invitado en su estado de entrega. Para conectar el juego, añadir en el `head` del **index fuente** la etiqueta `<meta name="dla-api" content="/gestion-dash/api/">`. La ruta debe comenzar y terminar con barra, ser de mismo origen y usar HTTPS. Ejecutar `node qa/web.cjs` desde el paquete de integración antes de copiar el nuevo `web/dash/`. Cambiar solo el HTML compilado rompería la verificación de caché.
2. Hacer corresponder `/gestion-dash/api/` con los sufijos de [API.md](API.md). Adaptar las rutas en el backend anfitrión. No publicar el servidor HTTP de la maqueta ni exponer `test/login`, el acceso por clave, las muestras o la simulación de identidades. El juego comprueba la sesión al entrar. Sin sesión permanece como invitado y puede optar por crear una reserva de invitado verificable.
3. Si se expone el panel para ensayos privados en `/gestion-dash/panel/`, proteger la ruta y sus peticiones en el servidor. Ajustar su meta `dla-api` al mismo prefijo, montar `integracion/qr/jsQR.js` en `/gestion-dash/qr/jsQR.js` y `integracion/qr/qrcode.js` en `/qr/qrcode.js` para la cartera. Copiar sus licencias. El laboratorio local ya sirve ambas bibliotecas bajo `/qr/`. Permitir cámara solo al panel. Mantener el acceso manual.
4. Excluir API, administración, sesiones y QR personales de CDN, analítica y cachés. El cliente no debe usar el encabezado Host como autoridad detrás de un proxy. Establecer origen HTTPS canónico, cookies Secure y HttpOnly, política SameSite apropiada, CSRF y permisos por solicitud. El laboratorio está deliberadamente restringido a HTTP en bucle local.
5. Probar en la matriz de navegadores acordada, completar [operaciones](OPERACIONES.md) y revisar [seguridad](SEGURIDAD.md). Las variables de ejemplo no encienden promociones ni clasificaciones. Cualquier futura publicación real necesita autorización y una implementación de producción revisada.

## Qué queda listo para reutilizar

Se entregan el cliente estático, las reglas y el motor de repetición, plantillas de adaptador, SQL de referencia, pruebas, panel y cartera de ensayo. La web debe aportar las sesiones, la persistencia operativa y el control de acceso. El equipo de ventas debe validar la operación comercial. Los códigos `PRUEBA`, las estadísticas locales y los perfiles del laboratorio nunca deben migrarse al entorno real.
