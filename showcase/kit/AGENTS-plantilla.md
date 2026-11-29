# Trabajar en {{nombre del proyecto}}

<!-- Plantilla sacada de las reglas con las que se construyó Quilla. Guárdala
como AGENTS.md (Codex) o CLAUDE.md (Claude Code) en la raíz del repositorio
y rellena lo que va entre llaves. Borra lo que no aplique. -->

{{nombre}} es {{una frase: qué es y para quién}}. Su origen, en una frase: «{{de dónde sale}}». No prometas más de lo que hace y no lo presentes como una plataforma genérica.

## Quién hace qué

- **{{agente de implementación}}** implementa, recoge pruebas del navegador y ejecuta las comprobaciones.
- **{{agente de diseño y revisión}}** diseña la experiencia y revisa código y capturas.
- **{{persona responsable}}** decide qué se queda y qué se tira.
- Nadie aprueba su propio trabajo. A quien revisa se le pasa el código, las capturas reales y las pruebas, no un resumen.

## Cómo se trabaja

- Lee `docs/STATUS.md` antes de empezar. Las revisiones antiguas son historia, no instrucciones.
- Cada fase va en su rama (`phase/NN-nombre`) y empieza escribiendo los criterios de aceptación como tareas de una persona, no como «la pantalla existe».
- Incluye contraejemplos: otro usuario intentando leer lo ajeno, envíos repetidos, fallos a mitad de una operación, pantallas estrechas, textos largos y listas vacías.
- Al cerrar una fase, entrega cinco cosas: qué cambió, qué está comprobado, cómo se comprobó, qué queda fuera y cuál es la siguiente decisión.

## Arquitectura e invariantes

- Reglas puras en `domain`, casos de uso en `application`, SQL con parámetros en `database`, sesión y HTTP en la web. La interfaz no importa persistencia ni secretos.
- Los permisos se resuelven en el servidor. Cada acceso comprueba a quién pertenece el registro.
- Importes en enteros (céntimos). Lo que se acepta o se paga se guarda en una sola transacción, y dentro de una transacción no hay llamadas de red.
- Lo aceptado no cambia: guarda una copia de las condiciones y del precio en el momento de aceptar.
- Los envíos repetidos devuelven el mismo registro. Las ediciones llevan número de revisión y una antigua no pisa a una nueva.
- {{reglas propias de tu negocio}}

## Experiencia

- Si «más completo» y «más fácil de entender» chocan, gana lo fácil de entender.
- El menú diario solo tiene el trabajo de cada día. La configuración y las herramientas de desarrollo van aparte.
- Lo que es de ejemplo lo dice: datos ficticios, pagos simulados, documentos sin validez.

## Qué cuenta como hecho

- Pruebas con sentido (de dominio e integración), tipos estrictos y compilación de producción, en verde.
- Recorridos de navegador guardados en el repositorio y repetibles.
- Lo no comprobado se dice. Una prueba verde no demuestra una garantía si esa prueba no puede fallar.
- Un arreglo parcial no es una aprobación global. Un agente que completa una tarea no es una persona validando el producto.

## Límites

- No se publica, despliega, cobra ni contacta a nadie sin una instrucción nueva de {{persona responsable}}.
- Nunca se suben secretos, bases de datos, historiales privados ni respuestas en bruto de los modelos.
- {{lo que no debe aparecer nunca en el repositorio}}
