"""Mixes the trailer soundtrack from licensed Mixkit audio and the voiceover.

One track carries the whole film, so the beat never stops: "Minimal Emotion"
(129 bpm), the music of the first version, which Adrián liked for its constant beat.

0 – 14.75 s   the dark part: the same track behind a low-pass filter that opens
              slowly (1.6 kHz to 4.2 kHz). Dark and muffled, but the beat is there
              from the first frame. The red icon pulses on it (KICKS in index.html).
14.75 s       a hand covers the camera: the filter closes and the track dies out.
16.4 s        the reveal: the filter is gone, right on the track's drop (30.0 s).
28.8 – 32.1   the real customer page, in a glass Safari on the sky.
42.4 – 44.8   open source: the four commands, a glass terminal on the sky.
46.8 – 51.7   the close: each red flip muffles the track again, with a glitch.
52.07 s       an old TV switches off: everything stops.
Music is ducked under the voice. Where each file comes from is in README.md.

Usage: python build_mix.py   (writes assets/mix-raw.wav; normalise with ffmpeg
into assets/mix.wav, which is the file index.html plays)

The music, the effects and the voice are not in the repository. Missing effects
and voice lines are skipped with a warning; without the music there is no mix.

Environment (for the voice recorder in grabar-voz/):
  MIX_MODE=full   music, effects and voice (default)
  MIX_MODE=guide  music and effects only, still ducked where the voice goes
  MIX_MODE=vo     the voice only
  VO_DIR=path     where the voice lines are (default assets/vo)
  OUT=path        output file (default assets/mix-raw.wav)
"""
import os
import subprocess
import tempfile
import wave
import numpy as np
from pathlib import Path

HERE = Path(__file__).parent
A = HERE / "assets"
SR = 48000
LENGTH = 53.12
N = int(SR * LENGTH)

MUSIC = A / "music" / "minimal-emotion-mixkit-160.mp3"
REVEAL = 16.4           # film time of the drop (the hand pulls away)
DROP_IN_TRACK = 30.0   # the drop inside "Minimal Emotion"
OFFSET = DROP_IN_TRACK - REVEAL  # film t plays track t + 9.4
GAIN = 0.36            # the level Adrián approved in version 2
DUCK = 0.64
HAND = 14.75           # the hand starts covering the lens
TV_OFF = 52.07
# the red flips of the close (start, end), shared with index.html
RED = [(46.8, 47.67), (48.97, 49.22), (50.62, 50.69), (51.57, 51.74)]

# Voiceover start times, shared with index.html.
VO = {
    "01": 0.25, "01b": 1.95, "02": 3.75, "04": 8.65, "05": 11.20,
    "06": 17.55, "07": 23.17, "07b": 29.05, "08": 32.37, "09": 39.77, "10a": 42.97, "10b": 46.10,
}

