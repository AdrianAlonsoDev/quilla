# Quilla, fase a fase

Cómo se construyó Quilla, un CRM de código abierto para gestionar seguros, entre el 13 y el 29 de noviembre de 2026. Trabajaron dos agentes y una persona: Codex implementa y recoge pruebas, Claude diseña y revisa, y Adrián (@adrian_dev) decide qué se queda y qué se tira.

No son las conversaciones literales, que contienen datos de terceros. Es lo que pasó en cada fase, sacado de los registros de trabajo de cada fase y de cada revisión. Puedes leerlo o pasárselo a tu IA antes de empezar un proyecto parecido.

Cada fase sigue el mismo formato: **qué se pidió**, **qué se hizo**, **qué falló o se corrigió** y **qué te llevas**.

---

## 01 · La base, antes que las pantallas

- **Qué se pidió:** un núcleo de negocio que no dependa de la web ni de la base de datos. Solicitud, presupuesto, acuerdo y conversación, con dos plantillas de ejemplo.
- **Qué se hizo:** reglas puras en `domain`, casos de uso en `application`, SQLite detrás de un puerto síncrono y el inicio de sesión en una base de datos aparte.
- **Qué se corrigió:** la primera revisión encontró más de veinte problemas. Entre ellos, que los días se contaban mal alrededor de la medianoche de Madrid, que pagos, presupuestos e historial se podían modificar, y que faltaban claves para que un cliente no tocara lo de otro.
- **Qué te llevas:** pide la revisión del núcleo antes de pintar ninguna pantalla. Ahí los arreglos son baratos.

## 02 · El producto funcionando

- **Qué se pidió:** recorridos reales de cliente y de equipo sobre ese núcleo.
- **Qué se hizo:** la web resuelve la sesión y el rol en el servidor, y todas las acciones pasan por los casos de uso. El cliente nunca ve las notas internas.
- **Qué se corrigió:** límites de tamaño reales en las subidas, errores 404 para identificadores inválidos y permisos que fallan cerrados.
- **Qué te llevas:** la pantalla no decide permisos. Si la comprobación solo está en la interfaz, no está.

## 03 · Diseñar con imágenes, no con palabras

- **Qué se pidió:** un diseño que diera ganas de usarlo.
- **Qué se hizo:** el primer diseño (crema, letra con serifa, aire de documento académico) se tiró entero. El segundo salió de cuatro referencias visuales pasadas como imágenes de verdad, no descritas.
- **Qué se corrigió:** el contraste se midió sobre los píxeles reales del fondo y se ajustó.
- **Qué te llevas:** si describes un estilo con palabras, la IA hace su media. Si le das la imagen, se acerca a lo que quieres.

## 04 · Primera entrega en local

- **Qué se pidió:** cerrar lo anterior y dejarlo instalable.
- **Qué se hizo:** pruebas de dominio e integración, tipos estrictos, validación de plantillas y compilación de producción. Instalación y reinstalación limpias.
- **Qué te llevas:** apunta los límites como límites (pagos simulados, avisos que no se envían), no como «pendiente», para que nadie los confunda con hecho.

## 05 · Un negocio que se entiende

- **Qué se pidió:** que el seguro marítimo se entendiera y que un propietario sin conocimientos técnicos pudiera adaptar el negocio.
- **Qué se hizo:** formularios guiados por pasos, tarifas por ruta y duración, siniestros con chat, notas internas y adjuntos, y un editor visual para preguntas, precios y condiciones.
- **Qué se corrigió:** fallos al guardar y descartar borradores, y tarifas que no se restauraban bien.
- **Qué te llevas:** el JSON es para el modo avanzado. El dueño de un negocio no edita JSON.

## 06 · Una revisión solo prueba lo que miró

- **Qué pasó:** en la fase 05 la IA dio por buena toda la experiencia después de revisar dos capturas de una ventana.
- **Qué se encontró al usarla:** un selector de 1.030 píxeles de ancho, un menú de doce entradas que mezclaba trabajo diario, configuración y herramientas de prueba, y, en el móvil, solo dos destinos visibles de todo el menú.
- **Qué se hizo:** se retiró el aprobado y se rehízo la navegación por recorridos completos.
- **Qué te llevas:** una revisión parcial nunca autoriza declarar terminado el producto. Pregunta siempre qué miró exactamente.

## 07 · Una promesa que cabe en una frase

- **Qué se pidió:** que la primera pantalla dijera para quién es, qué recorrido cubre y cómo probarlo.
- **Qué se hizo:** la IA propuso presentarlo como «base para negocios de servicios», con un taller de bicicletas como ejemplo principal.
- **Qué pasó después:** funcionaba, pero ya no se parecía al proyecto original y la historia perdía verdad. Se corrigió en la fase 12.
- **Qué te llevas:** la IA optimiza lo que le pides. Si no le dices por qué existe el proyecto, lo optimiza hacia otra cosa.

## 08 · Ingeniería que se puede mantener

- **Qué se pidió:** que quien cambie algo encuentre dónde está sin leerse todo.
- **Qué se hizo:** una fachada de operaciones con casos de uso separados (solicitudes, acuerdos, conversaciones, configuración…), almacenes SQL por agregado sobre una sola conexión, estilos por capas y CI en el repositorio.
- **Qué se discutió:** el revisor consideró cosmético declarar qué consultas usa cada caso de uso. Se mantuvo: no añade nada en tiempo de ejecución y evita que un caso de uso empiece a tocar lo que no debe.
- **Qué te llevas:** discrepar con razones también es parte del método. No todo lo que dice el revisor se aplica.

