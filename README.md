<div align="center">

# Quilla

**Quilla es un CRM de código abierto: presupuestos, contratos, incidencias y chat con tus clientes, listo para adaptarlo a tu negocio.**

[Pruébalo](#pruébalo-en-cuatro-comandos) · [Qué hay dentro](#qué-hay-dentro) · [Adáptalo a tu negocio](#adáptalo-a-tu-negocio) · [Para desarrolladores](#para-desarrolladores) · [Para llevarte](#para-llevarte) · [Alcance](#alcance)

[Presentación](https://adrianalonsodev.github.io/quilla/) · [Vídeo de lanzamiento](https://x.com/adrian_dev/status/2126994600220839968) · [La votación en X](https://x.com/adrian_dev/status/2121031440951386332)

![Licencia MIT](https://img.shields.io/badge/licencia-MIT-111111)
![Node 22](https://img.shields.io/badge/node-22-111111)
![Next.js 16](https://img.shields.io/badge/next.js-16-111111)
![TypeScript](https://img.shields.io/badge/typescript-estricto-111111)
![SQLite](https://img.shields.io/badge/sqlite-sin%20servidor-111111)

![Portada de la aseguradora de ejemplo: titular «Asegura tu viaje de trabajo a puerto» y la calculadora de precio sobre el cielo, con España a España, cinco días y 39,50 €](docs/readme/portada.png)

</div>

Nació de un proyecto real. Unos clientes me encargaron un proyecto, me pagaron la primera parte y, cuando tocaba pagar la segunda, lo rehicieron con IA. El 13 de noviembre de 2026 [lo conté en X](https://x.com/adrian_dev/status/2121031440951386332) y pregunté qué hacer con él: en 24 horas votaron 2.326 personas y el 69,5 % eligió «subirlo gratis para todos». Lo he rehecho desde cero, sin código, textos ni imágenes de aquel encargo, y esto es Quilla. La historia completa y cómo se hizo están en [la presentación](https://adrianalonsodev.github.io/quilla/).

Dentro hay una aseguradora de ejemplo con las tres caras de un negocio de verdad. La web pública te da el precio del viaje antes de pedirte un solo dato, el área de cliente lleva la contratación en cinco pasos y cobra con tarjeta a través de Stripe, y el panel del equipo abre con las pólizas en vigor, lo cobrado y lo que falta por atender. Arranca con un mes de actividad dentro: catorce clientes, catorce pólizas en distintos estados, un siniestro en revisión y una conversación a medias.

Todo lo que ves aquí es de ejemplo: datos ficticios y ninguna póliza real. Si no configuras nada, el pago es simulado; con tus claves de Stripe cobra de verdad.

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

- **Cobro.** Con Stripe configurado, el cliente paga con tarjeta en la página de pago de Stripe. Quilla da el pago por bueno solo cuando Stripe lo confirma con su aviso firmado.
- **Activación.** Después del pago, el equipo revisa los datos y activa la póliza.
- **Recibo.** Cada pago tiene el suyo, para imprimir o guardar en PDF.
- **Avisos al cliente.** Presupuesto listo, pago recibido y respuestas del equipo. Salen por correo con Resend o, por defecto, se escriben en la consola del servidor.

| Modo                   | Qué hace                                        | Qué necesitas                                       |
| ---------------------- | ----------------------------------------------- | --------------------------------------------------- |
| Simulado (por defecto) | Acepta el pago sin cobrar, todo en tu ordenador | Nada                                                |
| Stripe en pruebas      | Cobra con las tarjetas de prueba de Stripe      | `PAYMENTS_PROVIDER=stripe` y tus claves `sk_test_`  |
| Stripe real            | Cobra dinero de verdad                          | Claves `sk_live_`, `STRIPE_ALLOW_LIVE=true` y https |

- Si Stripe está configurado y falla, Quilla enseña el error. Nunca pasa a pago simulado por su cuenta.
- El cobro con Stripe está escrito siguiendo su documentación y cubierto por pruebas, pero todavía no se ha probado contra una cuenta real. Si algo falla, abre una issue o una PR.

[Pagos](docs/payments.md) · [Correo](docs/email.md).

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

`pnpm check` pasa los tipos y las 181 pruebas automáticas, y `pnpm test:e2e` compila para producción y hace 23 recorridos de extremo a extremo en Chromium. [Arquitectura](docs/architecture.md) · [Diseño](docs/design.md) · [Contribuir](CONTRIBUTING.md).

**Método.** Quilla se construyó con un agente que implementa, otro que revisa y una persona que decide. [Proceso y PDF](docs/metodo/README.md).

[Toda la documentación](docs/README.md).

## Para llevarte

Los archivos que usé para construirlo, para leerlos o pasárselos a tu IA:

- [Los prompts que funcionaron](showcase/kit/prompts.md). El encargo de fase, el de revisión, la crítica independiente y el panel de jueces, y por qué funciona cada uno.
- [Una plantilla de AGENTS.md](showcase/kit/AGENTS-plantilla.md). Las reglas de trabajo de Quilla convertidas en plantilla: responsabilidades, fases, invariantes y qué cuenta como hecho.
- [Las quince fases, destiladas](showcase/kit/fases-destiladas.md). Qué se pidió, qué hizo la IA, qué falló y qué se cambió en cada fase.
- [La guía del método en PDF](docs/metodo/quilla-metodo.pdf), con [el mismo contenido en Markdown](docs/metodo/guia.md). Cómo se reparte el trabajo entre las IAs y la persona, cuándo se cierra una fase y qué cuenta como prueba.
- [Tres plantillas de negocio en JSON](https://adrianalonsodev.github.io/quilla/kit/plantillas-de-negocio.json). Seguro marítimo, taller de bicicletas y seguro de coche, con sus preguntas, precios, duración y condiciones. El archivo se genera al publicar la presentación a partir de `packages/domain`.
- [El tráiler de lanzamiento, por dentro](trailer/README.md). La página HTML del vídeo, el script que mezcla el sonido, el guion y la web con la que se grabó la voz.

## Alcance

- **Datos.** Quilla funciona en local con datos ficticios.
- **Pagos y correo.** Por defecto el pago es simulado y los correos se escriben en la consola. Con Stripe y Resend configurados, cobra y envía de verdad. El cobro con Stripe todavía no se ha probado contra una cuenta real.
- **Seguros.** No se emiten seguros reales. Las páginas de privacidad y condiciones son plantillas para que las revise un abogado.
- **Cobertura del ejemplo.** El seguro de ejemplo cubre a un profesional durante un viaje de trabajo. No cubre el casco del barco ni la mercancía.
- **Requiere desarrollo adicional.** Reembolsos desde la app, firma electrónica, renovaciones, varios negocios en una instalación y operación en producción.

[Producto](docs/product.md) · [Seguridad](docs/security.md) · [Licencia MIT](LICENSE).
