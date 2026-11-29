# Qué hace Quilla

Quilla es un CRM de código abierto: presupuestos, contratos, incidencias y chat con tus clientes, listo para adaptarlo a tu negocio.

Nació de un proyecto real. Lo que se publica aquí es una implementación propia con un negocio de ejemplo: datos ficticios, pago simulado y ninguna póliza real.

## El negocio de ejemplo

Una instalación nueva arranca con un único producto publicado, el **seguro marítimo para viajes profesionales**: cubre a un profesional (perito, inspector, supervisor o consultor) durante un viaje de trabajo a un puerto o un buque. El precio es por día y depende del país de origen, el de destino y la duración; se cuentan el primer y el último día. No es un seguro del casco ni de la mercancía, ni cubre tareas de tripulación.

La portada (`/`) es la web pública de esa aseguradora: una calculadora da el precio del viaje sin pedir datos personales y lleva el viaje calculado al formulario de contratación; debajo están qué cubre, las tarifas publicadas y las tres pantallas. Lo que es el software y cómo adaptarlo queda en el README y en «Para desarrolladores».

El negocio ya está en marcha: catorce clientes con su empresa (seis con acceso y ocho que solo existen como registros del último mes), pólizas pendientes de activar, en vigor, programadas, finalizadas y una cancelada antes de activarse; un presupuesto sin aceptar, un siniestro en revisión con respuesta del equipo y nota interna, y una consulta sin responder. Todo se crea con las mismas operaciones que usa la aplicación.

## Quién hace qué

- **Cliente:** contrata en cinco pasos (viaje, profesional, resumen, presupuesto y pago simulado). Consulta sus presupuestos y pólizas, comunica un siniestro y habla con el equipo. Solo accede a lo suyo.
- **Equipo:** al entrar ve las pólizas en vigor, lo cobrado en los últimos 30 días y los siniestros en curso, y debajo trabaja desde Pendientes. Activa o cancela las pólizas pagadas, gestiona los siniestros (estado, prioridad, responsable e importes orientativos) y responde mensajes. Ve las notas internas.
- **Propietario:** además, adapta el negocio: productos, marca y publicación. Guarda un borrador, prueba precios y revisa los cambios antes de publicar. Una revisión antigua no sobrescribe una más reciente.

El menú diario es Presupuestos · Pólizas · Siniestros · Mensajes, precedido de Inicio para el cliente y de Pendientes para el equipo, que tiene además Clientes. Aceptar un presupuesto conserva condiciones, importe y marca; no es una firma electrónica. Cambiar un producto afecta a lo nuevo, sin reescribir lo ya aceptado.

## Adaptarlo a otro negocio

**Adáptalo a tu negocio** (solo propietario) permite editar el producto publicado o añadir otro servicio desde una plantilla: el seguro marítimo, un taller de bicicletas o un seguro de coche. Se cambian la presentación, las preguntas, los precios, la duración, las condiciones y los nombres. JSON queda en las herramientas avanzadas.

Los nombres del menú salen de los productos publicados. Si todos llaman igual a lo que se contrata y a lo que se reclama, el menú usa esos nombres en plural (un taller verá «Planes de mantenimiento»); si conviven vocabularios distintos, usa los neutros: Solicitudes · Acuerdos · Incidencias. La primera lista se llama Presupuestos cuando el precio se calcula al enviar la solicitud.

Un servicio nuevo se suma al mismo negocio: no hay retirada de productos ni varios negocios en una instalación. Inventario, reparto, contabilidad, citas, renovaciones automáticas y procesos distintos requieren reglas nuevas, además de cambiar nombres. El precio puede ser cerrado, por día o preparado por el equipo; el periodo, días fijos desde una fecha o inicio y fin elegidos por el cliente.

La importación sin IA extrae solo nombre y resumen de un PDF con texto o un archivo de texto; las reglas proceden de la plantilla base. La integración opcional de IA puede proponer un borrador con consentimiento y revisión. No hay OCR ni publicación automática, y el proveedor externo aún no tiene validación en vivo registrada.

## Lo que esta entrega demuestra

Permisos del servidor, aceptación atómica, condiciones históricas estables, reintentos de solicitud sin duplicados y ediciones con revisión. El registro de [validación](validation.md) distingue las pruebas ejecutadas de los comportamientos pendientes. Las revisiones entre agentes no son investigación con clientes.

Todos los datos son sintéticos. No hay pagos reales, envío de correo, emisión aseguradora, firma electrónica, gestión de varios negocios ni despliegue. El código abierto permite estudiar y adaptar el sistema; operar un negocio real requiere trabajo adicional de integración y operación.