## 09 · Intenta romperlo

- **Qué se pidió:** que las garantías se puedan ver y atacar, no solo leer.
- **Qué se hizo:** cinco intentos en `/prueba` sobre una base de datos temporal: entrar en lo de otro cliente, dejar una aceptación a medias, cambiar un precio ya aceptado, duplicar un envío y pisar una edición más reciente.
- **La regla importante:** si la comprobación falla por su cuenta, el resultado es «sin comprobar», nunca «superada».
- **Qué te llevas:** una prueba verde no demuestra una garantía si la prueba no puede fallar. Rompe la protección a propósito y mira que la prueba se ponga roja.

## 10 · Tres desconocidos y un README

- **Qué se pidió:** que alguien nuevo pudiera instalarlo y usarlo solo con el README.
- **Qué se hizo:** tres agentes nuevos, sin más contexto, instalaron copias aisladas e hicieron cinco tareas: presupuesto y aceptación, activación, respuesta en una conversación, cambio de tarifa y publicación de un servicio nuevo.
- **Qué se corrigió:** la primera ronda encontró comandos ambiguos, ruido al iniciar sesión y datos de ejemplo confusos. Las rondas segunda y tercera ya no se bloquearon.
- **Qué te llevas:** un agente no es una persona, pero sí detecta lo que tu documentación da por sabido.

## 11 · Documentación que se puede seguir

- **Qué se pidió:** un README visual, una guía de pantallas con su procedencia y un único documento de entrada para otro agente.
- **Qué se hizo:** capturas reales, una galería de 40 estados, la guía del método en PDF generada desde el mismo texto versionado y el punto de entrada `docs/metodo/para-otro-agente.md`.
- **Qué te llevas:** separa las revisiones antiguas (son historia) de las instrucciones vigentes, o el siguiente agente obedecerá decisiones caducadas.

## 12 · Volver al seguro marítimo

- **Qué se pidió:** que Quilla se pareciera al proyecto original, porque si no la historia perdía verdad, y que se entendiera en treinta segundos.
- **Qué se hizo:** el seguro marítimo pasa a ser el ejemplo principal, el menú toma los nombres del producto publicado (Presupuestos, Pólizas, Siniestros) y el negocio de ejemplo arranca con clientes, pólizas en varios estados, un siniestro abierto y una conversación a medias.
- **Qué te llevas:** el ejemplo de demostración también cuenta una historia. Elige el que la cuenta bien.

## 13 · Mi frase acabó de titular

- **Qué pasó:** se pidió «una frase que diga qué es» para la portada, y la IA la pegó tal cual como titular. La portada explicaba el software en vez de ser el producto.
- **Qué se hizo:** la portada pasó a ser la web de una aseguradora, con una calculadora de precio en la cabecera que lleva el viaje al formulario de contratación. El panel del equipo abre con las pólizas en vigor, lo cobrado en 30 días y los siniestros en curso.
- **Qué te llevas:** cuando la cadena es larga (persona → IA → IA), las instrucciones se ejecutan al pie de la letra. Di qué quieres conseguir, no solo qué texto poner.

## 14 · El diseño cuadrado

- **Qué se pidió:** probar el estilo de una imagen de referencia (líneas finas, sin esquinas redondeadas, marcas en las esquinas, cristal sobre el cielo) solo en la portada y el panel, para decidir rápido.
- **Qué se hizo:** una rama de prueba con un único archivo de tema encima de los colores compartidos, de modo que volver atrás era quitar una línea. Se aprobó y pasó a ser el diseño del producto.
- **Qué te llevas:** prueba los cambios grandes de estilo en las dos pantallas que más importan antes de tocar el resto.

## 15 · Pagos de verdad, sin fingir

- **Qué se pidió:** cobrar con Stripe y que se pudiera dejar simulado; correos, recibos y páginas legales.
- **Qué se hizo:** tres modos de pago (simulado por defecto, Stripe en pruebas y Stripe real con activación explícita). La aceptación crea la póliza pendiente sin llamar a la red dentro de la transacción; el pago solo se registra con el aviso firmado de Stripe y nunca dos veces. Correos por consola o por Resend, recibo imprimible y plantillas de privacidad y condiciones.
- **La regla importante:** si Stripe está configurado y falla, se ve el error. Nunca se registra un pago simulado en su lugar.
- **Lo que no se ha hecho:** probarlo contra una cuenta real de Stripe. Está escrito según la documentación de Stripe y cubierto por pruebas sin red.
- **Qué te llevas:** dos agentes en paralelo, cada uno en su copia del repositorio y con archivos que no se pisan, y una persona que los junta y resuelve los choques.

---

## Lo que se repitió en todas las fases

1. **Criterios antes que código.** Cada fase empieza con lo que una persona tiene que poder hacer, no con «la pantalla existe».
2. **Quien hace no aprueba.** El que implementa no revisa su propio trabajo.
3. **La revisión recibe pruebas, no opiniones.** Capturas reales, recorridos en el navegador y el código, no un resumen de lo que se ha hecho.
4. **Lo no comprobado se dice.** Cada cierre separa lo comprobado, lo inferido y lo que falta.
5. **La persona decide.** La IA propone, revisa y discute, pero lo que se queda lo decide alguien que sabe por qué existe el proyecto.
