# Los prompts que funcionaron en Quilla

Cuatro encargos que se usaron para construir Quilla, listos para copiar y adaptar. Debajo de cada uno, por qué funciona. Las llaves `{{...}}` son lo que tienes que rellenar.

---

## 1. Abrir una fase

```text
Vamos a trabajar la fase {{nombre}}.

Objetivo: {{qué tiene que poder hacer una persona al terminar}}.

Antes de construir nada, escribe los criterios de aceptación como tareas
de una persona, no como "la pantalla existe". Por ejemplo: "un cliente,
sin leer documentación, pide un presupuesto, ve el precio y lo acepta".

Incluye contraejemplos: otro cliente intentando leer lo ajeno, un envío
repetido, un fallo a mitad de una operación, una pantalla estrecha, un
texto muy largo y una lista vacía.

Límites: {{qué no se toca: datos reales, publicación, pagos, etc.}}.
No añadas funciones que no se han pedido.

Al cerrar, entrega cinco cosas: qué cambió, qué está comprobado, cómo se
comprobó, qué queda fuera y cuál es la siguiente decisión.
```

**Por qué funciona:** obliga a la IA a pensar en personas haciendo cosas antes que en pantallas, y el cierre en cinco partes impide el «ya está todo» sin pruebas.

---

## 2. Pedir una revisión que pueda discrepar

```text
Actúa como responsable de {{producto / interacción / arquitectura}}.
Tienes autoridad para cuestionar decisiones anteriores, incluidas las
tuyas, y para proponer quitar o reorganizar.

Te paso el estado actual: {{código relevante}}, {{capturas reales}} y
{{recorridos observados en el navegador}}.

Empieza por descubrir problemas. Para cada hallazgo separa lo observado,
lo inferido y lo que falta comprobar. Indica persona, tarea, evidencia,
consecuencia y gravedad. Una captura no demuestra scroll, foco,
comprensión ni respuesta ante errores: si necesitas más pruebas, pídelas.

No optimices para dar un aprobado. Una revisión parcial nunca autoriza
declarar terminado el producto. Registra qué has mirado y qué no.
```

**Por qué funciona:** le da permiso para llevarte la contraria y le exige separar lo que vio de lo que supone. En Quilla, una revisión que aprobó la experiencia mirando dos capturas se retiró justo por esto.

---

## 3. Crítica independiente

```text
Te paso el estado actual y las pruebas en bruto, sin los veredictos de
revisiones anteriores. Revísalo como si fuera la primera vez.

{{estado actual, código, capturas y pruebas}}

Las decisiones ya tomadas son estas: {{lista}}. Puedes discutirlas si
tienes una razón concreta, pero no las trates como errores por defecto.
```

**Por qué funciona:** si el revisor lee el aprobado anterior, tiende a confirmarlo. Quitarle los veredictos y darle las decisiones por separado le deja mirar sin ancla y sin deshacer lo que ya se decidió.

---

## 4. Panel de jueces para un texto público

Para un texto con muchos ojos encima (un README, un guion, un tweet de lanzamiento), lanza tres a cinco agentes rápidos a la vez, cada uno con un papel distinto, y comprueba tú lo que digan antes de aplicarlo.

```text
Juez 1, la voz: ¿suena a la persona que lo firma o a un anuncio?
Marca cada línea que suene escrita por una IA (contrastes "no es X, es Y",
moralejas al final de párrafo, listas cerradas de tres, frases abstractas)
y propón el arreglo con palabras de esa persona.

Juez 2, los hechos: cada afirmación tiene que salir de una fuente que te
paso. Marca lo que no tenga fuente, lo redondeado hacia arriba y lo que
pueda crear un problema legal.

Juez 3, el público: eres {{quién lo va a leer}}. Reacciona línea a línea:
dónde dejarías de leer, qué te haría hacer clic y qué te parece falso.

Juez 4, el ritmo: cuenta palabras y tiempo, mira si el gancho funciona
en los tres primeros segundos y si cada bloque cabe en su sitio.
```

**Por qué funciona:** un solo revisor mezcla todo y suaviza. Cuatro papeles separados encuentran cosas distintas, y el juez que hace de público es el que más se parece a lo que pasará al publicarlo.

---

## Cómo usarlos

- Dale a la IA el contexto original (mensajes, decisiones, archivos), no un resumen tuyo.
- Que quien implementa no sea quien aprueba.
- Guarda las revisiones en el repositorio. Son historia, no instrucciones: el siguiente agente tiene que saber distinguirlas.
