# Contrato HTTP de DLA Dash V10

API 2.0 · reglas `10.0` · esquema de juego 4 · distribución privada `v10.1`. Este contrato describe la implementación de referencia. Las rutas se muestran como sufijos de `/api/` en el laboratorio y se pueden montar, por ejemplo, bajo `/gestion-dash/api/` en el backend anfitrión. La [guía de integración](REQUISITOS_INTEGRACION_DLA.md) distingue las dos configuraciones.

## Transporte

- El cliente consulta `GET session` con credenciales del mismo origen y sin caché. Los demás métodos son POST. Enviar `Content-Type: application/json` y un objeto JSON de hasta 262.144 bytes, sin parámetros en la URL. Enviar `X-CSRF` con el valor de la sesión en toda operación autenticada, incluidas lecturas POST. El navegador aporta Origin. Se rechazan orígenes ajenos, campos inesperados y cuerpos comprimidos. El navegador nunca elige el usuario del perfil.
- Respuesta 200 y JSON, excepto `admin/export` que retorna CSV. `DLA-API-Version: 2.0` y `Cache-Control: no-store, private`. Fechas en milisegundos UTC. Importes comerciales en centavos enteros. Monedas y fichas enteras. El saldo de monedas no tiene equivalencia en dinero.
- Error JSON `{"error":"mensaje"}`. 400 indica formato no válido, 401 sesión ausente o vencida, 403 permiso, origen o CSRF rechazado, 404 recurso no disponible, 405 método, 409 conflicto de revisión, estado, unicidad o repetición, 413 tamaño, 415 tipo, 422 regla de dominio, 429 cuota, 500 integridad o error interno y 503 verificador ocupado o interrumpido. Ante 401/403 salir de la vista sensible. Ante 409 volver a consultar el estado antes de decidir. Reintentar un fallo incierto de red con el mismo cuerpo e identificador. No repetir una compra como una nueva orden para resolver una respuesta perdida.

## Sesión y perfil

| Sufijo | Entrada | Resultado |
|---|---|---|
| `session` | GET sin cuerpo | `{user:null\|{uid,role},csrf,expires,apiVersion,rules,linkable,test}`. `uid` de jugador es un UUID estable. No usar como credencial. |
| `guest/verified` | `{}` de visitante sin sesión | `{role:"guest"}` y cookies HttpOnly de sesión y reserva. Ventana de vinculación de siete días. |
| `logout` | `{}` | `{ok:true}` tras revocar. |
| `profile` | `{}` de jugador o invitado verificable | Vista completa `V` definida debajo. |
| `link` | `{confirm:true}` de jugador | Vista `V` mediante reasignación única del libro del invitado verificado a una cuenta vacía. |
| `test/login` y `guest` | Solo laboratorio sin proveedor. `{as,key}` o `{}` | Sesión sintética. Prohibidos en el montaje real. |

La vista `V` devuelve `rev`, `identity`, `profile`, `wallet`, `provinceRecords`, `active` y `archive`. `active` contiene `id,started` o es nulo. `archive` es un resumen no competitivo o nulo. `provinceRecords` incluye `map,score,meters`. `identity` incluye `alias,team,visible,moderated,price,lockedUntil`. El perfil incluye `coins,tickets,owned,equipped,fragments,upgrades,level,done,active,stats,heroes,earned,opened,record` y preferencias. El `active` dentro del perfil contiene misiones. El del nivel superior indica una carrera abierta.

La cartera `wallet` contiene `pending` (ID de cajas en orden), `history` (hasta 250 aperturas recientes), `terms` y `coupons`. El cupón se representa por `id,code,owner,runId,boxId,campaign,revision,sku,product,box,cents,created,expires,state,terms` y datos de canje cuando correspondan. Estados `available,redeemed,expired,revoked`. El QR solo codifica `code`. No existe un endpoint de edición de cartera.

## Órdenes económicas

Cuerpo obligatorio `{rev,op,data}`. `rev` es la última revisión leída. `op` es aleatorio por intención, de 22 a 64 caracteres alfanuméricos, guiones o guiones bajos. El juego envía 32 dígitos hexadecimales. Repetir exactamente la misma serialización y orden de propiedades. Clave única por perfil y operación. El resultado contiene `V` y `receipt`. Una repetición devuelve la vista **actual** y el recibo original con `repeated:true`. Las órdenes requieren que no haya partida abierta. Toda transición económica se confirma en una transacción.

| Sufijo | Objeto `data` | Validación y efecto |
|---|---|---|
| `preferences` | `{city,actor,quality,fx,music,mute,alias,team}` | Territorio 0–15, actor 0 Dani o 1 Leo, calidad 0–2, volúmenes 0–100, mute booleano, apodo y equipo −1 o 0–15. No permite renombrar un apodo reservado. |
| `identity` | `{alias,team,price,visible}` | Primera elección gratis. El cambio requiere confirmar 50000. El precio se recalcula. Ver [moderación y representación](IDENTIDAD.md). |
| `upgrade` | `{key,target}` | Siguiente nivel 1–5 para `bike,magnet,shield,turbo,double,box`. |
| `skin` | `{hero,id,method}` | Héroe 0 o 1, diseño 0–10. La compra con `coins` cubre 1–10. El canje `fragments` con crédito anterior si falta cubre únicamente 1–5. Usar `equip` solo para un diseño adquirido o el original gratuito (0). |
| `open` | `{first,amount}` | Primer ID pendiente, cantidad 1–500 sin superar las disponibles. El servidor determina los premios, aplica conversiones, verifica titular y actualiza perfil, libro y auditoría. |
| `archive` | `{metres,best,goals,runs,hero,city}` | Solo registrado. Enteros no negativos, máximo 288 objetivos. Conserva una ficha única sin efecto en recursos, cupones ni tabla. |

