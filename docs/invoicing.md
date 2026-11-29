# Facturas

Quilla puede emitir una factura por cada contrato pagado a través de [BeeL.](https://beel.es), que la numera, genera el PDF con el QR de Veri\*Factu y la remite a la AEAT. Por defecto no emite ninguna: hace falta configurarlo.

| `INVOICING_PROVIDER` | Qué hace                                                         |
| -------------------- | ---------------------------------------------------------------- |
| `none` (defecto)     | No emite facturas. Todo sigue como antes.                        |
| `beel`               | Emite una factura simplificada por cada pago con la API de BeeL. |

> **Estado.** La integración usa el SDK oficial (`@beel_es/sdk`) y está cubierta por pruebas con un proveedor simulado. Se ha recorrido contra el sandbox de BeeL. con el pago simulado: emite la factura, guarda su número y descarga el PDF. Con el pago de Stripe está cubierta por pruebas, pero no se ha recorrido contra una cuenta real. Pruébala primero con una clave de sandbox: es gratis, no pide tarjeta y lo que emite va al entorno de pruebas de la AEAT, sin validez fiscal.

## Variables

Se ponen en `apps/web/.env.local` (ver `.env.example`).

| Variable             | Qué es                                                                                                       |
| -------------------- | ------------------------------------------------------------------------------------------------------------ |
| `INVOICING_PROVIDER` | `none` (defecto) o `beel`. Cualquier otro valor es un error.                                                 |
| `BEEL_API_KEY`       | Clave de la API: `beel_sk_test_…` en sandbox, `beel_sk_live_…` en producción. Se crea en Ajustes → API keys. |
| `BEEL_COMPANY_ID`    | Identificador de la empresa (NIF) que factura, tal como aparece en BeeL.                                     |
| `BEEL_VAT_RATE`      | IVA incluido en tus precios: `21` (defecto), `10` o `4`.                                                     |
| `BEEL_ALLOW_LIVE`    | Debe valer `true` para aceptar una clave `beel_sk_live_…`.                                                   |

**Producción solo con cobros reales.** Una clave `beel_sk_live_…` exige `BEEL_ALLOW_LIVE=true` y `PAYMENTS_PROVIDER=stripe`: una factura de producción llega a la AEAT y no se puede borrar, y un pago simulado no se factura. Con una clave de sandbox sí puedes combinarla con el pago simulado para recorrer el flujo entero sin Stripe.

**Cada factura recuerda su entorno.** Una factura preparada con una clave de sandbox solo se emite con una clave de sandbox, y una de producción solo con una de producción. Si pasas de sandbox a producción, lo que quedó pendiente en sandbox no se emite nunca contra la AEAT real: el contrato lo indica. Con una clave de producción, un pago simulado no prepara factura.

**Nunca hay vuelta atrás silenciosa.** Si `INVOICING_PROVIDER=beel` y falta algo, Quilla sigue preparando las facturas y las deja pendientes con el motivo a la vista en el contrato. No pasa a "sin facturas" por su cuenta.

## Cómo funciona

1. Se registra un pago: el simulado al aceptar el presupuesto, o el de tarjeta cuando llega el aviso firmado de Stripe. **En la misma transacción** se prepara la factura del contrato con lo que dice el presupuesto aceptado: producto, referencia del contrato, periodo e importe. La factura se guarda junto con el pago o no se guarda ninguno de los dos.
2. Cuando la transacción ya ha terminado, el servidor emite en segundo plano las facturas pendientes: tras aceptar un presupuesto con pago simulado y tras el aviso de Stripe. Nunca se llama a la red dentro de una transacción SQL.
3. Si BeeL. la emite, el contrato guarda su número. Si falla, **sigue pendiente** y el equipo ve el motivo del último intento en el contrato, con el botón **Emitir facturas pendientes**.
4. El cliente y el equipo descargan el PDF desde el contrato (botón **Factura**). El enlace se pide a BeeL. en cada clic porque caduca a los pocos minutos.

**Una factura por contrato, aunque se reintente.** Cada factura lleva como referencia externa el identificador del contrato, y BeeL. guarda como mucho una factura por referencia. Un reintento después de una respuesta perdida devuelve la factura que ya existe, nunca emite otra. Además, la tabla `invoices` admite una sola fila por contrato.

**Lo emitido no cambia.** El contenido de la factura no se puede modificar, una factura emitida es definitiva y ninguna se borra: lo impiden disparadores de SQL, igual que con los pagos.

## Qué factura

Una **factura simplificada** (un ticket) por contrato, con una línea por el importe pagado, IVA incluido. BeeL. calcula la base y la cuota hacia atrás para que sumen exactamente ese total. Quilla no guarda NIF ni domicilio fiscal de sus clientes, así que no hay destinatario identificado.

Ten en cuenta los límites de la factura simplificada:

- Nunca por encima de 3.000 €, IVA incluido ([SIM-001](https://docs.beel.es/rules/simplified#sim-001)). BeeL. la rechaza y el contrato muestra el motivo.
- Por encima de 400 €, solo para las actividades del artículo 4.2 del Reglamento de facturación, como el comercio minorista ([SIM-002](https://docs.beel.es/rules/simplified#sim-002)). Esto te toca comprobarlo a ti.

**El seguro de ejemplo no es el caso.** Las operaciones de seguro están exentas de IVA y, en general, no obligan a facturar. Esta integración está pensada para negocios que facturan sus servicios con IVA. Confirma tus obligaciones con tu asesor.

## Cancelaciones y reembolsos

Un contrato con factura **no se puede cancelar desde la aplicación**. Para anularlo, el equipo devuelve el pago, emite una factura rectificativa (en BeeL., desde su panel) y avisa al cliente. Un pago con tarjeta que llega para un contrato ya cancelado no se factura: se devuelve desde Stripe.

## Empezar con BeeL. desde cero

Todo esto se hace en el sandbox, que es gratis, no pide tarjeta y no caduca.

1. **Crea una cuenta** en [app.beel.es](https://app.beel.es).
2. **Da de alta en modo Test la empresa que factura** (su NIF y su domicilio fiscal). El NIF tiene que existir en el censo de la AEAT, también en el sandbox.
3. **Crea una clave de API** en [Ajustes → API keys](https://app.beel.es/ajustes/api-keys): entorno sandbox y, como mínimo, los permisos `invoices:write` e `invoices:read`. Añade `companies:list` si vas a usar el paso 4. Cópiala al crearla: solo se muestra una vez.
4. **Busca el identificador de la empresa.** Con la clave en `BEEL_API_KEY`:

   ```sh
   curl https://app.beel.es/api/v1/me/identity -H "Authorization: Bearer $BEEL_API_KEY"
   # → data.account_id
   curl https://app.beel.es/api/v1/accounts/<account_id>/companies -H "Authorization: Bearer $BEEL_API_KEY"
   # → data.companies[].id es el BEEL_COMPANY_ID
   ```

5. **Rellena `apps/web/.env.local`** (no va al repositorio):

   ```
   INVOICING_PROVIDER=beel
   BEEL_API_KEY=beel_sk_test_...
   BEEL_COMPANY_ID=...
   BEEL_VAT_RATE=21
   ```

6. **Reinicia el servidor** (`pnpm dev` o `pnpm start`), contrata como cliente y abre el contrato: verás su número de factura y el botón **Factura**. La factura aparece también en el panel de BeeL., en el entorno de pruebas.

Para facturar de verdad, activa la empresa en producción desde el panel de BeeL., crea una clave `beel_sk_live_…`, configura los pagos con Stripe (ver [Pagos](payments.md)) y añade `BEEL_ALLOW_LIVE=true`. Más detalle en la [documentación de BeeL.](https://docs.beel.es).

## Qué no hace

Facturas completas con NIF del cliente, operaciones exentas o con varios tipos de IVA, rectificativas desde la app y facturas de pagos registrados antes de activar la facturación. Las facturas se emiten cuando llega un pago; si BeeL. no responde, quedan pendientes hasta el siguiente pago o hasta que el equipo pulse **Emitir facturas pendientes**.

## Para desarrolladores

- `packages/application/src/invoicing/` contiene la configuración (`invoicingConfig`), la interfaz `InvoicingProvider` e `InvoiceDispatcher`.
- `apps/web/src/server/invoicing/` contiene el proveedor de BeeL. con el SDK oficial y el cuerpo de la factura (`invoiceBody`, puro y probado sin red).
- `InvoiceDispatcher.issuePending(workspaceId)` se ejecuta de una en una (no hay dos emisiones a la vez), solo toma las facturas del entorno de su proveedor y nunca lanza por un fallo del proveedor: lo guarda en la factura.
- La migración 7 añade la tabla `invoices`, con el entorno (`test` o `live`) de cada factura. No crea facturas para los pagos anteriores.
- Para añadir otro proveedor, implementa `InvoicingProvider` (con su `environment`) y elígelo en `invoicingProviderFromEnv`.
