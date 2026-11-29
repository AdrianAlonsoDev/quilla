# Quilla, pantalla a pantalla

> **Galería anterior.** Estas capturas son del 17 de noviembre de 2026, antes de la fase 12: el primer ejemplo era un taller de bicicletas, el negocio se llamaba «Quilla Taller» y el menú usaba los nombres neutros (Solicitudes · Acuerdos · Incidencias). Se conservan porque documentan los estados y el mismo sistema funcionando como otro negocio. La presentación actual, un negocio de seguros marítimos, tiene sus tres capturas en [screenshots/maritime](screenshots/maritime/).

40 capturas seleccionadas de una instalación sintética aislada, tomadas el 17 de noviembre de 2026. Son viewports reales, no maquetas ni páginas estiradas. Las imágenes muestran estados; no sustituyen las pruebas de comportamiento.

[README](../README.md) · [Instalar y recorrer](getting-started.md) · [Validación](validation.md) · [Método y PDF](metodo/README.md)

## Cómo leer esta guía

El recorrido del README de entonces seguía a Mira, su Brisa Urbana y el acuerdo **AGR-BF010BCE** de 139 €, del 20 de noviembre de 2026 al 19 de noviembre de 2027. El resto usa registros independientes para enseñar otros estados. No son etapas posteriores de ese mismo acuerdo.

Los datos se crearon mediante operaciones de la aplicación o durante su instalación de demostración. El estado finalizado usa un reloj de aplicación 400 días anterior; el presupuesto caducado, dos días anterior. La interfaz los lee con la fecha actual de captura. No se reescribieron contratos para fabricar estados.

El tema, viewport, origen y reloj de cada captura están en la matriz y en el [manifiesto legible por herramientas](screenshots/gallery/manifest.json). Las capturas tienen escala 2× salvo la ejecución real de la prueba, conservada a 1× y 1440 × 1300. Se pueden ampliar abriendo su enlace.

## El índice de estados

