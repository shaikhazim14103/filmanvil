"""The sound of a shot whose speed changes: python core/edit/ramp.py <in.wav> <out.wav> <pieces.json>
pieces = [[start in the clip, length, speed], …]. The pitch follows the speed, like a tape slowing down and speeding up."""
import json, sys
import numpy as np, soundfile as sf
y, sr = sf.read(sys.argv[1], always_2d=True); src, out = [0.0], [0.0]
for a, d, v in json.load(open(sys.argv[3])): src.append(a + d); out.append(out[-1] + d / v)
at = np.interp(np.arange(int(out[-1] * sr)) / sr, out, src) * sr
sf.write(sys.argv[2], np.stack([np.interp(at, np.arange(len(y)), y[:, c], right=0) for c in range(y.shape[1])], 1), sr, subtype='FLOAT')
