"""Mix: voice lines + score + foley (events.json) -> voice.wav, music.wav, mix.wav (48 kHz stereo float).
voice.wav and music.wav are the stems as they sit in the mix: the quality gate's balance and masking checks read them.
Edit freely: add your style's foley to FOLEY (STYLE.md section 7), change LEVELS, shape the ducking."""
import json, os, sys
import numpy as np, soundfile as sf
from math import gcd
from scipy.signal import resample_poly
from scipy.ndimage import maximum_filter1d, uniform_filter1d

P = os.path.dirname(os.path.abspath(__file__))
LIB = os.environ.get('LIB') or os.path.abspath(os.path.join(P, '..', '..', '..'))
sys.path.insert(0, os.path.join(LIB, 'core', 'audio'))
import sfx as S
from sfx import SR

LEVELS = {'voice': 0.95, 'music': 0.45, 'fx': 0.35}   # voice about 8–12 dB over the music (qa/AUDIO_RUBRIC.md 2.1)
DUCK_DB = -10          # music under speech
J = lambda *p: os.path.join(P, *p)

ev = json.load(open(J('events.json'), encoding='utf-8'))
N = int(round(ev['dur'] * SR))
vo, mus, fx = np.zeros((N, 2)), np.zeros((N, 2)), np.zeros((N, 2))


def load(path):
    y, sr = sf.read(path, always_2d=True); y = y.mean(1)
    if sr != SR: g = gcd(SR, sr); y = resample_poly(y, SR // g, sr // g)
    return y


# Foley by event type: e is the event dict from timeline.json "sfx" (t, type, v, pan, d, pitch...)
FOLEY = {
    'click': lambda e: S.click(e.get('pitch', 1.0)), 'clack': lambda e: S.clack(e.get('pitch', 1.0)),
    'whoosh': lambda e: S.whoosh(e.get('d', 0.35)), 'rumble': lambda e: S.rumble(e.get('d', 1.5)), 'roar': lambda e: S.roar(e.get('d', 1.0)),
    'crash': lambda e: S.crash(), 'creak': lambda e: S.creak(), 'thump': lambda e: S.thump(f=e.get('f', 70)), 'step': lambda e: S.step(),
    'ding': lambda e: S.ding(), 'pop': lambda e: S.pop(), 'ignite': lambda e: S.ignite(), 'heartbeat': lambda e: S.heartbeat(),
    'quindar': lambda e: S.quindar(),
}

missing = set()
for e in ev['ev']:
    ty = e['type']
    if ty == 'vo':
        p = J('voices', e['id'] + '.wav')
        if not os.path.exists(p): missing.add(e['id']); continue
        y = S.hp(load(p), 80); y = S.compress(y / (np.abs(y).max() + 1e-9) * 0.9, 0.3, 3.0)
        S.add(vo, y, e['t'], 1.0, e.get('pan', 0))
    elif ty in FOLEY:
        S.add(fx, S.norm(FOLEY[ty](e)) * e.get('v', 0.5), e['t'], 1.0, e.get('pan', 0))
    else:
        print(f"no foley for type '{ty}' at {e['t']} s: add it to FOLEY in mix.py")
if missing: print('voice files missing (run the voice step first):', ', '.join(sorted(missing)))

score = J('music', 'score.wav')
if os.path.exists(score):
    y, sr = sf.read(score, always_2d=True)
    if y.shape[1] == 1: y = np.repeat(y, 2, 1)
    if sr != SR: g = gcd(SR, sr); y = np.stack([resample_poly(y[:, c], SR // g, sr // g) for c in range(2)], 1)
    y = y[:N]; mus[:len(y)] = y
else:
    print('no music/score.wav: mixing without music')

# Duck the music (and a little of the foley) under the voice
env = uniform_filter1d(maximum_filter1d(np.abs(vo).max(1), int(0.25 * SR)), int(0.12 * SR))
k = np.clip(env / (env.max() * 0.25 + 1e-9), 0, 1) if env.max() > 0 else np.zeros(N)
duck = 1 - (1 - 10 ** (DUCK_DB / 20)) * k
v_st = vo * LEVELS['voice']
m_st = mus * LEVELS['music'] * duck[:, None]
f_st = fx * LEVELS['fx'] * (1 - 0.4 * k)[:, None]
mix = v_st + m_st + f_st
g = 0.89 / (np.abs(mix).max() + 1e-9)   # one gain for the mix and both stems, so the stems match what is heard

for name, x in [('voice.wav', v_st), ('music.wav', m_st), ('mix.wav', mix)]:
    sf.write(J(name), (x * g).astype(np.float32), SR, subtype='FLOAT')
rms = lambda x: 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-12)
print(f"mix.wav {ev['dur']} s  rms dB: voice {rms(v_st * g):.1f}  music {rms(m_st * g):.1f}  fx {rms(f_st * g):.1f}")
