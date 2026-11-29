# El tráiler de Quilla, por dentro

El [vídeo de lanzamiento](https://x.com/adrian_dev/status/2126994600220839968) de Quilla dura 53 segundos y está escrito en HTML: una sola página (`index.html`) animada con GSAP, que [HyperFrames](https://github.com/heygen-com/hyperframes) recorre fotograma a fotograma y convierte en un MP4. Aquí está esa página, el script que mezcla el sonido, el guion y la web con la que se grabó la voz. Cómo se llegó a esta versión está contado en [la presentación](https://adrianalonsodev.github.io/quilla/#trailer).

## Qué hay

| Archivo                                         | Qué es                                                                                       |
| ----------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `index.html`                                    | El vídeo entero: escenas, estilos y la línea de tiempo de GSAP. 1920 × 1080, 53,12 s         |
| `build_mix.py`                                  | Mezcla la música, los efectos y la voz en una sola pista, con la música bajando bajo la voz  |
| `guion.md`                                      | Las doce frases de la voz y el segundo en el que empieza cada una                            |
| `preparar.py`                                   | Copia las imágenes propias a su sitio y dice qué recursos faltan                             |
| `grabar-voz/`                                   | Una web local para grabar la voz frase a frase y el script que limpia y recorta las tomas    |
| `assets/fonts/`                                 | Geist y Geist Mono, con su licencia (SIL Open Font License 1.1), que permite redistribuirlas |
| `hyperframes.json`, `package.json`, `meta.json` | La configuración del proyecto de HyperFrames                                                 |

## Lo que no está en el repositorio

La música, los efectos y los clips de vídeo son de [Mixkit](https://mixkit.co), que tiene sus propias licencias, así que no se redistribuyen aquí. Tampoco está la voz. **Sin ellos el proyecto se abre y se renderiza, pero el vídeo sale sin sonido y con los huecos de los clips vacíos.** Lo demás (texto, tarjetas, animaciones, el cielo y la captura de la app) sale igual.

Para completarlo, baja cada recurso de Mixkit buscando su id y guárdalo con el nombre de la tabla. `python preparar.py` te dice en cada momento cuáles faltan.

### Música, en `assets/music/`

| Archivo                          | Mixkit                                                                      |
| -------------------------------- | --------------------------------------------------------------------------- |
| `minimal-emotion-mixkit-160.mp3` | «Minimal Emotion», id 160, en [música](https://mixkit.co/free-stock-music/) |

### Efectos, en `assets/sfx/`

Se bajan de los [efectos de sonido](https://mixkit.co/free-sound-effects/) de Mixkit, en MP3. `preparar.py` los convierte a WAV, que es lo que lee la mezcla.

| Archivo       | Id   | Archivo             | Id   |
| ------------- | ---- | ------------------- | ---- |
| `typing.mp3`  | 2531 | `popclick.mp3`      | 2364 |
| `stutter.mp3` | 787  | `select.mp3`        | 3124 |
| `sweep.mp3`   | 166  | `correct.mp3`       | 2870 |
| `whoosh.mp3`  | 1490 | `heartbeat.mp3`     | 498  |
| `air.mp3`     | 1489 | `glitch-break.mp3`  | 2951 |
| `impact.mp3`  | 1143 | `glitch-small.mp3`  | 2595 |
| `logo.mp3`    | 2900 | `glitch-static.mp3` | 1457 |
| `pop.mp3`     | 2356 |                     |      |

`crt-off.wav`, la tele que se apaga al final, no se descarga: se hizo con el efecto 2602 puesto al revés y más grave, y el arranque del 1456. Si falta, la mezcla se lo salta.

### Clips, en `assets/clips/`

De los [vídeos](https://mixkit.co/free-stock-video/) de Mixkit. El tráiler usa un recorte de cada uno, a 1920 × 1080; los `d-` llevan el tono oscuro de la primera parte. El repositorio no guarda esos recortes ni cómo se hicieron, así que con el clip original el plano se parece, pero no queda idéntico.

| Archivo              | Id         | Qué se ve                                           |
| -------------------- | ---------- | --------------------------------------------------- |
| `d-night-typing.mp4` | 17450      | Un portátil de noche, en oscuro                     |
| `d-code-glow.mp4`    | 46634      | Manos y código azul, en oscuro                      |
| `d-matrix.mp4`       | 50748      | Una terminal con texto, en oscuro y recortada abajo |
| `c-kids-grass.mp4`   | 48169      | Dos niños corriendo por la hierba                   |
| `c-cyclist.mp4`      | 2002       | Un ciclista en un parque                            |
| `c-ship-azul.mp4`    | 11938      | Un barco en el mar, con el tono más azul            |
| `w-boat-wheel.mp4`   | sin anotar | Una mano al timón                                   |
| `w-car-wheel.mp4`    | sin anotar | Una mano al volante                                 |
| `w-bike-pedal.mp4`   | sin anotar | Un pie en el pedal                                  |

### Voz, en `assets/vo/`

El vídeo publicado lleva la voz de Adrián, grabada con `grabar-voz/`. Las versiones anteriores usaban una voz sintética (`es-ES-AlvaroNeural`, con [edge-tts](https://github.com/rany2/edge-tts)). Ninguna de las dos está aquí. La mezcla espera un archivo por frase: `vo01.wav`, `vo01b.wav`, `vo02.wav`… con los nombres de `guion.md`. Puedes grabar las tuyas o generarlas, por ejemplo:

```sh
edge-tts --voice es-ES-AlvaroNeural --text "Me han robado un proyecto." --write-media assets/vo/vo01.mp3
ffmpeg -i assets/vo/vo01.mp3 assets/vo/vo01.wav
```

## Cómo renderizarlo

Necesitas Node 22, [ffmpeg](https://ffmpeg.org) y Python 3 con numpy. edge-tts es opcional. HyperFrames se descarga solo con `npx`, en la versión 0.9.72, que es con la que se hizo.

```sh
cd trailer
python preparar.py            # imágenes propias y lista de lo que falta
python build_mix.py           # escribe assets/mix-raw.wav
ffmpeg -i assets/mix-raw.wav -af loudnorm assets/mix.wav
npm run dev                   # vista previa en el navegador
npm run render                # MP4 en renders/
```

- Si grabas tu voz, la mezcla es `VO_DIR=grabar-voz/voz python build_mix.py`.
- El ajuste exacto de volumen del vídeo publicado no quedó anotado; `loudnorm` es el filtro de ffmpeg para dejarlo en un nivel normal.
- El final se renderizó a 3840 × 2160 y a X se subió una copia a 1080p. Con esta versión de HyperFrames el 4K se pide con `npm run render -- --resolution 4k`.
- `npm run check` pasa las comprobaciones de HyperFrames sobre la página.
- `preparar.py` saca el cielo y la captura de `apps/web/public/scenes/open-sky.png` y `docs/screenshots/maritime/customer-review.png`. El vídeo publicado usó el cielo a 4K y esa misma captura al doble de resolución.

## Grabar la voz

```sh
cd trailer/grabar-voz
python servidor.py            # abre http://localhost:8765
```

La web enseña una frase cada vez. Grabas con la barra espaciadora, te dice si la toma cabe en el tiempo de su escena y te quedas la buena con Enter. Las tomas se guardan en `tomas/`, que no se sube. Después:

```sh
python procesar_tomas.py      # escribe voz/vo<línea>.wav
```

Ese script recorta el silencio, limpia la toma, iguala el volumen de todas las frases y, si una se pasa de tiempo, la acelera como mucho un 8 %. Al terminar dice dónde cae cada frase, para cuadrar las animaciones con la voz. El botón «Oír ejemplo» busca la frase en `ejemplo/`, que tampoco va en el repositorio.

## Licencias

El código de esta carpeta tiene la misma licencia MIT que el resto de Quilla. Las fuentes Geist son de Vercel y van con su licencia en `assets/fonts/`. La música, los efectos y los clips son de Mixkit, bajo sus propias licencias: léelas antes de usarlos en un vídeo tuyo.
