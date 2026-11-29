# Cómo se construyó Quilla

Un método de trabajo que puedes inspeccionar y repetir: definir el producto, construir por tareas, pedir revisiones concretas y comprobar las respuestas en el código y el navegador.

- **Leer:** [guía del proceso y prompts](guia.md). La edición 02 recoge el cambio de la fase 12: Quilla se presenta como un sistema de gestión de seguros marítimos que se puede adaptar.
- **Descargar:** [PDF del mismo contenido](quilla-metodo.pdf). Su huella indica de qué edición de la guía procede; si no coincide con la guía actual, regenéralo.
- **Dar a otro agente:** [punto de partida](para-otro-agente.md).
- **Ver la aplicación:** [las tres capturas actuales](../screenshots/maritime/README.md) y la [galería anterior de estados](../guia-visual.md), tomada cuando el primer ejemplo era un taller de bicicletas.
- **Consultar la evidencia:** [validación](../validation.md) y [primera instalación](../first-use.md).

Las plantillas de prompts son nuevas y reutilizables; se distinguen de los extractos literales conservados. No publicamos una transcripción completa de conversaciones. Repetir el método no garantiza el mismo código, las mismas imágenes ni los mismos resultados con otro modelo.

## Regenerar el PDF

Después de instalar las dependencias del proyecto, crea un entorno Python separado:

```sh
python3 -m venv output/docs-venv
source output/docs-venv/bin/activate
python -m pip install -r docs/metodo/requirements.txt
python scripts/build-method.py
```

El comando lee `guia.md`, usa la tipografía DM Sans instalada con el proyecto y genera `output/pdf/quilla-metodo.pdf`. También actualiza la copia versionada `docs/metodo/quilla-metodo.pdf`. No necesita IA, credenciales ni acceso a una base de datos. La huella SHA-256 del contenido fuente aparece en el PDF.

La guía Markdown es la fuente de verdad. Si se corrige un prompt o una explicación, regenera el PDF y revisa sus páginas antes de incluirlo en un cambio.
