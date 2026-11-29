<div align="center">

# Quilla

**Quilla es un CRM de código abierto: presupuestos, contratos, incidencias y chat con tus clientes, listo para adaptarlo a tu negocio.**

[Pruébalo](#pruébalo-en-cuatro-comandos) · [Qué hay dentro](#qué-hay-dentro) · [Adáptalo a tu negocio](#adáptalo-a-tu-negocio) · [Para desarrolladores](#para-desarrolladores) · [Alcance](#alcance)

![Licencia MIT](https://img.shields.io/badge/licencia-MIT-111111)
![Node 22](https://img.shields.io/badge/node-22-111111)
![Next.js 16](https://img.shields.io/badge/next.js-16-111111)
![TypeScript](https://img.shields.io/badge/typescript-estricto-111111)
![SQLite](https://img.shields.io/badge/sqlite-sin%20servidor-111111)

![Portada de la aseguradora de ejemplo: titular «Asegura tu viaje de trabajo a puerto» y la calculadora de precio sobre el cielo, con España a España, cinco días y 39,50 €](docs/readme/portada.png)

</div>

Una aseguradora de ejemplo con las tres caras de un negocio de verdad. La web pública te da el precio del viaje antes de pedirte un solo dato, el área de cliente lleva la contratación en cinco pasos y cobra con tarjeta a través de Stripe, y el panel del equipo abre con las pólizas en vigor, lo cobrado y lo que falta por atender. Arranca con un mes de actividad dentro: catorce clientes, catorce pólizas en distintos estados, un siniestro en revisión y una conversación a medias.

Nació de un proyecto real. Todo lo que ves aquí es de ejemplo: datos ficticios y ninguna póliza real. Si no configuras nada, el pago es simulado; con tus claves de Stripe cobra de verdad.

## Pruébalo en cuatro comandos

Necesitas **Node 22** (22.23.3 o posterior de esa línea) y **pnpm 11.3**. Hace falta pnpm: npm y yarn no sirven. Si no lo tienes, basta con ejecutar `corepack enable`, que viene con Node 22 y prepara la versión correcta de pnpm. SQLite viene con Node, así que no hace falta Docker, ni tarjeta, ni cuenta en ningún servicio.

```sh
git clone https://github.com/AdrianAlonsoDev/quilla.git && cd quilla
pnpm install --frozen-lockfile
pnpm db:setup
pnpm dev
```

Abre **http://localhost:3210**, calcula un viaje y pulsa «Contratar ahora», o entra directamente con una de estas cuentas:

| Entrar como                 | Correo             |
| --------------------------- | ------------------ |
| Administrador / propietario | `team@quilla.test` |
| Cliente                     | `mira@quilla.test` |
| Otro cliente                | `elio@quilla.test` |

Contraseña de las tres: `SetSail2026!`

`pnpm db:setup` crea el negocio de ejemplo solo en una instalación nueva. Si la tuya ya existe no la toca, y `pnpm db:reset` la deja como recién instalada. [Instalación, recorrido y solución de problemas](docs/getting-started.md).

## Qué hay dentro

### 1. El cliente contrata

Viaje, profesional, resumen, presupuesto y pago, simulado o con tarjeta. El precio sale de la ruta y de los días con las mismas tarifas que enseña la portada, y el viaje que calculaste allí llega ya relleno al primer paso.

![Área de cliente: resumen de un viaje profesional entre dos países, con puerto, buque, fechas y el precio estimado](docs/screenshots/maritime/customer-review.png)

### 2. El administrador gestiona

Al entrar ve el negocio de un vistazo: pólizas en vigor, lo cobrado en los últimos 30 días y siniestros en curso. Debajo está Pendientes, con lo que espera al equipo y lo más antiguo primero. El menú es el del trabajo de cada día: Pendientes, Presupuestos, Pólizas, Siniestros, Mensajes y Clientes.

![Espacio del equipo en tema oscuro: el menú, las cifras del negocio y la cola de pendientes con una póliza por activar, un siniestro en revisión y una consulta sin responder](docs/screenshots/maritime/team-pending.png)

### 3. El cobro, el recibo y los avisos

Con Stripe configurado, el cliente paga con tarjeta en la página de pago de Stripe, y Quilla da el pago por bueno solo cuando Stripe lo confirma con su aviso firmado. Después el equipo revisa los datos y activa la póliza. Cada pago tiene su recibo para imprimir o guardar en PDF, y los avisos al cliente (presupuesto listo, pago recibido, respuestas del equipo) salen por correo con Resend o, por defecto, se escriben en la consola del servidor.

| Modo                   | Qué hace                                        | Qué necesitas                                       |
| ---------------------- | ----------------------------------------------- | --------------------------------------------------- |
| Simulado (por defecto) | Acepta el pago sin cobrar, todo en tu ordenador | Nada                                                |
| Stripe en pruebas      | Cobra con las tarjetas de prueba de Stripe      | `PAYMENTS_PROVIDER=stripe` y tus claves `sk_test_`  |
| Stripe real            | Cobra dinero de verdad                          | Claves `sk_live_`, `STRIPE_ALLOW_LIVE=true` y https |

Con [BeeL.](https://beel.es) configurado, cada pago emite además su factura simplificada con Veri\*Factu, una sola por contrato aunque se reintente, y el cliente la descarga desde su contrato. [Facturas](docs/invoicing.md).

Si Stripe está configurado y falla, Quilla enseña el error: nunca pasa a pago simulado por su cuenta. Está escrito siguiendo la documentación de Stripe y cubierto por pruebas, pero todavía no se ha probado contra una cuenta real; si algo falla, abre una issue o una PR. [Pagos](docs/payments.md) · [Correo](docs/email.md).

### 4. El chat

Cada siniestro guarda su conversación, sus documentos y las notas internas, que solo ve el equipo.

![Conversación de un siniestro: mensaje del cliente, respuesta del equipo, nota interna y un último mensaje sin contestar, junto a la póliza y los documentos](docs/screenshots/maritime/claim-conversation.png)

## Adáptalo a tu negocio

El propietario tiene, aparte del trabajo diario, la sección **Adáptalo a tu negocio**:

- **Plantillas.** El seguro marítimo, un taller de bicicletas y un seguro de coche como puntos de partida.
- **Editor visual.** Preguntas, precio, duración, condiciones y nombres. Guardas un borrador, lo pruebas y lo publicas, y lo que ya se contrató conserva sus condiciones.
- **Importar un PDF.** Sin IA aporta solo el nombre y el resumen. El resto se hereda de una plantilla y se revisa.

El menú toma sus nombres de lo publicado, así que un taller verá «Planes de mantenimiento» donde el seguro dice «Pólizas». Un servicio nuevo se suma al mismo negocio, y si conviven vocabularios distintos el menú usa nombres neutros. Un proceso distinto, como inventario, citas o renovaciones, necesita reglas nuevas en el código además de otros nombres. [Cómo adaptarlo](docs/templates.md).

## Para desarrolladores

**Intenta romperlo.** En `/prueba` hay cinco intentos sobre una instalación temporal: entrar en lo de otro cliente, dejar una aceptación a medias, cambiar un precio ya aceptado, duplicar un envío y pisar una edición más reciente. Detrás están las cinco garantías: permisos comprobados en el servidor, aceptación atómica, historial que no cambia, envíos idempotentes y ediciones con número de revisión. [Evidencia y límites](docs/validation.md).

**Cómo está hecho.** Un monorepo de TypeScript estricto con pnpm, Next.js 16 y React 19, Better Auth para el inicio de sesión y SQLite a través del módulo de Node.

| Carpeta                | Qué lleva                                                   |
| ---------------------- | ----------------------------------------------------------- |
| `apps/web`             | La web: portada, área de cliente, panel del equipo y editor |
| `packages/domain`      | Reglas puras: plantillas, precios, fechas y estados         |
| `packages/application` | Casos de uso y permisos                                     |
| `packages/database`    | SQLite, migraciones y consultas con parámetros              |
| `packages/auth`        | Inicio de sesión con Better Auth                            |
| `packages/ui`          | Componentes y estilos compartidos                           |

`pnpm check` pasa los tipos y las pruebas, y `pnpm test:e2e` compila para producción y recorre la aplicación en Chromium. [Arquitectura](docs/architecture.md) · [Diseño](docs/design.md) · [Contribuir](CONTRIBUTING.md).

**Método.** Un prototipo hecho con IA sirve para empezar. Para atender clientes de verdad hace falta además ingeniería dirigida y revisada, y Quilla se construyó así: un agente que implementa, otro que revisa y una persona que decide. [Proceso y PDF](docs/metodo/README.md).

[Toda la documentación](docs/README.md).

## Alcance

Quilla funciona en local con datos ficticios. Por defecto el pago es simulado y los correos se escriben en la consola; con Stripe y Resend configurados cobra y envía de verdad. No se emiten seguros reales: las páginas de privacidad y condiciones son plantillas para que las revise un abogado. El seguro de ejemplo cubre a un profesional durante un viaje de trabajo, y no cubre el casco del barco ni la mercancía. Reembolsos desde la app, firma electrónica, renovaciones, varios negocios en una instalación y operación en producción requieren desarrollo adicional. [Producto](docs/product.md) · [Seguridad](docs/security.md) · [Licencia MIT](LICENSE).