# (file, time of its peak in the film, peak offset inside the file, gain[, cut at])
SFX = [
    # the hook
    ("glitch-break", 1.47, 0.03, 0.55),  # the copy tears out of the title
    ("stutter", 1.57, 2.04, 0.35),
    ("glitch-small", 2.28, 0.235, 0.35),
    ("glitch-break", 1.80, 0.03, 0.5), ("sweep", 1.95, 0.32, 0.5), ("glitch-small", 3.54, 0.235, 0.4),  # the promise in blue
    ("glitch-small", 2.14, 0.235, 0.35), ("glitch-break", 2.93, 0.03, 0.4), ("glitch-small", 3.30, 0.235, 0.35),
    # the story and the vote
    ("pop", 3.90, 0.04, 0.7),
    ("glitch-small", 5.42, 0.235, 0.3),
    ("pop", 5.50, 0.04, 0.7),
    ("glitch-small", 7.07, 0.235, 0.3),
    ("pop", 7.15, 0.04, 0.7),
    ("stutter", 7.75, 2.04, 0.45),      # the window is copied, on "lo rehicieron"
    ("whoosh", 8.53, 0.72, 0.8),
    ("popclick", 10.85, 0.04, 0.45),
    ("correct", 13.45, 0.02, 0.5),       # the vote wins
    # the red icon comes forward, then the hand
    ("heartbeat", 13.95, 0.08, 0.7),
    ("heartbeat", 14.50, 0.08, 0.85),
    ("glitch-static", 14.58, 0.17, 0.5),
    ("glitch-break", 14.70, 0.03, 0.6),
    ("heartbeat", 14.95, 0.08, 1.0),
    ("air", 15.26, 0.722, 0.6, 15.35),   # the hand rushes to the lens; cut on contact
    ("heartbeat", 15.65, 0.08, 0.55),    # one beat in the dark, under "las apariencias engañan"
    ("heartbeat", 16.05, 0.08, 0.45),    # a second beat in the longer dark
    # the reveal and the light part
    ("impact", 16.40, 0.62, 0.95),
    ("sweep", 20.07, 0.32, 0.45),        # the red icon turns into the Quilla mark
    ("whoosh", 22.82, 0.72, 0.8),
    ("select", 24.57, 0.0, 0.8),         # destination changes
    ("select", 26.54, 0.0, 1.0),         # contratar, on "contrata"
    ("pop", 26.82, 0.04, 0.6), ("pop", 27.02, 0.04, 0.6), ("pop", 27.22, 0.04, 0.6),
    ("pop", 27.42, 0.04, 0.6), ("pop", 27.62, 0.04, 0.6),
    # the real page, in a glass Safari
    ("whoosh", 28.97, 0.72, 0.55),
    ("sweep", 29.82, 0.32, 0.4),         # the steps are drawn round
    ("popclick", 30.34, 0.04, 0.45),     # step 3 lights up
    # the panel
    ("whoosh", 32.02, 0.72, 0.8),
    ("popclick", 34.01, 0.04, 0.4),      # "lo cobrado"
    ("pop", 34.82, 0.04, 0.7), ("pop", 35.02, 0.04, 0.7), ("pop", 35.22, 0.04, 0.7),
    ("sweep", 35.62, 0.32, 0.5),         # "el chat"
    ("popclick", 35.87, 0.04, 0.45), ("popclick", 36.32, 0.04, 0.45), ("popclick", 36.77, 0.04, 0.45),
    # the editor
    ("whoosh", 39.44, 0.72, 0.8),        # the panel scrolls away, footage comes up
    ("sweep", 40.42, 0.32, 0.55),
    ("sweep", 41.42, 0.32, 0.55),
    # the four commands, under "Es código abierto."
    ("whoosh", 42.62, 0.72, 0.75),       # the terminal rides in
    ("typing", 42.72, 0.0, 0.5, 43.97),  # git clone, pnpm install, db:setup, dev
    ("popclick", 43.69, 0.04, 0.4),      # negocio de ejemplo creado
    ("popclick", 44.04, 0.04, 0.5),      # listo en localhost:3210
    # the close
    ("whoosh", 45.02, 0.72, 0.75),       # the close rides in
    ("logo", 45.12, 4.32, 0.55, TV_OFF), # the closing lockup
    ("glitch-break", 46.72, 0.03, 0.6), ("glitch-small", 47.59, 0.235, 0.45),
    ("glitch-break", 48.89, 0.03, 0.55), ("glitch-small", 49.14, 0.235, 0.4),
    ("glitch-small", 50.57, 0.235, 0.4),
    ("glitch-break", 51.49, 0.03, 0.55), ("glitch-small", 51.67, 0.235, 0.4),
    ("crt-off", TV_OFF, 0.0, 0.9),       # the old TV
]


def load(path, mono=False, af=None, ss=None, t=None):
    cmd = ["ffmpeg", "-v", "error"]
    if ss is not None:
        cmd += ["-ss", str(ss)]
    if t is not None:
        cmd += ["-t", str(t)]
    cmd += ["-i", str(path)]
    if af:
        cmd += ["-af", af]
    cmd += ["-f", "s16le", "-ac", "1" if mono else "2", "-ar", str(SR), "-"]
    raw = subprocess.run(cmd, capture_output=True, check=True).stdout
    x = np.frombuffer(raw, dtype=np.int16).astype(np.float64) / 32768.0
    return x if mono else x.reshape(-1, 2)


def fit(x, n):
    x = x[:n]
    return np.vstack([x, np.zeros((n - len(x), 2))]) if len(x) < n else x


def ramp(env, a, b, v0, v1, power=1.0):
    i, j = int(a * SR), int(b * SR)
    env[i:j] = v0 + (v1 - v0) * np.linspace(0, 1, j - i) ** power


