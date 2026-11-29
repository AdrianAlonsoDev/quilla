# Primeros pasos

[Volver al README](../README.md) · [Capturas y estados](guia-visual.md)

## Instalar y arrancar

Requisitos, ya instalados: Node **22** (22.23.3 o posterior de esa línea; otras versiones mayores no están verificadas) y pnpm **11.3**. SQLite viene con Node; no hace falta Docker ni una cuenta en la nube. Con el repositorio clonado, desde su carpeta:

```sh
pnpm install --frozen-lockfile
pnpm db:setup
pnpm dev
```

Abre **http://localhost:3210** y usa ese mismo hostname durante el recorrido. Si el puerto está ocupado, ejecuta `PORT=3222 pnpm dev` y abre `http://localhost:3222`; el lanzador ajusta la autenticación y sigue escuchando solo en loopback. Cambiar entre `localhost` y `127.0.0.1` requiere iniciar sesión de nuevo porque sus cookies son distintas.

| Experiencia                 | Correo             |
| --------------------------- | ------------------ |
| Administrador / propietario | `team@quilla.test` |
| Cliente                     | `mira@quilla.test` |
| Otro cliente independiente  | `elio@quilla.test` |

Contraseña de las tres cuentas: `SetSail2026!`. Hay otros cuatro clientes de ejemplo con acceso y ocho más que solo existen como registros del último mes; también puedes registrar una cuenta de cliente nueva. Estas cuentas son exclusivamente para el negocio de ejemplo en local.

### Qué crea `pnpm db:setup`

En una instalación nueva publica el seguro marítimo y crea el negocio de ejemplo: catorce clientes ficticios, pólizas en cada estado, un presupuesto sin aceptar (caduca a las 24 horas, como cualquiera), un siniestro en revisión y una consulta sin responder. Las fechas son relativas al día en que lo ejecutas.

Puede repetirse: aplica las migraciones y **no cambia nada en una instalación que ya existe**, aunque su catálogo esté vacío: conserva su marca, sus productos, sus cuentas y sus registros, y no actualiza plantillas. Tampoco intenta completar una primera ejecución que se interrumpió a medias. En ambos casos, si quieres el negocio marítimo de ejemplo, detén el servidor y ejecuta `pnpm db:reset`: **borra las dos bases de datos locales** y lo crea de nuevo. `.data/` contiene los datos y el secreto local; nunca debe versionarse.

## Un recorrido completo

1. **Cliente → Contratar seguro.** Entra como `mira@quilla.test`. Indica el viaje (países, puerto y fechas) y los datos del profesional, y revisa el resumen con el precio estimado.
2. **Presupuesto y pago simulado.** Pide el presupuesto, revisa las condiciones y acepta. El pago es simulado; la póliza queda pendiente del equipo y todavía no está en vigor.
3. **Equipo → Pendientes.** En una ventana privada o en otro perfil del navegador, entra como `team@quilla.test`. Abre la activación de la póliza que acabas de crear y actívala. Si empieza en el futuro se muestra como programada. El cliente puede consultar e imprimir lo que aceptó.
4. **Siniestros y Mensajes.** En Pendientes hay un siniestro en revisión con un mensaje del cliente sin contestar: respóndele y añade una nota interna. Los documentos y las respuestas compartidas llegan al cliente; las notas internas no.
5. **Adáptalo a tu negocio → Editar → ¿Cómo pones el precio?** Como propietario, cambia una tarifa, guarda el borrador y entra en Revisar y publicar. Los presupuestos nuevos usan el nuevo precio; las pólizas anteriores conservan el suyo.
6. **Adáptalo a tu negocio → Nuevo servicio.** Parte de la plantilla del taller de bicicletas y crea otro servicio: nombre, preguntas, precio y condiciones. Guarda, revisa y publica. Después contrátalo como cliente.

Crear un servicio lo suma al negocio actual; no crea otro espacio ni retira el seguro marítimo. Con dos servicios de vocabulario distinto, el menú pasa a los nombres neutros (Solicitudes · Acuerdos · Incidencias) y cada registro conserva los suyos. Las plantillas usan sus tarifas de ejemplo; revisa también los requisitos y condiciones heredados.

Aceptar deja un registro con las condiciones; no incluye firma electrónica. Este recorrido no necesita proveedor de IA ni servicios externos.

## Partir de un documento

En Adáptalo a tu negocio puedes adjuntar un PDF o texto para preparar un borrador. Sin IA, el asistente extrae **solo el nombre y el resumen**; los campos, tarifas y condiciones vienen de la plantilla base. La IA opcional puede proponer una definición más completa si se configura y autorizas el envío del texto. Siempre hay revisión humana antes de publicar. No hay OCR ni publicación automática.

## Comprobar el código

```sh
pnpm typecheck
pnpm test
pnpm templates:validate
pnpm build
pnpm start
pnpm exec playwright install chromium
pnpm test:e2e
```

`test:e2e` construye la app y arranca un servidor con datos efímeros en el puerto 3320. Los informes y trazas se guardan en `output/`, ignorado por Git. No resetea `.data/`. Consulta el resultado alojado y el alcance de los checks en [Validación](validation.md).

Los scripts usan las dependencias del monorepo. No necesitas Python para ejecutar Quilla; solo para [regenerar el PDF del método](metodo/README.md).
