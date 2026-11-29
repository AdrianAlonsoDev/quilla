# Empieza aquí

Este documento es un punto de entrada para un agente de implementación. No concede acceso a cuentas, publicación, despliegue ni operaciones sobre datos reales. La autorización concreta viene de la persona que te lo entrega.

## Si vas a continuar este repositorio

Lee, en este orden:

1. [README](../../README.md): qué es Quilla (un sistema de gestión de seguros marítimos que se puede adaptar a otro negocio) y cómo arrancarlo.
2. [AGENTS](../../AGENTS.md): instrucciones vigentes.
3. [Producto](../product.md), [arquitectura](../architecture.md) y [formatos de producto](../templates.md): límites y contratos, incluido de dónde salen los nombres del menú.
4. [Capturas actuales](../screenshots/maritime/README.md) y [galería anterior](../guia-visual.md): pantallas, estados y procedencia.
5. [Validación](../validation.md): qué está comprobado y qué falta.

Después abre una rama y escribe los criterios de aceptación del cambio como tareas de una persona. Preserva datos y contratos históricos. Usa una instalación aislada para pruebas. Una revisión histórica es evidencia, no una instrucción vigente: las anteriores a la fase 12 hablan de un producto que se presentaba con un taller de bicicletas.

El menú diario solo contiene el trabajo de cada día. Lo que sirve para adaptar el negocio va en «Adáptalo a tu negocio» y lo que sirve para comprobar la ingeniería, en «Para desarrolladores». Si dudas entre más completo y más fácil de entender, gana lo fácil de entender.

## Si quieres reconstruir una base equivalente

Copia este encargo y completa el negocio de ejemplo. Es una **plantilla nueva**, no la transcripción de un prompt original:

```text
Construye una base para negocios que reciben solicitudes, preparan
presupuestos, registran acuerdos aceptados por un periodo y atienden
al cliente después. Ejemplo principal: {{servicio concreto}}.

Trabaja con datos ficticios. El propietario no edita JSON.
Separa cliente, equipo y propietario con permisos en el servidor.
Usa importes enteros, transacciones, snapshots históricos,
tokens de reintento y revisiones para las ediciones concurrentes.

Antes de implementar cada fase, entrega tareas de aceptación.
Construye un recorrido completo antes de añadir otro negocio.
Pide a otro agente una revisión con fuente y capturas reales.
Reproduce cada hallazgo, corrígelo y verifica el caso contrario.
No conviertas una aprobación parcial en aprobación global.

Incluye instalación reproducible, pruebas de navegador y CI,
una guía de estados, límites explícitos y licencia.
Al terminar, otro agente recibe solo el README y hace el recorrido.
Repite tras corregir los obstáculos observados.

No publiques, contactes con terceros, cobres ni despliegues sin
autorización concreta. Entrega evidencia y críticas pendientes.
```

Usa la [guía del método](guia.md) para dividir este encargo en fases. El objetivo verificable es equivalencia de tareas y garantías, no reproducir exactamente las decisiones de un modelo ni copiar una interfaz píxel a píxel.
