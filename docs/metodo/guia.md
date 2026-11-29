# Cómo se construyó Quilla

Un método repetible; no promete resultados idénticos.

Edición 02 · 18 de noviembre de 2026 · Código, decisiones y evidencia.

Quilla es un CRM de código abierto: presupuestos, contratos, incidencias y chat con tus clientes, listo para adaptarlo a tu negocio. Esta guía explica cómo se construyó para que otra persona pueda estudiarlo y adaptarlo.

Un prototipo hecho con IA sirve para empezar. Para atender clientes de verdad hacen falta además decisiones de ingeniería y alguien que las dirija y las revise; de eso trata este método.

Para agentes, empieza por [el documento de entrada](para-otro-agente.md). Para personas, este PDF acompaña al código: no sustituye la aplicación ni las pruebas.

## 01 · Una promesa que cabe en una frase

Quilla es un CRM de código abierto: presupuestos, contratos, incidencias y chat con tus clientes, listo para adaptarlo a tu negocio.

El orden importa. Lo primero que se ve es un negocio concreto en marcha: un seguro para profesionales que viajan a trabajar en puertos y buques, con sus presupuestos, pólizas, siniestros y mensajes. Lo segundo es que el mismo sistema se adapta: un taller de bicicletas usa el mismo recorrido con otras preguntas, otros precios y otros nombres.

El alcance termina ahí. Inventario, citas, contabilidad, emisión aseguradora, firma electrónica y pagos reales requieren desarrollo adicional. Decidir estos límites fue parte del diseño; añadir más módulos no habría demostrado mejor la idea.

![La portada de la edición 01, cuando el primer ejemplo era el taller de bicicletas](../screenshots/gallery/landing.png)

Hasta la fase 11 la promesa era más general («una base para negocios de servicios») y el primer ejemplo era el taller. Estaba bien construido, pero quien abría el proyecto no entendía a la primera qué era. La fase 12 no añadió funciones: ordenó. El menú diario se quedó con el trabajo de cada día y con los nombres del producto publicado; la adaptación y la ingeniería pasaron a dos entradas secundarias. La regla fue: entre más completo y más fácil de entender, gana lo fácil de entender.

**Decisión verificable:** la landing, el README y la aplicación describen el mismo trabajo, con un ejemplo que se puede recorrer.

Referencia: [producto y alcance](../product.md).

## 02 · Quién decide y qué aporta cada uno

**PERSONA.** Define para quién sirve el producto, qué merece la pena construir, sus preferencias visuales y qué puede publicarse. Su autorización no se sustituye por la opinión de un modelo.

**AGENTE · Implementación.** Codex organiza el código, ejecuta cambios, reproduce fallos y recoge resultados. Tiene que mostrar lo que ejecutó, no solo lo que esperaba que sucediera.

**AGENTE · Revisión.** Fable 5.2 Very High dirige diseño y experiencia, cuestiona la arquitectura y revisa fuente y capturas. Cuando no ejecuta pruebas, su informe lo dice. Recibir un resultado de otra herramienta no equivale a haberlo comprobado personalmente.

**AGENTE · Primera instalación.** Un agente nuevo recibe únicamente el README y las tareas. Sirve para descubrir instrucciones incompletas y obstáculos del recorrido; no representa a un propietario real ni demuestra demanda.

Los papeles no son fijos. En la fase 12 se invirtieron: Fable dirigió el diseño y escribió la implementación sin poder ejecutar nada; Codex orquestó, revisó y ejecutó las pruebas y el navegador. La regla no cambió: nadie aprueba su propio trabajo, y lo ejecutado se distingue de lo leído.

El trabajo se organiza alrededor de decisiones y evidencia. El revisor puede equivocarse; el implementador también. Una discrepancia se resuelve con un caso concreto, una prueba o una limitación explícita.

Referencia: [instrucciones vigentes](../../AGENTS.md) y [criterios de evidencia](../excellence-plan.md).

## 03 · El bucle de trabajo

Definir una tarea → implementar → revisar → buscar el contraejemplo → comprobar → registrar.

Cada vuelta empieza con una persona haciendo algo: pedir un presupuesto, activar un servicio, recuperar una edición. «La pantalla existe» no sirve como criterio de aceptación.

La implementación aporta el cambio y una primera comprobación. La revisión recibe fuente suficiente y capturas reales, señala qué ha leído y pide la evidencia que falta. Después se intenta reproducir el problema y se añade una regresión si protege un comportamiento importante.

La salida de una fase contiene cinco cosas: qué cambió, qué está comprobado, cómo se comprobó, qué queda fuera y cuál es la siguiente decisión. La rama se integra después de resolver los bloqueos de ese alcance.

