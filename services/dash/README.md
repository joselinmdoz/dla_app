# DLA Dash independiente

Servicio Node con PostgreSQL propio. Guía de configuración, despliegue,
actualización, salvas y recuperación: [DASH_DEPLOYMENT.md](../../DASH_DEPLOYMENT.md).

- `server.cjs`: HTTP, acceso con DLA, API y archivos públicos.
- `domain/`: reglas asíncronas adaptadas a PostgreSQL y motor de verificación.
- `migrations/`: esquema de persistencia exclusivo del juego.
- `game/src/`: cliente y reglas compartidas con el motor.
- `game/integracion/`: laboratorio recibido, conservado como referencia; no se despliega.
- `game/web/`: PWA generada por `npm run build`; no editar ni versionar.
- `test/`: integración con una base PostgreSQL desechable.

Las imágenes de producción solo contienen la aplicación, las reglas y la PWA.
Los premios de esta integración son virtuales; no habilita los cupones del laboratorio.
