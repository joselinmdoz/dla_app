# DLA Dash V10.1 · Informe de entrega

**17 de diciembre de 2026 · Pruebas locales con perfiles ficticios.** La compilación estática de invitado es `8a8073d6a0ad1a247411`. Los valores de este informe se refieren a los archivos entregados. Si se configura la API y se recompila, cambian las huellas.

## Qué recibe DLA

- Cliente web de 76 archivos, 3.103.631 bytes extraídos frente a 3.042.948 en V10.0.2. El aumento es de 60.683 bytes, aproximadamente 2 %. La PWA prepara 71 recursos.
- Dani y Leo conservan las dos apariencias gratuitas y las diez anteriores. Los diez trajes de Aventuras usan monedas en esta edición. Se mantienen los precios por rareza y la distribución anterior de fichas. El manifiesto privado `Catalogo-DLA-Aventuras.json` contiene las veinte decisiones de conservación. Las claves internas antiguas preservan la compatibilidad con inventarios.
- Se incluyen los fuentes del juego y el laboratorio de integración en el ZIP privado. El estático sale con el acceso de invitado. Las cuentas de la agencia requieren el adaptador de su servidor. El panel privado de referencia opera con datos ficticios y premios de prueba.

## Pruebas realizadas

| Comprobación | Resultado y evidencia en el ZIP de integración |
| --- | --- |
| Contenido estático | Los archivos coinciden con las fuentes y las huellas, la caché se regenera y el cliente distribuible queda separado de las herramientas locales. Se validaron los 20 precios y los 22 diseños en `qa/v101/integridad.json`. |
| Colección | Edge con perfiles aislados, catálogo completo y cancelación y compra de cada traje nuevo. Persistencia, canje anterior, fondos insuficientes y reintentos. Comprobaciones de interfaz a 320×568, 390×844, 844×390 y 1366×768. Datos y capturas en `qa/v101/vestuario.json` y `qa/v101/vestuario-*.jpg`. |
| Paso desde V10.0.2 | Mismo origen local y ruta /dash/. Se aplazó el cambio durante la carrera, se confirmó en el menú y se mantuvo una caché ajena. Coincidieron los campos probados del inventario, monedas, tickets, fichas, misiones, estadísticas, preferencias, récord y mejoras. Tras tres cargas sin red, Dragón Imperial quedó comprado y equipado. Ver `qa/v101/actualizacion-web.json` y capturas adjuntas en esa carpeta. |
| Navegadores móviles emulados | WebKit 26 con perfil iPhone 13 y Edge 159 con perfil Pixel 7. Compra de ambos trajes míticos, recarga y carrera con Fénix y La Jefa Bruja. Sin errores detectados en ese recorrido. Recursos locales interceptados y Service Worker desactivado en esta comprobación. Ver `qa/v101/movil-final.json`. |
| Economía y cuentas | Prueba de los diez trajes nuevos en la API de referencia, concurrencia y sesiones, reproducción de carreras, persistencia y revisión de inventario. Las 400 posiciones comprobadas de probabilidad de fichas se reparten entre los cinco diseños anteriores de cada personaje. Ver `integracion/pruebas-vestuario.cjs`, `qa/v10/api.json` y `qa/v10/economia/reglas.json`. |
| Integración local | Pruebas de permisos, identidad, comercio, premios de laboratorio, panel, QR simulado, sincronización, respaldo y PWA. Evidencia en `qa/v10/`. Los estudios previos de pista y precios son referencias económicas, no mediciones de jugadores reales. |

## Cómo repetir

En una copia privada limpia, desde su raíz y con Node.js 24, ejecutar lo siguiente antes de editar la configuración del cliente.

```text
node qa/v101/integridad.cjs
node integracion/pruebas-vestuario.cjs
node integracion/pruebas.cjs
node integracion/pruebas-premios.cjs
node qa/v10/economia/reglas.cjs
```

Para la parte visual, preparar un entorno de desarrollo con Edge, playwright-core 1.56.1 y su motor WebKit. Se puede indicar la ubicación de Edge con DLA_QA_EDGE. La prueba de transición necesita una copia separada de la carpeta pública anterior y acepta rutas absolutas.

```text
node qa/v101/vestuario.cjs
node qa/v101/movil-final.cjs
node qa/v101/actualizacion-web.cjs "RUTA_ANTERIOR/dash" "web/dash"
```

Estas pruebas regeneran informes o capturas dentro de la copia privada. Mantener la entrega original como referencia. Para el resto de comprobaciones consultar `integracion/OPERACIONES.md`.

## Pendientes antes del cambio en producción

Verificar en la infraestructura de destino la ruta, el proxy, la política de seguridad, el CDN, las sesiones y el esquema real de datos. Ensayar la restauración, probar Safari y Android en dispositivos físicos y comprobar la cámara real del escáner si se usa el panel. No se ha accedido a la web de DLA ni se han usado datos reales. Estas pruebas no certifican el rendimiento de un teléfono físico, la seguridad de un despliegue ajeno ni autorizan promociones comerciales.
