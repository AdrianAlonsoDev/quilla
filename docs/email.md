# Correo de avisos

Quilla prepara avisos para el cliente (por ejemplo, «Tu contrato está pendiente de activación»). Cada aviso se guarda primero en la bandeja de salida (**Avisos preparados**, solo para el equipo) y después se envía por un proveedor de correo.

## Cómo funciona

1. Una acción (aceptar un presupuesto, crear una solicitud...) guarda el aviso en la base de datos dentro de su transacción.
2. Cuando la transacción ya ha terminado, el servidor envía en segundo plano los avisos pendientes. Nunca se llama a la red dentro de una transacción SQL.
3. Si el proveedor acepta el aviso, se marca como enviado. Si falla, **sigue pendiente** y la página de avisos muestra el motivo del último intento.
4. El equipo puede reintentar a mano con el botón **Enviar avisos pendientes** de `/desk/outbox`.

Los avisos se envían de uno en uno y en el orden en que se prepararon. Con Resend, cada aviso usa su identificador como clave de idempotencia, así que un reintento tras una respuesta perdida no duplica el correo.

## Proveedores

| `EMAIL_PROVIDER` | Qué hace                                                                                                                     |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `console`        | Valor por defecto. Escribe el correo en la consola del servidor. Funciona sin conexión y sin cuenta. Marca el aviso enviado. |
| `resend`         | Envía con la API de [Resend](https://resend.com) mediante `fetch`. No añade dependencias.                                    |

Cualquier otro valor deja los avisos pendientes y la página de avisos explica que el proveedor no existe.

## Variables de entorno

| Variable         | Cuándo       | Para qué                                                                                                                 |
| ---------------- | ------------ | ------------------------------------------------------------------------------------------------------------------------ |
| `EMAIL_PROVIDER` | opcional     | `console` (por defecto) o `resend`.                                                                                      |
| `RESEND_API_KEY` | con `resend` | Clave de API de Resend. Nunca va al repositorio.                                                                         |
| `EMAIL_FROM`     | con `resend` | Dirección remitente en un dominio verificado en Resend. Acepta `avisos@tu-dominio.es` o `Nombre <avisos@tu-dominio.es>`. |

Si solo pones la dirección, Quilla le añade delante el nombre del negocio (la marca configurada en «Adáptalo a tu negocio»).

## Pasar a Resend

1. Crea una cuenta en Resend y verifica el dominio desde el que quieres enviar.
2. Crea una clave de API con permiso de envío.
3. Copia `.env.example` a `apps/web/.env.local` y rellena:

   ```
   EMAIL_PROVIDER=resend
   RESEND_API_KEY=re_...
   EMAIL_FROM=avisos@tu-dominio.es
   ```

4. Reinicia el servidor (`pnpm dev` o `pnpm start`).
5. Entra como equipo, abre **Avisos preparados** y pulsa **Enviar avisos pendientes**. Los avisos anteriores que seguían pendientes se envían en ese momento.

Si falta la clave o el remitente, no se pierde nada: los avisos quedan pendientes y la página dice qué variable falta.

## El correo

Es un HTML sencillo de una columna, con el nombre del negocio arriba (y su color de acento en una línea fina), el asunto como título, el texto del aviso y una nota al pie. Siempre se envía también la versión en texto plano. El texto del aviso se escapa: no se interpreta como HTML.

## Para desarrolladores

- `packages/application/src/mail/` contiene la interfaz `MailProvider`, los proveedores `console` y `resend`, la plantilla y `NoticeDispatcher`.
- `NoticeDispatcher.sendPending(workspaceId)` se ejecuta de una en una (no hay dos envíos a la vez) y nunca lanza por un fallo del proveedor: lo guarda en el aviso.
- La migración 6 añade `sent_at` y `last_error` a la tabla `outbox`.
- Para añadir otro proveedor, implementa `MailProvider` y elígelo en `mailProviderFromEnv`.