| Pantalla y estado                                                          | Rol / ejemplo           | Viewport / tema           | Origen / evidencia                                   | Límite                                              |
| -------------------------------------------------------------------------- | ----------------------- | ------------------------- | ---------------------------------------------------- | --------------------------------------------------- |
| [01 · La promesa](#captura-01) — `Inicio`                                  | Visitante / Ambos       | 1440 × 1000 / Claro / 2×  | Operaciones de la app · Capturado                    | Demanda de mercado.                                 |
| [02 · La misma promesa en móvil](#captura-02) — `Inicio móvil`             | Visitante / Ambos       | 390 × 844 / Claro / 2×    | Operaciones de la app · Capturado                    | Todos los móviles o motores.                        |
| [03 · Una cuenta propia](#captura-03) — `Registro`                         | Visitante / Ambos       | 390 × 844 / Claro / 2×    | Operaciones de la app · Capturado                    | Verificación de correo o recuperación de identidad. |
| [04 · Antes de ejecutar](#captura-04) — `Sin ejecutar`                     | Visitante / Ambos       | 1440 × 1000 / Claro / 2×  | Operaciones de la app · Capturado                    | Que las protecciones hayan pasado.                  |
| [05 · El primer día](#captura-05) — `Vacío`                                | Cliente / Ambos         | 390 × 844 / Claro / 2×    | Operaciones de la app · Capturado                    | Validación con una persona real.                    |
| [06 · Pedir un presupuesto](#captura-06) — `Formulario completo`           | Cliente / Bicicleta     | 390 × 844 / Claro / 2×    | Operaciones de la app · Capturado                    | Que el presupuesto ya esté aceptado.                |
| [07 · Aceptar con condiciones](#captura-07) — `Presupuesto enviado`        | Cliente / Bicicleta     | 390 × 844 / Claro / 2×    | Operaciones de la app · Capturado                    | Pago real ni firma electrónica.                     |
| [08 · Pendiente de activación](#captura-08) — `pending`                    | Cliente / Bicicleta     | 390 × 844 / Claro / 2×    | Operaciones de la app · Capturado                    | Servicio ya en vigor.                               |
| [09 · Programado](#captura-09) — `scheduled`                               | Cliente / Bicicleta     | 390 × 844 / Claro / 2×    | Operaciones de la app · Capturado                    | Renovación automática.                              |
| [10 · En vigor](#captura-10) — `active`                                    | Cliente / Bicicleta     | 390 × 844 / Claro / 2×    | Operaciones de la app · Capturado                    | Prestación real del mantenimiento.                  |
| [11 · Finalizado](#captura-11) — `ended`                                   | Cliente / Bicicleta     | 390 × 844 / Claro / 2×    | Operaciones de la app · reloj desplazado · Capturado | Un proceso automático de renovación.                |
| [12 · Cancelado](#captura-12) — `cancelled`                                | Cliente / Bicicleta     | 390 × 844 / Claro / 2×    | Operaciones de la app · Capturado                    | Reembolso de dinero real.                           |
| [13 · El acuerdo imprimible](#captura-13) — `Medio de impresión`           | Cliente / Bicicleta     | 1440 × 1000 / Claro / 2×  | Operaciones de la app · Capturado                    | Firma electrónica ni paginación en toda impresora.  |
| [14 · Presupuesto caducado](#captura-14) — `Caducado`                      | Cliente / Bicicleta     | 390 × 844 / Claro / 2×    | Operaciones de la app · reloj desplazado · Capturado | Que este precio siga disponible.                    |
| [15 · Precio en preparación](#captura-15) — `Sin presupuesto`              | Cliente / Bicicleta     | 390 × 844 / Claro / 2×    | Operaciones de la app · Capturado                    | Cálculo automático para este servicio.              |
| [16 · Seguir hablando](#captura-16) — `Respuesta y documento`              | Cliente / Bicicleta     | 1440 × 1000 / Claro / 2×  | Operaciones de la app · Capturado                    | Mensajería instantánea: actualización periódica.    |
| [17 · Otro modelo de precio](#captura-17) — `Presupuesto aceptado`         | Cliente / Marítimo      | 1440 × 1000 / Claro / 2×  | Demo inicial · Capturado                             | Precios reales; no es un seguro.                    |
| [18 · Otro servicio, el mismo recorrido](#captura-18) — `Acuerdo marítimo` | Cliente / Marítimo      | 1440 × 1000 / Claro / 2×  | Demo inicial · Capturado                             | Cobertura aseguradora; precios inventados.          |
| [19 · Pendientes, modo claro](#captura-19) — `Cola de activación`          | Equipo / Bicicleta      | 1440 × 1000 / Claro / 2×  | Operaciones de la app · Capturado                    | Validación de todos los registros de la cola.       |
| [20 · Pendientes, modo oscuro](#captura-20) — `Cola de activación`         | Equipo / Bicicleta      | 1440 × 1000 / Oscuro / 2× | Operaciones de la app · Capturado                    | Auditoría completa de accesibilidad.                |
| [21 · Activar el plan de Mira](#captura-21) — `Pendiente de activación`    | Equipo / Bicicleta      | 1440 × 1000 / Oscuro / 2× | Operaciones de la app · Capturado                    | Servicio ya activo antes del botón.                 |
| [22 · Preparar un precio individual](#captura-22) — `Sin presupuesto`      | Equipo / Bicicleta      | 1440 × 1000 / Claro / 2×  | Operaciones de la app · Capturado                    | Tarificación actuarial.                             |
| [23 · La nota es del equipo](#captura-23) — `Nota interna seleccionada`    | Equipo / Bicicleta      | 1440 × 1000 / Claro / 2×  | Operaciones de la app · Capturado                    | El permiso del servidor; eso se comprueba en tests. |
| [24 · Trabajo desde una pantalla pequeña](#captura-24) — `Cola móvil`      | Equipo / Ambos          | 390 × 844 / Claro / 2×    | Operaciones de la app · Capturado                    | Todos los dispositivos ni zoom nativo.              |
| [25 · Incidencia: Recibida](#captura-25) — `open`                          | Equipo / Bicicleta      | 1440 × 1000 / Claro / 2×  | Operaciones de la app · Capturado                    | Resultado de una reparación ni pago real.           |
| [26 · Incidencia: En revisión](#captura-26) — `in_review`                  | Equipo / Bicicleta      | 1440 × 1000 / Claro / 2×  | Operaciones de la app · Capturado                    | Resultado de una reparación ni pago real.           |
| [27 · Incidencia: Esperando información](#captura-27) — `waiting`          | Equipo / Bicicleta      | 1440 × 1000 / Claro / 2×  | Operaciones de la app · Capturado                    | Resultado de una reparación ni pago real.           |
| [28 · Incidencia: Aprobada](#captura-28) — `approved`                      | Equipo / Bicicleta      | 1440 × 1000 / Claro / 2×  | Operaciones de la app · Capturado                    | Resultado de una reparación ni pago real.           |
| [29 · Incidencia: Rechazada](#captura-29) — `rejected`                     | Equipo / Bicicleta      | 1440 × 1000 / Claro / 2×  | Operaciones de la app · Capturado                    | Resultado de una reparación ni pago real.           |
| [30 · Incidencia: Resuelta](#captura-30) — `resolved`                      | Equipo / Bicicleta      | 1440 × 1000 / Claro / 2×  | Operaciones de la app · Capturado                    | Resultado de una reparación ni pago real.           |
| [31 · Los servicios del negocio](#captura-31) — `Catálogo`                 | Propietario / Ambos     | 1440 × 1000 / Claro / 2×  | Operaciones de la app · Capturado                    | Multiworkspace.                                     |
| [32 · Partir de una base](#captura-32) — `Nuevo servicio`                  | Propietario / Ambos     | 1440 × 1000 / Claro / 2×  | Operaciones de la app · Capturado                    | Comprensión automática del negocio.                 |
| [33 · Decidir el precio](#captura-33) — `Editor`                           | Propietario / Bicicleta | 1440 × 1000 / Claro / 2×  | Operaciones de la app · Capturado                    | Que guardar publique el cambio.                     |
| [34 · Cambios pendientes](#captura-34) — `Sin guardar`                     | Propietario / Bicicleta | 1440 × 1000 / Claro / 2×  | Operaciones de la app · Capturado                    | Persistencia antes de guardar.                      |
| [35 · Borrador guardado](#captura-35) — `Guardado`                         | Propietario / Bicicleta | 1440 × 1000 / Claro / 2×  | Operaciones de la app · Capturado                    | Cambio de los precios ya publicados.                |
| [36 · Revisar antes de publicar](#captura-36) — `Listo para revisar`       | Propietario / Bicicleta | 1440 × 1000 / Claro / 2×  | Operaciones de la app · Capturado                    | Publicación efectuada en esta captura.              |
| [37 · Dos pestañas, una revisión nueva](#captura-37) — `Conflicto`         | Propietario / Bicicleta | 1440 × 1000 / Claro / 2×  | Operaciones de la app · Capturado                    | Colaboración simultánea en tiempo real.             |
| [38 · La identidad del negocio](#captura-38) — `Marca`                     | Propietario / Ambos     | 1440 × 1000 / Claro / 2×  | Operaciones de la app · Capturado                    | Reescritura de marca en acuerdos históricos.        |
| [39 · Ensayar desde el móvil](#captura-39) — `Vista previa móvil`          | Propietario / Bicicleta | 390 × 844 / Claro / 2×    | Operaciones de la app · Capturado                    | Todas las combinaciones de campos.                  |
| [40 · Cinco resultados reales](#captura-40) — `Comprobado`                 | Visitante / Ambos       | 1440 × 1300 / Claro / 1×  | Operaciones de la app · Capturado                    | Certificación de seguridad o producción.            |

## Ver las pantallas

<a id="captura-01"></a>

<details><summary>01 · La promesa — Visitante</summary>

Ruta: `/` · Estado: **Inicio** · Reloj: 2026-11-17 Europe/Madrid.

![Visitante: La promesa; estado Inicio](screenshots/gallery/landing.png)

**Qué ha pasado:** El ejemplo presenta un servicio concreto. **Quién actúa ahora:** La persona puede probarlo. **Qué no demuestra:** Demanda de mercado.

[Ampliar captura](screenshots/gallery/landing.png)

</details>

<a id="captura-02"></a>

<details><summary>02 · La misma promesa en móvil — Visitante</summary>

Ruta: `/` · Estado: **Inicio móvil** · Reloj: 2026-11-17 Europe/Madrid.

<p align="center"><img src="screenshots/gallery/landing-mobile.png" width="300" alt="Visitante: La misma promesa en móvil; estado Inicio móvil"></p>

**Qué ha pasado:** La portada se adapta a un viewport estrecho. **Quién actúa ahora:** La persona puede recorrer el ejemplo. **Qué no demuestra:** Todos los móviles o motores.

[Ampliar captura](screenshots/gallery/landing-mobile.png)

</details>

<a id="captura-03"></a>

<details><summary>03 · Una cuenta propia — Visitante</summary>

Ruta: `/register` · Estado: **Registro** · Reloj: 2026-11-17 Europe/Madrid.

<p align="center"><img src="screenshots/gallery/register.png" width="300" alt="Visitante: Una cuenta propia; estado Registro"></p>

**Qué ha pasado:** El formulario permite crear un cliente de prueba. **Quién actúa ahora:** El cliente completa sus datos. **Qué no demuestra:** Verificación de correo o recuperación de identidad.

[Ampliar captura](screenshots/gallery/register.png)

</details>

<a id="captura-04"></a>

<details><summary>04 · Antes de ejecutar — Visitante</summary>

Ruta: `/prueba` · Estado: **Sin ejecutar** · Reloj: 2026-11-17 Europe/Madrid.

![Visitante: Antes de ejecutar; estado Sin ejecutar](screenshots/gallery/proof-idle.png)

**Qué ha pasado:** Todavía no hay comprobaciones ejecutadas. **Quién actúa ahora:** La persona inicia los cinco intentos. **Qué no demuestra:** Que las protecciones hayan pasado.

[Ampliar captura](screenshots/gallery/proof-idle.png)

</details>

<a id="captura-05"></a>

<details><summary>05 · El primer día — Cliente</summary>

Ruta: `/portal` · Estado: **Vacío** · Reloj: 2026-11-17 Europe/Madrid.

<p align="center"><img src="screenshots/gallery/customer-empty.png" width="300" alt="Cliente: El primer día; estado Vacío"></p>

**Qué ha pasado:** Noa acaba de registrarse, sin solicitudes. **Quién actúa ahora:** Noa puede pedir su primer presupuesto. **Qué no demuestra:** Validación con una persona real.

[Ampliar captura](screenshots/gallery/customer-empty.png)

</details>

<a id="captura-06"></a>

<details><summary>06 · Pedir un presupuesto — Cliente</summary>

Ruta: `/portal/new?product=bicycle` · Estado: **Formulario completo** · Reloj: 2026-11-17 Europe/Madrid.

<p align="center"><img src="screenshots/gallery/story-request.png" width="300" alt="Cliente: Pedir un presupuesto; estado Formulario completo"></p>

**Qué ha pasado:** Mira prepara el plan Esencial de Brisa Urbana. **Quién actúa ahora:** Mira revisa y envía. **Qué no demuestra:** Que el presupuesto ya esté aceptado.

[Ampliar captura](screenshots/gallery/story-request.png)

</details>

<a id="captura-07"></a>

<details><summary>07 · Aceptar con condiciones — Cliente</summary>

Ruta: `/portal/requests/:id` · Estado: **Presupuesto enviado** · Reloj: 2026-11-17 Europe/Madrid.

<p align="center"><img src="screenshots/gallery/story-quote.png" width="300" alt="Cliente: Aceptar con condiciones; estado Presupuesto enviado"></p>

**Qué ha pasado:** Mira recibe 139 € con sus condiciones. **Quién actúa ahora:** Mira puede aceptar y simular el pago. **Qué no demuestra:** Pago real ni firma electrónica.

[Ampliar captura](screenshots/gallery/story-quote.png)

</details>

<a id="captura-08"></a>

<details><summary>08 · Pendiente de activación — Cliente</summary>

Ruta: `/portal/agreements/:id` · Estado: **pending** · Reloj: 2026-11-17 Europe/Madrid.

<p align="center"><img src="screenshots/gallery/agreement-pending.png" width="300" alt="Cliente: Pendiente de activación; estado pending"></p>

**Qué ha pasado:** Se aceptó el presupuesto. **Quién actúa ahora:** El equipo revisa y activa. **Qué no demuestra:** Servicio ya en vigor.

[Ampliar captura](screenshots/gallery/agreement-pending.png)

</details>

<a id="captura-09"></a>

<details><summary>09 · Programado — Cliente</summary>

Ruta: `/portal/agreements/:id` · Estado: **scheduled** · Reloj: 2026-11-17 Europe/Madrid.

<p align="center"><img src="screenshots/gallery/agreement-scheduled.png" width="300" alt="Cliente: Programado; estado scheduled"></p>

**Qué ha pasado:** El equipo activó un periodo futuro. **Quién actúa ahora:** El cliente espera la fecha de inicio. **Qué no demuestra:** Renovación automática.

[Ampliar captura](screenshots/gallery/agreement-scheduled.png)

</details>

<a id="captura-10"></a>

<details><summary>10 · En vigor — Cliente</summary>

Ruta: `/portal/agreements/:id` · Estado: **active** · Reloj: 2026-11-17 Europe/Madrid.

<p align="center"><img src="screenshots/gallery/agreement-active.png" width="300" alt="Cliente: En vigor; estado active"></p>

**Qué ha pasado:** La fecha actual está dentro del periodo activado. **Quién actúa ahora:** Cliente y equipo pueden seguir el servicio. **Qué no demuestra:** Prestación real del mantenimiento.

[Ampliar captura](screenshots/gallery/agreement-active.png)

</details>

<a id="captura-11"></a>

<details><summary>11 · Finalizado — Cliente</summary>

Ruta: `/portal/agreements/:id` · Estado: **ended** · Reloj: Creado con reloj de aplicación 400 días anterior; UI 2026-11-17.

<p align="center"><img src="screenshots/gallery/agreement-ended.png" width="300" alt="Cliente: Finalizado; estado ended"></p>

**Qué ha pasado:** La fecha actual supera el final del periodo. **Quién actúa ahora:** El cliente consulta su historial. **Qué no demuestra:** Un proceso automático de renovación.

[Ampliar captura](screenshots/gallery/agreement-ended.png)

</details>

<a id="captura-12"></a>

<details><summary>12 · Cancelado — Cliente</summary>

Ruta: `/portal/agreements/:id` · Estado: **cancelled** · Reloj: 2026-11-17 Europe/Madrid.

<p align="center"><img src="screenshots/gallery/agreement-cancelled.png" width="300" alt="Cliente: Cancelado; estado cancelled"></p>

**Qué ha pasado:** El equipo canceló antes de activar. **Quién actúa ahora:** El cliente puede consultar o preguntar. **Qué no demuestra:** Reembolso de dinero real.

[Ampliar captura](screenshots/gallery/agreement-cancelled.png)

</details>

<a id="captura-13"></a>

<details><summary>13 · El acuerdo imprimible — Cliente</summary>

Ruta: `/portal/agreements/:id` · Estado: **Medio de impresión** · Reloj: 2026-11-17 Europe/Madrid.

![Cliente: El acuerdo imprimible; estado Medio de impresión](screenshots/gallery/agreement-print.png)

**Qué ha pasado:** El navegador aplica los estilos de impresión. **Quién actúa ahora:** El cliente puede guardar o imprimir. **Qué no demuestra:** Firma electrónica ni paginación en toda impresora.

[Ampliar captura](screenshots/gallery/agreement-print.png)

</details>

<a id="captura-14"></a>

<details><summary>14 · Presupuesto caducado — Cliente</summary>

Ruta: `/portal/requests/:id` · Estado: **Caducado** · Reloj: Creado con reloj de aplicación 2 días anterior; UI 2026-11-17.

<p align="center"><img src="screenshots/gallery/request-expired.png" width="300" alt="Cliente: Presupuesto caducado; estado Caducado"></p>

**Qué ha pasado:** El plazo del presupuesto ha terminado. **Quién actúa ahora:** El cliente puede iniciar otra solicitud. **Qué no demuestra:** Que este precio siga disponible.

[Ampliar captura](screenshots/gallery/request-expired.png)

</details>

<a id="captura-15"></a>

<details><summary>15 · Precio en preparación — Cliente</summary>

Ruta: `/portal/requests/:id` · Estado: **Sin presupuesto** · Reloj: 2026-11-17 Europe/Madrid.

<p align="center"><img src="screenshots/gallery/request-manual.png" width="300" alt="Cliente: Precio en preparación; estado Sin presupuesto"></p>

**Qué ha pasado:** La solicitud necesita una valoración individual. **Quién actúa ahora:** El equipo prepara el precio. **Qué no demuestra:** Cálculo automático para este servicio.

[Ampliar captura](screenshots/gallery/request-manual.png)

</details>

<a id="captura-16"></a>

<details><summary>16 · Seguir hablando — Cliente</summary>

Ruta: `/portal/messages/:id` · Estado: **Respuesta y documento** · Reloj: 2026-11-17 Europe/Madrid.

![Cliente: Seguir hablando; estado Respuesta y documento](screenshots/gallery/story-conversation.png)

**Qué ha pasado:** Mira recibió respuesta sobre AGR-BF010BCE. **Quién actúa ahora:** Mira revisa el mensaje y responde. **Qué no demuestra:** Mensajería instantánea: actualización periódica.

[Ampliar captura](screenshots/gallery/story-conversation.png)

</details>

<a id="captura-17"></a>

<details><summary>17 · Otro modelo de precio — Cliente</summary>

Ruta: `/portal/requests/:id` · Estado: **Presupuesto aceptado** · Reloj: 2026-11-17 Europe/Madrid.

![Cliente: Otro modelo de precio; estado Presupuesto aceptado](screenshots/gallery/maritime-quote.png)

**Qué ha pasado:** El ejemplo marítimo conserva su precio por días. **Quién actúa ahora:** El cliente consulta lo aceptado. **Qué no demuestra:** Precios reales; no es un seguro.

[Ampliar captura](screenshots/gallery/maritime-quote.png)

</details>

<a id="captura-18"></a>

<details><summary>18 · Otro servicio, el mismo recorrido — Cliente</summary>

Ruta: `/portal/agreements/:id` · Estado: **Acuerdo marítimo** · Reloj: 2026-11-17 Europe/Madrid.

![Cliente: Otro servicio, el mismo recorrido; estado Acuerdo marítimo](screenshots/gallery/maritime-agreement.png)

**Qué ha pasado:** El acuerdo muestra periodo y condiciones de ejemplo. **Quién actúa ahora:** Cliente y equipo pueden conversar. **Qué no demuestra:** Cobertura aseguradora; precios inventados.

[Ampliar captura](screenshots/gallery/maritime-agreement.png)

</details>

<a id="captura-19"></a>

<details><summary>19 · Pendientes, modo claro — Equipo</summary>

Ruta: `/desk?view=activation` · Estado: **Cola de activación** · Reloj: 2026-11-17 Europe/Madrid.

![Equipo: Pendientes, modo claro; estado Cola de activación](screenshots/gallery/team-activations-light.png)

**Qué ha pasado:** Hay acuerdos que requieren activación. **Quién actúa ahora:** El equipo abre y revisa cada acuerdo. **Qué no demuestra:** Validación de todos los registros de la cola.

[Ampliar captura](screenshots/gallery/team-activations-light.png)

</details>

<a id="captura-20"></a>

<details><summary>20 · Pendientes, modo oscuro — Equipo</summary>

Ruta: `/desk?view=activation` · Estado: **Cola de activación** · Reloj: 2026-11-17 Europe/Madrid.

![Equipo: Pendientes, modo oscuro; estado Cola de activación](screenshots/gallery/team-activations-dark.png)

**Qué ha pasado:** La misma cola usa el tema oscuro persistido. **Quién actúa ahora:** El equipo prioriza su trabajo. **Qué no demuestra:** Auditoría completa de accesibilidad.

[Ampliar captura](screenshots/gallery/team-activations-dark.png)

</details>

<a id="captura-21"></a>

<details><summary>21 · Activar el plan de Mira — Equipo</summary>

Ruta: `/desk/agreements/:id` · Estado: **Pendiente de activación** · Reloj: 2026-11-17 Europe/Madrid.

![Equipo: Activar el plan de Mira; estado Pendiente de activación](screenshots/gallery/story-activation.png)

**Qué ha pasado:** AGR-BF010BCE conserva el precio aceptado de 139 €. **Quién actúa ahora:** El equipo decide activar o cancelar. **Qué no demuestra:** Servicio ya activo antes del botón.

[Ampliar captura](screenshots/gallery/story-activation.png)

</details>

<a id="captura-22"></a>

<details><summary>22 · Preparar un precio individual — Equipo</summary>

Ruta: `/desk/requests/:id` · Estado: **Sin presupuesto** · Reloj: 2026-11-17 Europe/Madrid.

![Equipo: Preparar un precio individual; estado Sin presupuesto](screenshots/gallery/team-manual-quote.png)

**Qué ha pasado:** La solicitud requiere un importe preparado por el equipo. **Quién actúa ahora:** El equipo fija y envía el presupuesto. **Qué no demuestra:** Tarificación actuarial.

[Ampliar captura](screenshots/gallery/team-manual-quote.png)

</details>

<a id="captura-23"></a>

<details><summary>23 · La nota es del equipo — Equipo</summary>

Ruta: `/desk/messages/:id` · Estado: **Nota interna seleccionada** · Reloj: 2026-11-17 Europe/Madrid.

![Equipo: La nota es del equipo; estado Nota interna seleccionada](screenshots/gallery/team-internal-note.png)

**Qué ha pasado:** El compositor distingue una nota de un mensaje compartido. **Quién actúa ahora:** El equipo guarda la nota. **Qué no demuestra:** El permiso del servidor; eso se comprueba en tests.

[Ampliar captura](screenshots/gallery/team-internal-note.png)

</details>

<a id="captura-24"></a>

<details><summary>24 · Trabajo desde una pantalla pequeña — Equipo</summary>

Ruta: `/desk` · Estado: **Cola móvil** · Reloj: 2026-11-17 Europe/Madrid.

<p align="center"><img src="screenshots/gallery/team-mobile.png" width="300" alt="Equipo: Trabajo desde una pantalla pequeña; estado Cola móvil"></p>

**Qué ha pasado:** La cola se presenta con navegación móvil. **Quién actúa ahora:** El equipo abre su siguiente tarea. **Qué no demuestra:** Todos los dispositivos ni zoom nativo.

[Ampliar captura](screenshots/gallery/team-mobile.png)

</details>

<a id="captura-25"></a>

<details><summary>25 · Incidencia: Recibida — Equipo</summary>

Ruta: `/desk/messages/:id` · Estado: **open** · Reloj: 2026-11-17 Europe/Madrid.

![Equipo: Incidencia: Recibida; estado open](screenshots/gallery/case-open.png)

**Qué ha pasado:** El cliente abrió una incidencia y aún no se inició la revisión. **Quién actúa ahora:** El equipo revisa. **Qué no demuestra:** Resultado de una reparación ni pago real.

[Ampliar captura](screenshots/gallery/case-open.png)

</details>

<a id="captura-26"></a>

<details><summary>26 · Incidencia: En revisión — Equipo</summary>

Ruta: `/desk/messages/:id` · Estado: **in_review** · Reloj: 2026-11-17 Europe/Madrid.

![Equipo: Incidencia: En revisión; estado in_review](screenshots/gallery/case-in_review.png)

**Qué ha pasado:** El equipo pasó la incidencia recibida a revisión. **Quién actúa ahora:** El equipo investiga. **Qué no demuestra:** Resultado de una reparación ni pago real.

[Ampliar captura](screenshots/gallery/case-in_review.png)

</details>

<a id="captura-27"></a>

<details><summary>27 · Incidencia: Esperando información — Equipo</summary>

Ruta: `/desk/messages/:id` · Estado: **waiting** · Reloj: 2026-11-17 Europe/Madrid.

![Equipo: Incidencia: Esperando información; estado waiting](screenshots/gallery/case-waiting.png)

**Qué ha pasado:** Desde revisión, el equipo solicitó información adicional. **Quién actúa ahora:** El cliente aporta información. **Qué no demuestra:** Resultado de una reparación ni pago real.

[Ampliar captura](screenshots/gallery/case-waiting.png)

</details>

<a id="captura-28"></a>

<details><summary>28 · Incidencia: Aprobada — Equipo</summary>

Ruta: `/desk/messages/:id` · Estado: **approved** · Reloj: 2026-11-17 Europe/Madrid.

![Equipo: Incidencia: Aprobada; estado approved](screenshots/gallery/case-approved.png)

**Qué ha pasado:** Desde revisión, el equipo aprobó la incidencia de demostración. **Quién actúa ahora:** El cliente consulta la decisión del equipo. **Qué no demuestra:** Resultado de una reparación ni pago real.

[Ampliar captura](screenshots/gallery/case-approved.png)

</details>

<a id="captura-29"></a>

<details><summary>29 · Incidencia: Rechazada — Equipo</summary>

Ruta: `/desk/messages/:id` · Estado: **rejected** · Reloj: 2026-11-17 Europe/Madrid.

![Equipo: Incidencia: Rechazada; estado rejected](screenshots/gallery/case-rejected.png)

**Qué ha pasado:** Desde revisión, el equipo rechazó la incidencia de demostración. **Quién actúa ahora:** El cliente puede consultar el resultado. **Qué no demuestra:** Resultado de una reparación ni pago real.

[Ampliar captura](screenshots/gallery/case-rejected.png)

</details>

<a id="captura-30"></a>

<details><summary>30 · Incidencia: Resuelta — Equipo</summary>

Ruta: `/desk/messages/:id` · Estado: **resolved** · Reloj: 2026-11-17 Europe/Madrid.

![Equipo: Incidencia: Resuelta; estado resolved](screenshots/gallery/case-resolved.png)

**Qué ha pasado:** El equipo cerró como resuelta una incidencia en revisión. **Quién actúa ahora:** Cliente y equipo consultan el historial. **Qué no demuestra:** Resultado de una reparación ni pago real.

[Ampliar captura](screenshots/gallery/case-resolved.png)

</details>

<a id="captura-31"></a>

<details><summary>31 · Los servicios del negocio — Propietario</summary>

Ruta: `/studio` · Estado: **Catálogo** · Reloj: 2026-11-17 Europe/Madrid.

![Propietario: Los servicios del negocio; estado Catálogo](screenshots/gallery/owner-products.png)

**Qué ha pasado:** El propietario ve los productos configurados. **Quién actúa ahora:** Elige uno o crea otro. **Qué no demuestra:** Multiworkspace.

[Ampliar captura](screenshots/gallery/owner-products.png)

</details>

<a id="captura-32"></a>

<details><summary>32 · Partir de una base — Propietario</summary>

Ruta: `/studio?new=1` · Estado: **Nuevo servicio** · Reloj: 2026-11-17 Europe/Madrid.

![Propietario: Partir de una base; estado Nuevo servicio](screenshots/gallery/owner-new-service.png)

**Qué ha pasado:** Se ofrecen bases con preguntas y reglas iniciales. **Quién actúa ahora:** El propietario elige y revisa lo heredado. **Qué no demuestra:** Comprensión automática del negocio.

[Ampliar captura](screenshots/gallery/owner-new-service.png)

</details>

<a id="captura-33"></a>

<details><summary>33 · Decidir el precio — Propietario</summary>

Ruta: `/studio?product=bicycle` · Estado: **Editor** · Reloj: 2026-11-17 Europe/Madrid.

![Propietario: Decidir el precio; estado Editor](screenshots/gallery/owner-editor.png)

**Qué ha pasado:** El precio se configura con controles visuales. **Quién actúa ahora:** El propietario ensaya y guarda. **Qué no demuestra:** Que guardar publique el cambio.

[Ampliar captura](screenshots/gallery/owner-editor.png)

</details>

<a id="captura-34"></a>

<details><summary>34 · Cambios pendientes — Propietario</summary>

Ruta: `/studio?product=bicycle` · Estado: **Sin guardar** · Reloj: 2026-11-17 Europe/Madrid.

![Propietario: Cambios pendientes; estado Sin guardar](screenshots/gallery/owner-unsaved.png)

**Qué ha pasado:** El propietario cambió Esencial a 149 €. **Quién actúa ahora:** Debe guardar el borrador. **Qué no demuestra:** Persistencia antes de guardar.

[Ampliar captura](screenshots/gallery/owner-unsaved.png)

</details>

<a id="captura-35"></a>

<details><summary>35 · Borrador guardado — Propietario</summary>

Ruta: `/studio?product=bicycle` · Estado: **Guardado** · Reloj: 2026-11-17 Europe/Madrid.

![Propietario: Borrador guardado; estado Guardado](screenshots/gallery/owner-saved.png)

**Qué ha pasado:** La tarifa de 149 € quedó en un borrador. **Quién actúa ahora:** El propietario revisa y publica. **Qué no demuestra:** Cambio de los precios ya publicados.

[Ampliar captura](screenshots/gallery/owner-saved.png)

</details>

<a id="captura-36"></a>

<details><summary>36 · Revisar antes de publicar — Propietario</summary>

Ruta: `/studio?view=publish` · Estado: **Listo para revisar** · Reloj: 2026-11-17 Europe/Madrid.

![Propietario: Revisar antes de publicar; estado Listo para revisar](screenshots/gallery/owner-publish-draft.png)

**Qué ha pasado:** El borrador muestra diferencias respecto al producto publicado. **Quién actúa ahora:** El propietario decide publicar. **Qué no demuestra:** Publicación efectuada en esta captura.

[Ampliar captura](screenshots/gallery/owner-publish-draft.png)

</details>

<a id="captura-37"></a>

<details><summary>37 · Dos pestañas, una revisión nueva — Propietario</summary>

Ruta: `/studio?product=bicycle` · Estado: **Conflicto** · Reloj: 2026-11-17 Europe/Madrid.

![Propietario: Dos pestañas, una revisión nueva; estado Conflicto](screenshots/gallery/owner-conflict.png)

**Qué ha pasado:** Una pestaña guardó primero; la segunda recibió un rechazo real. **Quién actúa ahora:** El propietario elige «Cargar la última revisión». **Qué no demuestra:** Colaboración simultánea en tiempo real.

[Ampliar captura](screenshots/gallery/owner-conflict.png)

</details>

<a id="captura-38"></a>

<details><summary>38 · La identidad del negocio — Propietario</summary>

Ruta: `/studio?view=brand` · Estado: **Marca** · Reloj: 2026-11-17 Europe/Madrid.

![Propietario: La identidad del negocio; estado Marca](screenshots/gallery/owner-brand.png)

**Qué ha pasado:** La identidad se configura desde el área del propietario. **Quién actúa ahora:** El propietario revisa y guarda. **Qué no demuestra:** Reescritura de marca en acuerdos históricos.

[Ampliar captura](screenshots/gallery/owner-brand.png)

</details>

<a id="captura-39"></a>

<details><summary>39 · Ensayar desde el móvil — Propietario</summary>

Ruta: `/studio?product=bicycle` · Estado: **Vista previa móvil** · Reloj: 2026-11-17 Europe/Madrid.

<p align="center"><img src="screenshots/gallery/owner-mobile-preview.png" width="300" alt="Propietario: Ensayar desde el móvil; estado Vista previa móvil"></p>

**Qué ha pasado:** El propietario abre el ensayo del presupuesto. **Quién actúa ahora:** Comprueba el precio antes de publicar. **Qué no demuestra:** Todas las combinaciones de campos.

[Ampliar captura](screenshots/gallery/owner-mobile-preview.png)

</details>

<a id="captura-40"></a>

<details><summary>40 · Cinco resultados reales — Visitante</summary>

Ruta: `/prueba` · Estado: **Comprobado** · Reloj: 2026-11-17 Europe/Madrid.

![Visitante: Cinco resultados reales; estado Comprobado](screenshots/gallery/proof-passed.png)

**Qué ha pasado:** Una ejecución aislada completó las cinco comprobaciones. **Quién actúa ahora:** La persona puede abrir sus observaciones. **Qué no demuestra:** Certificación de seguridad o producción.

[Ampliar captura](screenshots/gallery/proof-passed.png)

</details>

## Estados sin imagen: pruebas y pendientes

La selección se amplía respecto a las 34 imágenes propuestas inicialmente para incluir los seis estados de incidencias y la diferencia entre editar, guardar y publicar. Se omiten capturas redundantes de listas y no se distribuyen imágenes de respuestas simuladas sin una etiqueta visible.

| Estado                                                            | Evidencia reproducible                                                                              | Alcance                                                                                                                    |
| ----------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Prueba: roto y no verificado                                      | [Presentación](../e2e/proof-presentation.spec.ts)                                                   | **Simulado** por interceptación de respuesta; demuestra presentación y recuperación, no una vulnerabilidad encontrada.     |
| Prueba: ejecutando, transporte fallido y reintento                | [Resiliencia](../e2e/resilience.spec.ts)                                                            | Transporte controlado por la prueba; no fallo real de un proveedor.                                                        |
| Guardando, error de red, respuesta perdida y navegación cancelada | [Recuperación del editor](../e2e/editor-recovery.spec.ts), [resiliencia](../e2e/resilience.spec.ts) | Fallos de transporte inducidos; revisión local y CI, cuando conste en validación.                                          |
| Documento inválido, extracción y cuatro revisiones                | [Importación](../e2e/owner.spec.ts)                                                                 | PDF de prueba; sin OCR ni proveedor de IA externo en vivo.                                                                 |
| Otro cliente intenta leer un documento                            | [Recorrido y aislamiento](../e2e/journeys.spec.ts)                                                  | Rechazo del servidor, no solo ausencia de un botón.                                                                        |
| Validación de solicitud incompleta                                | **No observado** como captura ni prueba específica de todos los campos                              | Las reglas de dominio tienen tests; eso no sustituye comprobar cada mensaje de formulario.                                 |
| Fallo y recuperación del pago simulado                            | [Atomicidad](../tests/operations.test.ts), [controles negativos](../tests/proof.test.ts)            | Fallo inyectado después de iniciar escrituras; rollback y reintento. Sin captura del error en el portal ni proveedor real. |
| Publicación completada y precio nuevo                             | [Publicación e historia](../e2e/journeys.spec.ts)                                                   | El acuerdo anterior conserva el importe; no se reescriben sus condiciones.                                                 |

## Cuatro estados pendientes de la revisión 37

| Estado                                    | Evidencia actual                                                                                                                                                                             |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Cola del equipo sin nada pendiente        | **No observado** en esta entrega visual; no se infiere de una cola con registros.                                                                                                            |
| Publicación con contador distinto de cero | **Capturado** en «Revisar antes de publicar»: un cambio pendiente.                                                                                                                           |
| Texto singular de la barra de guardado    | **No observado** de forma aislada; la captura no se usa para afirmar esta comprobación.                                                                                                      |
| Receta integrada en la landing            | **No observado** como recorrido funcional específico. [Resiliencia](../e2e/resilience.spec.ts) mide la geometría de los controles de la landing; eso no equivale a comprobar toda la receta. |

## Fuera de esta evidencia

No se han capturado todas las combinaciones de campos, roles, temas y tamaños. El ejemplo de coche permanece en el catálogo, pero no tiene recorrido visual propio. Las validaciones nativas de cada navegador, todos los errores HTTP, Safari, Firefox, zoom nativo y lectores de pantalla no están cubiertos por esta galería. La pantalla de impresión es una vista del medio CSS, no la validación de cada impresora.

El README usa siete imágenes para explicar el recorrido. Esta guía es un atlas consultable por estado, no un certificado de que el producto entero esté revisado.
