"""Placeholder score: a soft synth pad over a four-chord loop, so the film builds end to end from day one.
Replace it with a score that follows STYLE.md section 7 (instruments, tuning, articulations) and your timeline
(core/audio/sampler.py for sampled instruments, core/audio/pluck.py for plucked strings).
Writes music/score.wav (48 kHz stereo). Settings: timeline.json "music": {"bpm": 90, "root": 57} (MIDI note)."""
import json, os
import numpy as np, soundfile as sf
P = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
tl = json.load(open(os.path.join(P, 'timeline.json'), encoding='utf-8'))
M = tl.get('music', {}); SR = 48000
D, bpm, root = tl['dur'], M.get('bpm', 90), M.get('root', 57)
bar = 4 * 60 / bpm
prog = [[0, 3, 7], [-4, 0, 3], [3, 7, 10], [-2, 2, 5]]   # i - VI - III - VII
hz = lambda n: 440 * 2 ** ((n - 69) / 12)
n = int(D * SR); t = np.arange(n) / SR; out = np.zeros((n, 2))
rng = np.random.default_rng(3)
for b in range(int(np.ceil(D / bar))):
    s0, s1 = int(b * bar * SR), min(n, int((b + 1) * bar * SR + 0.6 * SR))
    if s0 >= n: break
    tt = t[s0:s1] - t[s0]; L = s1 - s0
    env = np.minimum(1, tt / 0.8) * np.minimum(1, np.maximum(0, (L / SR - tt) / 0.6))
    for i, iv in enumerate(prog[b % 4]):
        f = hz(root + iv); ph = rng.random(2) * 6
        for c in range(2):
            det = 1 + (0.0025 if c else -0.0025)
            x = np.sin(2 * np.pi * f * det * tt + ph[c]) + 0.3 * np.sin(2 * np.pi * 2 * f * det * tt) + 0.12 * np.sin(2 * np.pi * 3 * f * tt)
            out[s0:s1, c] += x * env * (0.2 if i else 0.26)
    fb = hz(root - 12 + prog[b % 4][0])   # bass an octave down, with a sub an octave below that (the gate checks 20–120 Hz weight)
    bass = (np.sin(2 * np.pi * fb * tt) * 0.22 + np.sin(np.pi * fb * tt) * 0.07) * env
    out[s0:s1] += bass[:, None]
fade = np.minimum(1, np.minimum(t / 1.0, (D - t) / 1.5))
out *= fade[:, None]; out *= 0.7 / (np.abs(out).max() + 1e-9)
os.makedirs(os.path.join(P, 'music'), exist_ok=True)
sf.write(os.path.join(P, 'music', 'score.wav'), out.astype(np.float32), SR, subtype='FLOAT')
print(f'music/score.wav  {D} s  placeholder pad, {bpm} bpm')
