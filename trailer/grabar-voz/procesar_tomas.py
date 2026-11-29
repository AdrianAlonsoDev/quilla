"""Turns Adrián's chosen takes into the voice lines of the trailer.

For each line marked with ✓ in the recorder (tomas/elegidas.json):
  1. decode the take, find where he speaks and cut off the silence around it;
  2. clean it: low cut, light noise reduction, a little presence, gentle compression,
     the same loudness for every line;
  3. if it runs past the time the scene allows, speed it up a little (at most 8 %);
  4. write voz/vo<id>.wav, which starts on his first word, so it lands on the line's start.
Lines without a chosen take keep the synthetic voice (copied from the trailer).
Then prints where each phrase falls, to re-sync the animations to his voice.

Usage: python procesar_tomas.py   (then, from the trailer folder: VO_DIR=grabar-voz/voz python build_mix.py)
"""
import json
import shutil
import subprocess
from pathlib import Path
import numpy as np

HERE = Path(__file__).resolve().parent
TOMAS = HERE / "tomas"
OUT = HERE / "voz"
TTS = HERE.parent / "assets" / "vo"
SR = 48000
OUT.mkdir(exist_ok=True)
lines = {l["id"]: l for l in json.loads((HERE / "lineas.json").read_text())}
chosen = json.loads((TOMAS / "elegidas.json").read_text()) if (TOMAS / "elegidas.json").exists() else {}


def decode(path, af=None):
    cmd = ["ffmpeg", "-v", "error", "-i", str(path)]
    if af:
        cmd += ["-af", af]
    cmd += ["-f", "s16le", "-ac", "1", "-ar", str(SR), "-"]
    raw = subprocess.run(cmd, capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.int16).astype(np.float64) / 32768.0


def segments(x, thr_db=-38.0, gap=0.12):
    w = int(0.02 * SR)
    e = np.array([np.sqrt(np.mean(x[i : i + w] ** 2)) + 1e-9 for i in range(0, len(x) - w, w)])
    db = 20 * np.log10(e)
    thr = max(thr_db, np.percentile(db, 20) + 12)  # above the room noise
    on = db > thr
    out, s = [], None
    for i, v in enumerate(on):
        if v and s is None:
            s = i
        if not v and s is not None:
            if i - s > 3:
                out.append([s * 0.02, i * 0.02])
            s = None
    if s is not None:
        out.append([s * 0.02, len(on) * 0.02])
    merged = []
    for a, b in out:
        if merged and a - merged[-1][1] < gap:
            merged[-1][1] = b
        else:
            merged.append([a, b])
    return merged


def write(path, x):
    pcm = (np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes()
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "s16le", "-ar", str(SR), "-ac", "1", "-i", "-", str(path)], input=pcm, check=True)


CHAIN = ",".join([
    "highpass=f=80",
    "afftdn=nr=10:nf=-45",
    "equalizer=f=250:t=q:w=1.2:g=-2",
    "equalizer=f=3500:t=q:w=1.0:g=2.5",
    "acompressor=threshold=-20dB:ratio=3:attack=8:release=120:makeup=2",
    "loudnorm=I=-18:TP=-2:LRA=7",
])

report = []
for lid, l in lines.items():
    n = chosen.get(lid)
    if not n:
        if (TTS / f"vo{lid}.wav").exists():
            shutil.copy(TTS / f"vo{lid}.wav", OUT / f"vo{lid}.wav")
            report.append((lid, "voz sintética", None, None))
        else:
            report.append((lid, "sin grabar", None, None))
        continue
    src = TOMAS / f"{lid}-{n}.webm"
    x = decode(src, CHAIN)
    segs = segments(x)
    if not segs:
        raise SystemExit(f"{lid}: no se oye voz en la toma {n}")
    a = max(0.0, segs[0][0] - 0.04)
    b = min(len(x) / SR, segs[-1][1] + 0.15)
    y = x[int(a * SR) : int(b * SR)]
    dur = len(y) / SR
    tempo = 1.0
    if dur > l["max"]:
        tempo = min(1.08, dur / l["max"])
        tmp = OUT / f"_tmp{lid}.wav"
        write(tmp, y)
        y = decode(tmp, f"atempo={tempo:.3f}")
        tmp.unlink()
    fade = int(0.01 * SR)
    y[:fade] *= np.linspace(0, 1, fade)
    y[-fade:] *= np.linspace(1, 0, fade)
    write(OUT / f"vo{lid}.wav", y)
    rel = [[round((s0 - a) / tempo, 2), round((s1 - a) / tempo, 2)] for s0, s1 in segs]
    report.append((lid, f"toma {n}", round(len(y) / SR, 2), rel))

for lid, what, dur, rel in report:
    l = lines[lid]
    target = [f[1] for f in l["frases"]]
    warn = "  ⚠ larga" if dur and dur > l["max"] else ""
    print(f"{lid:4s} {what:14s} dura {dur if dur else '-':>5}  (antes {l['dur']}, máx {l['max']})  frases suyas {rel}  objetivo {target}{warn}")
