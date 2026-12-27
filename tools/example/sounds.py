"""
What there is to hear in the example. Everyone in it is invented, and so are
their voices: Kokoro (Apache 2.0), run on this machine. The tune is new too.

  pip install kokoro-onnx soundfile numpy
  python tools/example/sounds.py <folder with model.onnx and voices.bin>
"""
import subprocess, sys
from pathlib import Path
import numpy as np, soundfile as sf
OUT = Path(__file__).parents[2] / 'public/example/media'
R = 44100
rng = np.random.default_rng(3)

def save(name, x, rate, extra=None):
    x = x / max(1e-6, np.abs(x).max()) * .82
    sf.write('/tmp/yore.wav', x, rate)
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', '/tmp/yore.wav', *(['-af', extra] if extra else []), '-ac', '1' if x.ndim == 1 else '2', '-b:a', '96k', '-map_metadata', '-1', str(OUT / f'{name}.mp3')], check=True)

# ——— The tune, on her own piano: a little drifted
def note(midi, vel, secs):
    f = 440 * 2 ** ((midi - 69) / 12 + rng.normal(0, 2.2) / 1200); n = int(R * min(7, secs + 3)); t = np.arange(n) / R
    B = 2.2e-4 * 2 ** ((midi - 60) / 14); out = np.zeros(n)
    for cents in (-1.1, .3, 1.4):
        g = f * 2 ** (cents / 1200)
        for k in range(1, 26):
            fk = g * k * np.sqrt(1 + B * k * k)
            if fk > 9000: break
            # (where the hammer hits it, how hard, and how quickly each part of it goes)
            a = abs(np.sin(np.pi * k / 8.3)) / k ** (1.05 + .9 * (1 - vel)) * np.exp(-fk / (2200 + 3800 * vel)); d = (.35 + .22 * k ** .9) * 2 ** ((midi - 60) / 22)
            out += a * np.sin(2 * np.pi * fk * t + rng.uniform(0, 6.3)) * (.72 * np.exp(-t * d * 1.7) + .28 * np.exp(-t * d * .42))
    knock = rng.normal(0, 1, n) * np.exp(-t * 95); knock = np.convolve(knock, np.ones(30) / 30, 'same')
    out = out + knock * .5 * vel; out *= np.minimum(1, t * 420)
    off = int(R * secs); fade = np.ones(n); fade[off:] = np.exp(-(t[off:] - secs) * 7); return out * fade * vel
def tune():
    beat = .62; ev = []; at = 0
    # (three-four, in F: a question, the same question, and most of an answer)
    left = [(41, 57, 60), (46, 58, 62), (41, 57, 60), (48, 58, 64), (38, 57, 62), (43, 58, 62), (48, 58, 64), (41, 57, 60),
            (41, 57, 60), (46, 58, 62), (45, 60, 65), (38, 57, 65), (43, 58, 62), (48, 58, 64), (41, 57, 60), (41, 57, 60)]
    right = [[(72, 2), (69, 1)], [(70, 1), (74, 1), (72, 1)], [(69, 2), (65, 1)], [(67, 3)], [(69, 2), (74, 1)], [(72, 1), (70, 1), (67, 1)], [(64, 1), (67, 1), (70, 1)], [(69, 3)],
             [(72, 2), (69, 1)], [(70, 1), (74, 1), (77, 1)], [(76, 1), (72, 1), (69, 1)], [(74, 3)], [(74, 1), (70, 1), (67, 1)], [(72, 2), (64, 1)], [(65, 3)], [(77, 3)]]
    for bar, (l, r) in enumerate(zip(left, right)):
        slow = 1 + (.05 if bar in (3, 7, 11) else 0) + (.16 * max(0, bar - 12)); b = beat * slow; v = .55 + .16 * np.sin(bar / 15 * np.pi)
        for i, m in enumerate(l): ev.append((at + b * i + rng.normal(0, .008) + .012, m, (.44 if i == 0 else .27) * v / .6, b * (3 - i) * .98))
        k = 0
        for m, d in r: ev.append((at + b * k + rng.normal(0, .009), m, v * rng.uniform(.92, 1.06), b * d * 1.02)); k += d
        at += b * 3
    x = np.zeros((int(R * (at + 4)), 2))
    for s, m, v, d in ev:
        y = note(m, min(1, v), d); i = max(0, int(s * R)); y = y[: len(x) - i]; p = np.clip((m - 40) / 45, 0, 1); x[i:i + len(y), 0] += y * (1.1 - .45 * p); x[i:i + len(y), 1] += y * (.65 + .45 * p)
    # A room: not a big one
    n = int(R * 1.3); wet = np.stack([np.convolve(x[:, c], rng.normal(0, 1, n) * np.exp(-np.arange(n) / R * 5.2) * (np.arange(n) > 500), 'full')[: len(x)] if False else fft(x[:, c], rng.normal(0, 1, n) * np.exp(-np.arange(n) / R * 5.2)) for c in (0, 1)], 1)
    return x / np.abs(x).max() + .16 * wet / np.abs(wet).max()
def fft(a, b):
    n = len(a) + len(b); return np.fft.irfft(np.fft.rfft(a, n) * np.fft.rfft(b, n), n)[: len(a)]
save('tune', tune(), R, 'lowpass=f=9500')

# ——— The voices
if len(sys.argv) > 1:
    from kokoro_onnx import Kokoro
    k = Kokoro(f'{sys.argv[1]}/model.onnx', f'{sys.argv[1]}/voices.bin')
    PHONE = 'highpass=f=240,lowpass=f=4300,acompressor=threshold=-20dB:ratio=3'
    TAPE = 'highpass=f=130,lowpass=f=5200,vibrato=f=1.1:d=0.03,acompressor=threshold=-22dB:ratio=3'
    SAID = {
        'maureen': ('bf_isabella', .92, "Well, I'll tell you what she was like. We'd be halfway down the front, in the pouring rain, and she'd stop. And she'd say, listen. And it'd be a drainpipe. B flat, she'd say. That's a lovely B flat.", PHONE),
        'tom': ('bm_george', .97, "She used to ring me on a Sunday, about six. And she never said hello. She'd just play one note down the phone, over and over. And then she'd go: is that flat, or is it me?", PHONE),
        'edie': ('bf_emma', .82, "Mister Pell. He was blind in one eye, and he only had the one coat. He'd hit a note, and he'd never say, what's wrong with it. He'd say, what does it want? And you had to stand there until you knew.", TAPE),
    }
    for name, (voice, speed, text, how) in SAID.items():
        x, rate = k.create(text, voice=voice, speed=speed, lang='en-gb')
        x = np.concatenate([np.zeros(int(rate * .35)), x, np.zeros(int(rate * .5))]); hiss = rng.normal(0, 1, len(x)) * (.0045 if how is TAPE else .002)
        save(name, x + hiss, rate, how)