**PROMPT ORIGINAL · PERSONA → AGENTE · español**

```text
[…]
Antes de construir cada fase, escribe los criterios de aceptación
como tareas de una persona, no como "la pantalla existe".
[…]
```

[Extracto conservado y procedencia](../prompts/phase-acceptance-excerpt.md). Se han normalizado solo los saltos de línea; […] marca los cortes. No es una transcripción completa.

## 04 · Dar contexto sin volcarlo todo

Un agente necesita un objetivo, restricciones, contratos y evidencia pertinente. Un historial enorme sin jerarquía puede ocultar lo que sigue vigente.

En Quilla, las instrucciones actuales están separadas de las revisiones históricas. Los datos de ejecución, bases de prueba y cargas crudas de proveedores quedan fuera de la distribución.

**PLANTILLA · preparar una fase**

```text
Objetivo de esta fase: {{tarea de una persona}}.
Persona y rol: {{cliente, equipo o propietario}}.
Entrada: {{estado inicial y datos ficticios}}.
Resultado observable: {{qué puede hacer al terminar}}.

Lee {{archivos de contratos y comportamiento}}.
Conserva {{invariantes y datos históricos}}.
No amplíes el alcance a {{capacidades excluidas}}.

Antes de cambiar código, escribe criterios de aceptación.
Después aporta el cambio, la evidencia y un contraejemplo.
Separa lo observado de lo inferido y de lo no comprobado.
```

Entrega al revisor el archivo completo cuando el contexto pueda cambiar la conclusión; un fragmento aislado no siempre basta para revisar permisos o transacciones.

## 05 · Construir por recorridos

**Primero, la base.** Identidad, roles, cliente, solicitud, presupuesto, acuerdo y conversación. El dominio se entiende antes de diseñar un editor genérico.

**Después, un recorrido completo.** El cliente solicita y acepta; el equipo revisa y activa; ambos pueden seguir hablando. Un segundo ejemplo comprueba si la estructura se puede adaptar sin fingir universalidad.

**Luego, la configuración.** El propietario cambia preguntas, precios, duración y condiciones. Se guarda un borrador, se ensaya y se publica. Las herramientas avanzadas quedan aparte.

**A continuación, los errores.** Respuestas perdidas, reintentos, ediciones simultáneas, listas vacías y estados temporales. Se comprueba qué conserva la persona y cómo puede continuar.

**Por último, la lectura externa.** Un README instalable, documentación visual, evidencia reproducible y una distribución limpia. Un agente nuevo intenta completar las tareas sin ayuda del implementador.

Los [registros de fases](../excellence-plan.md) muestran la secuencia real, incluidas vueltas y correcciones. Esta organización es una síntesis didáctica, no una cronología completa.

## 06 · Cinco garantías antes de ampliar funciones

**Permisos en el servidor.** Otro cliente no puede leer o aceptar lo ajeno; el propietario y el equipo tienen acciones diferentes. Ocultar un botón no basta.

**Operaciones completas.** Si falla la aceptación, tampoco quedan un acuerdo, un pago o avisos parciales. La prueba debe fallar después de iniciar las escrituras para comprobar el rollback.

**Historia inmutable.** Un precio nuevo cambia las solicitudes nuevas. El acuerdo aceptado conserva las condiciones y el importe originales.

**Reintentos sin duplicados.** El mismo envío vuelve a su registro. Reutilizar su token con respuestas distintas produce un conflicto explícito.

**Edición con revisión.** Una pestaña antigua no puede sobrescribir ni publicar la revisión nueva. La recuperación exige una decisión reconocible y conserva las ediciones hasta esa decisión.

**EJECUCIÓN · local, macOS y Node 22.23.3**

`pnpm check`, que incluye `pnpm test`, ejecutó [tests/proof.test.ts](../../tests/proof.test.ts): las comprobaciones positivas se acompañan de controles negativos que retiran una protección dentro del test. La prueba detecta la rotura. Alcance y resultados en [la matriz de evidencia](../claims.md).

## 07 · Una arquitectura que ayuda a encontrar el cambio

La web resuelve sesiones y compone dependencias. Los casos de uso realizan el trabajo del negocio. El dominio define contratos y reglas. El adaptador SQL persiste sin convertirse en la interfaz del producto.

```text
apps/web              Pantallas, HTTP y composición del servidor
packages/domain       Reglas, importes, periodos y formatos
packages/application  Casos de uso y puertos
packages/database     Migraciones y adaptador SQLite
packages/auth         Autenticación
packages/ui           Componentes y sistema visual
```

