# Las tres capturas de la portada y del README

Tres capturas de la aplicación en marcha, en el estado que describen. La portada (`/`) y el [README](../../../README.md) muestran estos mismos archivos; no hay copias. Una captura que todavía no existe no se sustituye por otra: la portada enseña solo su texto hasta que se genera.

| Archivo                  | Qué enseña                | Quién y dónde                                               |
| ------------------------ | ------------------------- | ----------------------------------------------------------- |
| `customer-review.png`    | El cliente contrata       | Mira Solís, área de cliente, tema claro, paso «Resumen»     |
| `team-pending.png`       | El administrador gestiona | Alex Moreno, espacio del equipo, tema oscuro, Pendientes    |
| `claim-conversation.png` | El chat                   | Alex Moreno, tema claro, conversación del siniestro de Elio |

## Cómo se generan

Compilación de producción en local, Chrome local, una instalación nueva y aislada (`QUILLA_DATA_DIR` temporal, nunca `.data/`) creada con `pnpm db:setup` el mismo día. Viewport **1200 × 900**, escala 1× (1200 × 900 píxeles), sin estirar la página. Se toman en este orden, porque abrir una conversación la marca como leída:

1. **`team-pending.png`.** Antes de crear ningún dato. Tema oscuro (cookie `quilla-theme=dark`). Entra como `team@quilla.test` y captura `/desk` sin desplazar. Debe verse el menú completo (Pendientes, Presupuestos, Pólizas, Siniestros, Mensajes, Clientes; debajo, Adáptalo a tu negocio y Para desarrolladores) las tres cifras del negocio (pólizas en vigor, cobrado en los últimos 30 días y siniestros en curso) y, debajo, tres pendientes: el siniestro en revisión de Elio Paredes con un mensaje sin leer, la activación de la póliza de Celia Maurel y la consulta sin responder de Mira Solís.
2. **`customer-review.png`.** Tema claro. Entra como `mira@quilla.test`, abre «Contratar seguro» y completa los dos primeros pasos sin enviar nada:
   - Viaje: España → Francia, puerto de origen Valencia, puerto de destino Marsella, buque «Brisa de Levante», sin número IMO, inicio dentro de 7 días y fin dentro de 11 (cinco días).
   - Profesional: pasaporte `DEMO-4101`, teléfono `+34 600 000 101`, empresa «Peritaciones Albufera», puesto «Perita naval», actividad «Peritaje marítimo», descripción «Peritaje de la carga antes de la descarga». Nombre y correo ya vienen rellenos.
   - Captura el paso «Resumen» sin desplazar: el menú del cliente, los cinco pasos con el tercero activo, los datos y el precio estimado que calcule el motor (cinco días a la tarifa europea).
3. **`claim-conversation.png`.** Tema claro. Como `team@quilla.test`, abre desde Pendientes el siniestro «Caída en la escala de acceso durante la inspección» y desplaza hasta que el bloque de la conversación quede arriba (título de la conversación a 28 píxeles del borde superior). Deben verse el mensaje de Elio, el documento adjunto, la respuesta del equipo, la nota interna y el último mensaje de Elio sin contestar; al lado, la póliza enlazada, el estado y la lista de documentos.

Si un estado no cabe o no coincide con esta descripción, se corrige la aplicación o esta descripción; no se recorta ni se retoca la imagen. Los datos son ficticios y las referencias (`AGR-…`, `CASE-…`) cambian en cada instalación.

Las capturas anteriores a la fase 12, con el taller de bicicletas como primer ejemplo, siguen en [`../gallery`](../gallery) y en la [galería pantalla a pantalla](../../guia-visual.md).