Los recibos de compras reflejan variaciones firmadas de saldo y, para skins, `fragments,tickets,converted`. El recibo de apertura contiene `amount,coins,coupons,drops`. Cada fila de `drops` lleva `hero,id,amount,converted`. La etiqueta interna histórica `kind:"tickets"` junto a `hero` y `skin` representa un lote específico en el libro de V10. `profile.tickets` se reserva al crédito anterior. Ver [economía](ECONOMIA.md).

### Compatibilidad del inventario con V10.1

El identificador de cada diseño es el par de enteros `(hero,id)`. El servidor resuelve la rareza y el precio. `owned` y `equipped` admiten 0–10. La matriz `fragments` permanece en dos filas de seis enteros (índice cero reservado). Las cajas y sus recibos de fichas mantienen los identificadores 1–5. Un intento de canje con fichas para 6–10 devuelve 400 sin consumir crédito. El informe administrativo `skins` incorpora el nombre `design` para distinguir diseños del mismo personaje y rareza. En el CSV esta columna va al final.

## Carrera y competición

1. `start` recibe `{rev,op,rules:"10.0",settings,equal}`. `settings` tiene la forma de `preferences.data`. `equal:true` elige Copa. Los clientes V10 siempre envían todos los campos. Se conserva compatibilidad con salidas antiguas que omiten op, rules o equal. Devolver `{id,nonce,seed,equal,contract,rev,version,expires}`. La salida reserva el perfil y guarda su instantánea. Una repetición de la misma operación, sesión y proceso mientras siga activa recupera la reserva. No enviar el nonce en URL ni registrarlo.
2. `finish` recibe `{nonce,ticks,inputs,retire}`. La secuencia `inputs` usa pares `[tick,accion]`. Las acciones admitidas son −1, 1, `"jump"` o `"slide"`. Los ticks están ordenados de 0 a `ticks−1`. Máximo un movimiento lateral y uno vertical por paso, 14 entradas por segundo y 12.000 en total. Hay 120 pasos por segundo, un máximo de 216.000 pasos y 45 minutos de vigencia de la reserva. El servidor exige que haya transcurrido la duración simulada con 180 ms de tolerancia, controla hasta cuatro intentos y reproduce hasta captura o retirada. La transacción final vuelve a comprobar sesión, revisión y estado. Responde con `V` y `receipt:{id,score,boxes,coins}`. Una repetición idéntica recupera el recibo y otra distinta falla.
3. `cancel` recibe `{id}`, invalida una reserva propia todavía activa sin acreditar y devuelve `V`. La retirada normal usa `finish` con `retire:true`. Las carreras retiradas no clasifican.
4. `ranking` recibe `{period,metric,group,map}`. Período `week,month,all`, métrica `points,skill,equal`, agrupación `province,individual,map`. `map` es nulo o 0–15 para filtrar un mapa. Devuelve `{public:false,test:true,rows}` con `alias,team,map,hero,level,points,skill,at`. [Reglas de clasificación](IDENTIDAD.md). No hay escritura de posiciones ni endpoint público abierto.

## Mostrador y administración

| Sufijo | Cuerpo | Respuesta y permiso |
|---|---|---|
| `staff/query` | `{code}` | Empleado o administrador. `{coupon,ticket,until}`, autorización temporal vinculada a sesión y empleado durante dos minutos como máximo. Consultar no consume. |
| `staff/redeem` | `{ticket,owner,reference,confirm:true}` | Mismos roles. Referencia de 1–64 caracteres alfanuméricos con punto, guion, barra o guion bajo. Uso único por operación y cupón. Reconsultar ante incertidumbre. |
| `admin/accounts` | `{search}` | Solo administrador. Hasta 50 resultados con alias, perfil, cuenta y revisión. |
| `admin/alias` | `{uid}` o `{uid,rev,alias,reason,op}` | Historial o corrección sin coste. UUID interno del perfil y motivo de 8–180 caracteres. |
| `admin/campaigns` | `{}` | Historial, política fija y plantilla `defaults`. |
| `admin/configure` | Copia de `defaults` o configuración vigente editada | Devuelve revisión confirmada. No acepta campos de pesos, porcentajes ni emisión directa. |
| `admin/revoke` | `{id,reason}` | Revocación terminal con motivo de 5–200 caracteres. |
| `admin/stats` | Filtros opcionales `from,to,campaign,sku,state` | Indicadores, auditoría y agregados. No se mide al invitado que juega solo en navegador. |
| `admin/export` | Filtros anteriores más `table` | CSV de `coupons,audit,ranking,rewards,summary,provinces,maps,heroes,skins`. Uso restringido. |
| `admin/simulate` | `{}` o `{a,b}` a partir de `defaults` | Estimación con pesos fijos, sin emitir premios. |

La configuración exige exactamente `id,revision,name,active,start,end,ttlDays,budget,maximum,perPlayer,minLevel,limits,products,enabled,rules,eligibility,terms`. Para crear usar `id:null,revision:0`. Para editar reenviar la revisión vigente. Presupuesto de 500 a 100000 centavos, máximo 200 unidades, vigencia 1–90 días y campaña de hasta 366 días. Los tres vectores usan orden fijo de tamaños 12, 14, 16, 18, 15. Cada producto requiere su par autorizado `{id,cents}` o `null` si se desactiva. Ver [validación de premios](PREMIOS.md) y [procedimiento del panel](PANEL.md).

Los ejemplos ejecutables de llamadas, errores y reintentos están en [pruebas.cjs](pruebas.cjs) y [pruebas de panel](pruebas-panel.cjs). El contrato no incorpora operaciones de alta de clientes, cambios de saldo arbitrarios, edición de pesos, impresión de cupones, reactivación o publicación.
