# Pagos

Quilla cobra de tres maneras. Por defecto no cobra nada: el pago es simulado y no hace falta configurar nada.

| Modo               | Cuándo usarlo                                | Variables                                                    |
| ------------------ | -------------------------------------------- | ------------------------------------------------------------ |
| Simulado (defecto) | Probar, enseñar y desarrollar sin cuentas    | Ninguna                                                      |
| Stripe en pruebas  | Ver el cobro completo con tarjetas de prueba | `PAYMENTS_PROVIDER=stripe`, clave `sk_test_…`                |
| Stripe real        | Cobrar de verdad a clientes                  | Lo anterior con clave `sk_live_…` y `STRIPE_ALLOW_LIVE=true` |

> **Estado.** El modo Stripe está escrito siguiendo la documentación de Stripe y cubierto por pruebas unitarias con eventos construidos a mano. **Todavía no se ha verificado contra una cuenta real de Stripe.** Si lo pruebas y algo falla, abre una incidencia o una PR: son bienvenidas.

## Variables

Se ponen en `apps/web/.env.local` (ver `.env.example`).

| Variable                | Qué es                                                                                                                    |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `PAYMENTS_PROVIDER`     | `demo` (defecto) o `stripe`. Cualquier otro valor es un error.                                                            |
| `STRIPE_SECRET_KEY`     | Clave secreta: `sk_test_…` en pruebas, `sk_live_…` en real.                                                               |
| `STRIPE_WEBHOOK_SECRET` | Secreto del endpoint del webhook (`whsec_…`).                                                                             |
| `PUBLIC_URL`            | Dirección pública de la aplicación, sin barra final. Stripe devuelve aquí al cliente. Con cobros reales debe ser `https`. |
| `STRIPE_ALLOW_LIVE`     | Debe valer `true` para aceptar una clave `sk_live_…`. Sin él, el servidor se niega a arrancar.                            |

Sin variables, `pnpm install --frozen-lockfile && pnpm db:setup && pnpm dev` funciona sin conexión con el pago simulado.

**Nunca hay vuelta atrás silenciosa.** Si `PAYMENTS_PROVIDER=stripe` y falta algo o es inseguro (por ejemplo una clave real sin `STRIPE_ALLOW_LIVE=true`), el servidor no arranca y dice qué falta. Si la configuración falla después, el cliente ve el error; la aplicación nunca cae al pago simulado por su cuenta.

## Cómo funciona con Stripe

1. El cliente acepta el presupuesto. Se crea el contrato **pendiente y sin pago**; no hay ninguna llamada de red dentro de la transacción de la base de datos.
2. La aplicación crea una sesión de Stripe Checkout (modo `payment`, una línea con el importe, la moneda y el nombre del producto del presupuesto aceptado; metadatos con negocio, contrato y presupuesto; clave de idempotencia derivada del contrato) y lleva al cliente a Stripe.
3. Al volver a `/portal/agreements/<id>?pago=ok` el cliente ve «Pago en proceso». **Esa vuelta no registra nada.**
4. Stripe avisa a `POST /api/stripe/webhook`. La aplicación lee el cuerpo sin tocarlo, verifica la firma con `STRIPE_WEBHOOK_SECRET` y, para `checkout.session.completed` con `payment_status` `paid`, comprueba importe, moneda y negocio contra el presupuesto guardado. Si coincide registra el pago (proveedor `stripe`, clave del evento = id del evento de Stripe, así que un reenvío se ignora), anota la auditoría y deja un aviso «Pago recibido» en la bandeja de salida para el agente de correo.
5. La activación sigue siendo manual y exige un pago registrado, igual que en el modo simulado.

Si el pago está pendiente, el cliente ve **Pagar con tarjeta** en su contrato: abre una sesión nueva de Checkout para el mismo contrato. El equipo ve en el contrato si está pagado (`pagado con tarjeta`) o si falta el pago.

Si un cliente completara dos sesiones para el mismo contrato, la aplicación conserva el primer pago, deja una entrada de auditoría y el equipo debe reembolsar el segundo desde Stripe.

## Crear el webhook

**En Stripe (pruebas o real).** Desarrolladores → Webhooks → Añadir endpoint. URL: `<PUBLIC_URL>/api/stripe/webhook`. Evento: `checkout.session.completed`. Copia el «Signing secret» (`whsec_…`) en `STRIPE_WEBHOOK_SECRET`.

**En local, con la CLI de Stripe.**

```sh
stripe listen --forward-to localhost:3210/api/stripe/webhook
```

La CLI imprime un `whsec_…` propio de esa sesión; úsalo como `STRIPE_WEBHOOK_SECRET`. Pon `PUBLIC_URL=http://localhost:3210` y paga con la tarjeta de prueba `4242 4242 4242 4242`.

## Reembolsos y cancelaciones

Un contrato pagado con Stripe **no se puede cancelar desde la aplicación**: Quilla no devuelve dinero. Para anularlo, el equipo reembolsa el pago desde el panel de Stripe y avisa al cliente. Un contrato sin pago sí se puede cancelar antes de activarlo.

## Qué no hace

Reembolsos, suscripciones, impuestos, métodos de pago asíncronos distintos de la tarjeta y varios negocios con claves distintas. El pago se registra por el webhook; si tu endpoint no es accesible desde Stripe, el contrato queda pendiente de pago aunque el cliente haya pagado. Las facturas se emiten aparte, con BeeL.: ver [Facturas](invoicing.md).