Dividir archivos no implica dividir transacciones. Los almacenes SQL comparten una conexión y los casos de uso conservan una unidad de trabajo. Los importes son enteros en céntimos; las condiciones aceptadas se leen de snapshots.

La separación del editor distingue presentación, sesión de edición, navegación y reconciliación remota. El CSS tiene responsabilidades y capas explícitas. La finalidad es que un cambio se pueda localizar y revisar, no alcanzar una cantidad arbitraria de archivos.

Referencia: [arquitectura y decisiones deliberadas](../architecture.md), [organización del CSS](../styles.md).

## 08 · El propietario decide sobre su negocio

La configuración pregunta qué se ofrece, qué cuenta el cliente, cómo se prepara el precio, cuánto dura el servicio y qué condiciones se aceptan. Un ensayo permite comprobar el resultado antes de publicarlo.

Los precios pueden ser cerrados, por día o preparados por el equipo. Un cambio en la duración requiere revisar las condiciones. Una base nueva hereda preguntas y reglas que deben revisarse; cambiar el nombre no convierte automáticamente un servicio en otro.

![Editor visual del servicio](../screenshots/gallery/owner-editor.png)

Un PDF puede ayudar a iniciar un borrador. Sin IA se extraen solo nombre y resumen; las reglas proceden de la base elegida. La documentación debe decirlo antes de que la persona interprete el resultado como un análisis completo de su negocio.

Referencia: [adaptar productos](../templates.md). La captura ilustra el conjunto; el detalle legible está en la guía visual.

## 09 · Pedir una revisión que pueda discrepar

Una buena revisión identifica persona, tarea, evidencia, consecuencia y gravedad. Debe distinguir fuente inspeccionada, imágenes vistas, ejecución propia y resultados comunicados por otra persona.

**PLANTILLA · revisión independiente**

```text
Revisa {{alcance}} con estos archivos y capturas reales.
No supongas que lo no adjuntado funciona.

Busca primero permisos, escrituras parciales, duplicados,
históricos alterados, pérdida de ediciones y pasos ambiguos.
Para cada hallazgo indica evidencia, consecuencia y gravedad.

Separa bloqueos, mejoras y evolución opcional.
Pide la siguiente comprobación útil cuando falte evidencia.
No apruebes el producto entero por haber revisado un arreglo.
Declara expresamente qué leíste, qué viste y qué ejecutaste.
```

El [brief de experiencia conservado](../prompts/fable-product-experience.md) amplía estas instrucciones.

## 10 · Cuando una prueba verde no demuestra la garantía

**REVISIÓN DE FUENTE · Fable, revisión 34** El revisor no ejecutó pruebas. Encontró que intentar publicar un borrador inexistente podía producir el error esperado incluso si se retiraba la comprobación del rol.

Extracto literal del informe:

```text
The architecture is sound, but several oracles can report
"Resistió" without the guarantee being exercised.
```

Se corrigió el escenario: un propietario crea un borrador real, otro cliente intenta publicarlo con su revisión correcta, se exige el error preciso y un observador independiente comprueba que no se publicó ni cambió la base.

También se amplió la observación de duplicados a presupuestos, mensajes, avisos y actividad. Contar solo solicitudes no detectaba todos los efectos repetidos.

**EJECUCIÓN · local, macOS y Node 22.23.3**

`pnpm check`, que incluye `pnpm test`, ejecutó [tests/proof.test.ts](../../tests/proof.test.ts). Los controles negativos detectan la retirada de cada protección. Esto demuestra sensibilidad en esos casos, no seguridad total.

## 11 · Revisar también la explicación

Una observación correcta puede comunicarse mal. «Falló: borrar el pago» era ambiguo: podía significar que falló el ataque o que falló la protección. La interfaz pasó a enseñar la acción y el resultado observado.

La pantalla de garantías dejó de volcar toda la evidencia de golpe. Ahora muestra cinco conclusiones, límites visibles y observaciones que se abren bajo demanda. Un problema del propio ejecutor se muestra como «sin comprobar».

![Cinco resultados de una ejecución real](../screenshots/gallery/proof-passed.png)

**Límite.** Las capturas no son pruebas de seguridad. Los estados roto y no verificado se simulan solo en [pruebas de presentación](../../e2e/proof-presentation.spec.ts); sus imágenes no se distribuyen. Los intentos reales y controles negativos se ejecutan por separado.

## 12 · Discrepar con razones

Se conservaron contratos TypeScript que limitan las dependencias de cada caso de uso. El revisor los consideró principalmente cosméticos; la implementación los mantuvo porque restringen dependencias sin añadir una abstracción de ejecución.

