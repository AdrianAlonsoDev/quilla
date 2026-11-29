"""Deja la carpeta lista para previsualizar o renderizar el tráiler.

1. Copia las imágenes propias desde el resto del repositorio a assets/img/
   (el cielo y la captura del área de cliente). Con ffmpeg, el cielo se
   escala a 3840 x 2160, que es el tamaño que pide el render en 4K.
2. Convierte a WAV los efectos que estén en MP3 en assets/sfx/.
3. Dice qué recursos de terceros faltan y dónde va cada uno. No descarga
   nada: la música, los efectos y los clips son de Mixkit y se bajan a
   mano con su id (la tabla está en README.md).

Uso: python preparar.py
"""
import shutil
import subprocess
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO = HERE.parent
A = HERE / "assets"
FFMPEG = shutil.which("ffmpeg")

IMAGES = {
    "open-sky-4k.png": REPO / "apps/web/public/scenes/open-sky.png",
    "app-cliente-resumen-2x.png": REPO / "docs/screenshots/maritime/customer-review.png",
}
MUSIC = ["minimal-emotion-mixkit-160.mp3"]
SFX = [
    "air", "correct", "crt-off", "glitch-break", "glitch-small", "glitch-static",
    "heartbeat", "impact", "logo", "pop", "popclick", "select", "stutter",
    "sweep", "typing", "whoosh",
]
CLIPS = [
    "d-night-typing", "d-code-glow", "d-matrix", "c-kids-grass", "c-cyclist",
    "c-ship-azul", "w-boat-wheel", "w-car-wheel", "w-bike-pedal",
]
VOICE = ["01", "01b", "02", "04", "05", "06", "07", "07b", "08", "09", "10a", "10b"]

(A / "img").mkdir(parents=True, exist_ok=True)
for name, source in IMAGES.items():
    target = A / "img" / name
    if target.exists():
        continue
    if name == "open-sky-4k.png" and FFMPEG:
        subprocess.run(
            [FFMPEG, "-y", "-v", "error", "-i", str(source), "-vf",
             "scale=3840:2160:force_original_aspect_ratio=increase:flags=lanczos,crop=3840:2160",
             str(target)],
            check=True,
        )
    else:
        shutil.copy(source, target)
    print("imagen lista:", target.relative_to(HERE))

if FFMPEG and (A / "sfx").is_dir():
    for mp3 in sorted((A / "sfx").glob("*.mp3")):
        wav = mp3.with_suffix(".wav")
        if not wav.exists():
            subprocess.run([FFMPEG, "-y", "-v", "error", "-i", str(mp3), "-ar", "48000", "-ac", "2", str(wav)], check=True)
            print("efecto convertido:", wav.relative_to(HERE))

missing = (
    [f"assets/music/{n}" for n in MUSIC if not (A / "music" / n).exists()]
    + [f"assets/sfx/{n}.wav" for n in SFX if not (A / "sfx" / f"{n}.wav").exists()]
    + [f"assets/clips/{n}.mp4" for n in CLIPS if not (A / "clips" / f"{n}.mp4").exists()]
)
voice = [f"vo{n}.wav" for n in VOICE if not (A / "vo" / f"vo{n}.wav").exists()]

if not FFMPEG:
    print("\nNo encuentro ffmpeg: hace falta para la mezcla y para el render.")
if missing:
    print(f"\nFaltan {len(missing)} recursos de terceros (tabla en README.md):")
    for path in missing:
        print("  ", path)
if voice:
    print(f"\nFaltan {len(voice)} frases de voz en assets/vo/ (o graba las tuyas con grabar-voz/):")
    print("  ", ", ".join(voice))
if not (A / "mix.wav").exists():
    print("\nFalta assets/mix.wav: sin él, el vídeo sale sin sonido. Se crea con build_mix.py.")
if not missing and not voice:
    print("\nEstá todo. Siguiente paso: python build_mix.py")