def smooth(x, k):
    c = np.cumsum(np.insert(x, 0, 0.0))
    y = (c[k:] - c[:-k]) / k
    return np.concatenate([np.full(k // 2, y[0]), y, np.full(k - 1 - k // 2, y[-1])])


def cutoff(t):
    """Low-pass frequency of the dark part at film time t."""
    if t < 3.6:
        return 1600.0
    if t < 8.6:
        return 1600.0 + (t - 3.6) / 5.0 * 1000.0
    if t < 14.1:
        return 2600.0 + (t - 8.6) / 5.5 * 1600.0
    if t < HAND:
        return 4200.0
    k = min(1.0, (t - HAND) / 0.45)
    return 4200.0 * (250.0 / 4200.0) ** k  # the hand closes it


MODE = os.environ.get("MIX_MODE", "full")
VO_DIR = Path(os.environ.get("VO_DIR", str(A / "vo")))
OUT = Path(os.environ.get("OUT", str(A / "mix-raw.wav")))

if not MUSIC.exists():
    raise SystemExit(f"Missing {MUSIC.relative_to(HERE)}: see the table of third-party files in README.md")

mix = np.zeros((N, 2))

# voiceover and the ducking it causes
vo = np.zeros(N)
duck = np.zeros(N)
for k, start in VO.items():
    if not (VO_DIR / f"vo{k}.wav").exists():
        print("skipped, missing voice line:", VO_DIR / f"vo{k}.wav")
        continue
    s = load(VO_DIR / f"vo{k}.wav", mono=True)
    i = int(start * SR)
    s = s[: N - i]
    vo[i : i + len(s)] += s
    duck[max(0, i - int(0.08 * SR)) : i + len(s) + int(0.15 * SR)] = 1.0
duck = smooth(duck, int(0.25 * SR))
ducked = 1.0 - DUCK * duck

# dark part: the track behind a filter that opens slowly, then closes under the hand
with tempfile.NamedTemporaryFile("w", suffix=".cmd", delete=False) as f:
    for i in range(int(REVEAL / 0.05) + 1):
        t = i * 0.05
        c = cutoff(t)
        f.write(f"{t:.2f} lowpass@a f {c:.0f}, lowpass@b f {c:.0f};\n")
    cmds = f.name
dark = fit(load(MUSIC, ss=OFFSET, t=REVEAL, af=f"asendcmd=f={cmds},lowpass@a=f=1600,lowpass@b=f=1600"), N)
e_dark = np.zeros(N)
ramp(e_dark, 0.0, 0.03, 0.0, 1.0)
e_dark[int(0.03 * SR) : int(15.2 * SR)] = 1.0
ramp(e_dark, 15.2, 15.7, 1.0, 0.0, 1.6)
mix += dark * (e_dark * ducked * GAIN * 1.1)[:, None]

# from the drop: the full track; each red flip of the close muffles it again
full = np.zeros((N, 2))
muff = np.zeros((N, 2))
i0 = int(REVEAL * SR)
seg = load(MUSIC, ss=DROP_IN_TRACK, t=LENGTH - REVEAL)
segm = load(MUSIC, ss=DROP_IN_TRACK, t=LENGTH - REVEAL, af="lowpass=f=500,lowpass=f=500")
full[i0 : i0 + len(seg)] = seg[: N - i0]
muff[i0 : i0 + len(segm)] = segm[: N - i0]
e_main = np.zeros(N)
ramp(e_main, REVEAL, REVEAL + 0.02, 0.0, 1.0)
e_main[int((REVEAL + 0.02) * SR) : int(TV_OFF * SR)] = 1.0
ramp(e_main, TV_OFF, TV_OFF + 0.12, 1.0, 0.0)
red = np.zeros(N)
for a, b in RED:
    red[int(a * SR) : int(b * SR)] = 1.0
red = smooth(red, int(0.03 * SR))
mix += full * (e_main * (1.0 - red) * ducked * GAIN)[:, None]
mix += muff * (e_main * red * ducked * GAIN * 1.6)[:, None]

# effects
skipped = set()
for name, at, peak, gain, *cut in SFX:
    if not (A / "sfx" / f"{name}.wav").exists():
        if name not in skipped:
            print("skipped, missing effect:", f"assets/sfx/{name}.wav")
        skipped.add(name)
        continue
    s = load(A / "sfx" / f"{name}.wav")
    i = int((at - peak) * SR)
    if i < 0:
        s = s[-i:]
        i = 0
    if cut:  # stop the effect at a film time, with a 40 ms fade
        keep = max(0, int(cut[0] * SR) - i)
        s = s[:keep].copy()
        fl = min(len(s), int(0.04 * SR))
        s[len(s) - fl :] *= np.linspace(1, 0, fl)[:, None]
    s = s[: N - i]
    mix[i : i + len(s)] += s * gain * 0.55

if MODE == "vo":
    mix = np.zeros((N, 2))
if MODE != "guide":
    mix[:, 0] += vo * 1.3
    mix[:, 1] += vo * 1.3

mix /= max(1e-9, np.max(np.abs(mix))) / 0.9
with wave.open(str(OUT), "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((mix * 32767).astype(np.int16).tobytes())
print("wrote", OUT, "mode", MODE)
