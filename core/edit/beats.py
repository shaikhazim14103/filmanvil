"""The beat of a piece of music: python core/edit/beats.py music.wav out.json [start seconds]
Writes {"bpm", "steady", "beats": [seconds from start]}. Music with no clear beat gives steady=false and no beats, so nothing is cut to a guess.
Two checks decide that: how strongly the hits repeat at the beat's distance, and how much stronger the sound's onsets are on the beats than elsewhere."""
import json, sys
import numpy as np, librosa
from scipy.signal import butter, sosfilt
y, sr = librosa.load(sys.argv[1], sr=22050, mono=True, offset=float(sys.argv[3]) if len(sys.argv) > 3 else 0)
res = {'bpm': None, 'steady': False, 'beats': []}
if len(y) > 5 * sr and np.abs(y).max() > 1e-3:
    hop = 256; on = librosa.onset.onset_strength(y=y, sr=sr, hop_length=hop, aggregate=np.median)
    bpm, fr = librosa.beat.beat_track(onset_envelope=on, sr=sr, hop_length=hop, trim=False); bpm = float(np.atleast_1d(bpm)[0])
    if len(fr) > 5:
        lag = int(round(np.median(np.diff(fr)))); z = on - on.mean(); den = float((z * z).sum()) or 1
        rep = max(float((z[:-k] * z[k:]).sum()) / den for k in range(max(1, lag - 2), lag + 3))
        lift = float(np.mean([on[max(0, f - 2):f + 3].max() for f in fr]) / (np.mean([on[i:i + 5].max() for i in range(0, len(on) - 5, 5)]) or 1))
        res.update(bpm=round(60 * sr / hop / float(np.mean(np.diff(fr))), 1), repeat=round(rep, 3), lift=round(lift, 2), steady=bool(rep > .12 and lift > 1.15))
        if res['steady']:
            t = np.asarray(fr) * hop / sr; gap = float(np.median(np.diff(t))); half = gap / 2
            e = np.sqrt(np.convolve(sosfilt(butter(4, 160, 'low', fs=sr, output='sos'), y) ** 2, np.ones(220) / 220, 'same')); rise = np.maximum(0, np.diff(e, prepend=0)); near = lambda c, r: (max(0, int((c - r) * sr)), int((c + r) * sr))
            hit = lambda ts: float(np.mean([rise[a:b].max() if b > a and a < len(rise) else 0 for a, b in (near(x, .07) for x in ts)]))
            if hit(t + half) > 1.3 * hit(t): t = np.concatenate([[t[0] - half], t + half])   # it followed the hi-hat: the kick drum is halfway between
            if 60 / gap > 140:   # double time: when every other beat has no drum, keep the ones that do
                p, q = hit(t[::2]), hit(t[1::2])
                if max(p, q) > 2 * min(p, q): t = t[::2] if p > q else t[1::2]
            res['bpm'] = round(60 / float(np.median(np.diff(t))), 1)
            # lay each beat on its own hit: the steepest rise within 60 ms, when there is a clear one
            full = np.sqrt(np.convolve(y ** 2, np.ones(110) / 110, 'same')); up = np.maximum(0, full - np.roll(full, 110)); floor = np.percentile(up, 90); out = []
            for x in t:
                a, b = near(x, .06); k = up[a:b]; out.append((a + int(k.argmax()) - 55) / sr if len(k) and k.max() > 2 * floor else x)
            res['beats'] = [round(float(x), 3) for x in out if 0 <= x <= len(y) / sr]
json.dump(res, open(sys.argv[2], 'w')); print(json.dumps({k: v for k, v in res.items() if k != 'beats'}), len(res['beats']), 'beats')