Se evitó añadir un bloqueo nuevo al reintento tras perder una respuesta. Primero se retuvo la actualización remota, se envió otra vez y se comprobó que existía un único borrador: el contrato del servidor ya cubría ese caso.

La guía inicial se hizo genérica para un cliente sin solicitudes. Enviar siempre a bicicletas habría sido incorrecto para una instalación adaptada a otro servicio.

**Regla de trabajo.** Un desacuerdo necesita una consecuencia concreta y una comprobación. Ni la autoridad del revisor ni la preferencia del implementador sustituyen esa explicación.

## 13 · La primera instalación sin ayuda

**PLANTILLA · agente nuevo**

```text
Recibes solo el README y una copia aislada del proyecto.
No leas la implementación ni los tests para resolver la tarea.

Instala y arranca el proyecto siguiendo el README.
Como cliente, pide y acepta un presupuesto.
Como administrador, actívalo y responde una conversación.
Cambia un precio: comprueba el nuevo y conserva el antiguo.
Crea otro servicio, publícalo y solicítalo como cliente.

Anota cada atasco, acción, resultado y duda de lenguaje.
No pidas pistas al implementador ni inventes resultados.
Distingue problemas del entorno de problemas del producto.
```

Tres agentes completaron las tareas. El primero encontró ambigüedades de instalación y de registros iniciales; las dos rondas posteriores no tuvieron bloqueos del producto. Se comprobaron por separado los resultados persistidos de esas dos rondas.

Las dependencias se instalaron desde la caché disponible. Esto no demuestra una descarga remota sin caché. Los agentes tampoco equivalen a clientes humanos. Referencia: [resultados y límites](../first-use.md).

## 14 · Qué no funcionó y qué sigue abierto

Exponer configuración técnica demasiado pronto complicaba el trabajo del propietario. Una promesa demasiado amplia dificultaba entender el producto. Acumular arreglos de CSS hacía más difícil razonar sobre la interfaz. Las revisiones ayudaron a concretar el alcance y las responsabilidades.

También hubo fallos de implementación reproducidos: navegación durante un guardado, respuesta perdida tras un commit y conflicto entre dos pestañas de un servicio sin publicar. Se corrigieron y quedaron como regresiones de navegador.

Siguen abiertas dos mejoras opcionales: recuperar con más fluidez cambios hechos antes de reconciliar una respuesta perdida, y priorizar mejor la guía cuando conviven solicitudes y acuerdos. No se presentan como casos resueltos por las pruebas existentes.

Faltan personas reales, otros motores de navegador, zoom nativo, accesibilidad completa, proveedores externos y operación en producción. La publicación del código no equivale a estar listo para manejar un negocio real sin adaptación.

## 15 · Repetir las comprobaciones

**EJECUCIÓN · comandos del repositorio**

```sh
pnpm install --frozen-lockfile
pnpm format:check
pnpm check
pnpm templates:validate
pnpm exec playwright install chromium
pnpm test:e2e
```

La suite de navegador construye la aplicación y crea una instalación desechable. No resetea la base habitual. La evidencia de la fase anterior fue 126 pruebas de lógica/integración y 20 recorridos de Chromium; consulta siempre el [registro de validación](../validation.md) para resultados posteriores y CI.

Para regenerar este PDF, instala [sus dependencias](requirements.txt) en un entorno Python y ejecuta:

```sh
python scripts/build-method.py
```

El generador usa esta guía como fuente. La huella del contenido aparece en el colofón. El texto y los prompts son seleccionables; Markdown sigue siendo el formato preferido para entregárselo a un agente.

## 16 · El siguiente agente

Entrega [Empieza aquí](para-otro-agente.md), el README y una tarea concreta. No le pidas «hazlo excelente» sin un resultado observable.

**PLANTILLA · siguiente iteración**

```text
Continúa este proyecto respetando AGENTS.md.
Tarea: {{persona y resultado observable}}.
Estado inicial: {{datos ficticios y contexto necesario}}.
Límites: {{lo que no debe cambiar ni publicarse}}.

Lee los contratos pertinentes y formula la aceptación.
Implementa el cambio más pequeño que complete la tarea.
Pide una revisión de fuente y experiencia con evidencia.
Reproduce los hallazgos, corrige y busca contraejemplos.
Entrega lo comprobado, lo no comprobado y el siguiente paso.
```

La parte transferible es el método: acotar, implementar, discrepar, observar y dejar rastro. Repetir los prompts no garantiza idéntico código ni sustituye el criterio de quien dirige el trabajo.

Comprobación tipográfica de esta edición: á ñ ü ¿ ¡ € → ·
