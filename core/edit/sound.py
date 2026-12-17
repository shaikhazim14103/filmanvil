"""Sound for the clip editor: python core/edit/sound.py <project> -> mix.wav (from plan.json)
The shots' own sound, joined with equal-power crossfades; a synthesized sound under each join; music that makes room for speech.
Room is made mostly where a voice lives (250-4000 Hz dips 11 dB, the rest 4 dB), so the music keeps its bass and air instead of vanishing."""
import json, os, sys
import numpy as np, soundfile as sf
from scipy.ndimage import maximum_filter1d, uniform_filter1d
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', 'audio'))
import sfx as S
from sfx import SR, t_, env_exp, noise, norm, lp, hp, bp
P = sys.argv[1]; plan = json.load(open(os.path.join(P, 'plan.json'), encoding='utf-8')); N = int(round(plan['dur'] * SR)); voice, fx = np.zeros((N, 2)), np.zeros((N, 2))


def stereo(f):
    y, sr = sf.read(f, always_2d=True); assert sr == SR, f'{f}: {sr} Hz'; return np.repeat(y, 2, 1) if y.shape[1] == 1 else y[:, :2]


def whoosh(d, up=True):
    tt = np.linspace(0, 1, len(t_(d))); n = noise(d); x = lp(n, 900) * (1 - tt) + bp(n, 900, 5500) * tt if up else lp(n, 1200); return norm(x * np.sin(np.pi * tt ** 1.3) ** 2)


def boom(d=1.1): tt = t_(d); return norm(np.sin(2 * np.pi * np.cumsum(46 * (1 + 1.4 * np.exp(-tt * 20))) / SR) * env_exp(d, .26) + .5 * lp(noise(d), 420) * env_exp(d, .1))
def click(): d = .16; tt = t_(d); return norm(hp(noise(d), 1800) * (env_exp(d, .006) + .8 * np.where(tt > .07, np.exp(-(tt - .07) / .008), 0)) + .25 * np.sin(2 * np.pi * 2100 * tt) * env_exp(d, .02))
def zap(d): x = np.sign(np.sin(2 * np.pi * np.cumsum(180 + 900 * np.repeat(np.random.default_rng(4).random(int(d * 60) + 2), SR // 60)[:len(t_(d))]) / SR)); return norm(bp(x * .5 + noise(d) * .6, 500, 6000) * np.hanning(len(x)))


# join -> [(sound, when it peaks or starts as a share of the join, level)]
JOIN = {'whip': lambda d: [(whoosh(d * 1.5), -.25, .5)], 'push': lambda d: [(whoosh(d * 1.2), -.1, .26)], 'wipe': lambda d: [(whoosh(d * 1.2), -.1, .22)], 'zoom': lambda d: [(whoosh(d * 1.4), -.2, .45), (boom(), .5, .4)],
        'spin': lambda d: [(whoosh(d * 1.5), -.25, .5)], 'flash': lambda d: [(boom(), .35, .5)], 'glitch': lambda d: [(zap(d), 0, .3)], 'split': lambda d: [(zap(d * .7), .1, .14), (boom(.8), .4, .3)], 'burn': lambda d: [(norm(bp(noise(d * 1.2), 300, 3800) * np.hanning(len(t_(d * 1.2)))), -.1, .24)],
        'warp': lambda d: [(whoosh(d * 1.3, False), -.1, .3)], 'iris': lambda d: [(whoosh(d * 1.2), -.1, .26)], 'ripple': lambda d: [(boom(1.3), .05, .34), (whoosh(d, False), 0, .2)], 'pass': lambda d: [(lp(whoosh(d * 1.3, False), 700), -.1, .3)], 'pixels': lambda d: [(zap(d * .8), .1, .14)], 'tiles': lambda d: [(whoosh(d, False), 0, .2)]}
shots = plan['shots']
for i, s in enumerate(shots):
    if s.get('wav') and s.get('volume', 1):
        y = stereo(os.path.join(P, s['wav'])) * s.get('volume', 1); n = int(round(s['dur'] * SR)); y = np.pad(y[:n], ((0, max(0, n - len(y))), (0, 0))); e = np.ones(n)
        a = int(max((shots[i - 1]['next']['dur'] if i and shots[i - 1]['next']['with'] != 'cut' else 0), .012) * SR); b = int(max((s['next']['dur'] if s.get('next') and s['next']['with'] != 'cut' else 0), .012) * SR)
        a, b = min(a, n), min(b, n); e[:a] *= np.sin(np.linspace(0, np.pi / 2, a)); e[n - b:] *= np.cos(np.linspace(0, np.pi / 2, b)); at = int(round(s['start'] * SR)); m = max(0, min(N - at, n)); voice[at:at + m] += (y * e[:, None])[:m]
    for c in s.get('camera') or []:   # only a snap of the camera is heard
        if 0 < c.get('dur', 0) <= .5 and c.get('sound', 1) and c['t'] < s['dur']: S.add(fx, whoosh(c['dur'] * 1.8), max(0, s['start'] + c['t'] - c['dur'] * .4), .2 * float(c.get('sound', 1))); S.add(fx, boom(.7), s['start'] + c['t'] + c['dur'] * .6, .14 * float(c.get('sound', 1)))
    for f in s.get('flash') or []:
        if f < s['dur']: S.add(fx, click(), s['start'] + f, .22)
    j = s.get('next')
    if j and j['with'] in JOIN and j.get('sound', 1):
        for x, at, v in JOIN[j['with']](j['dur']): S.add(fx, x, max(0, shots[i + 1]['start'] + at * j['dur']), v * .5 * float(j.get('sound', 1)))
mix = voice + fx; M = plan.get('music')
if M:
    m = stereo(os.path.join(P, 'music.wav')); m = m[:N]; n = len(m); m = np.pad(m, ((0, N - n), (0, 0))); rms = np.sqrt((m[:n] ** 2).mean()) or 1; m = m * (10 ** (-20 / 20) / rms) * M.get('volume', 1)   # any track starts from the same level
    if M.get('duck', True) and np.abs(voice).max() > 1e-3:
        sp = bp(voice.mean(1), 250, 3500); h = SR // 100; r = np.sqrt((sp[:N // h * h].reshape(-1, h) ** 2).mean(1)); top = np.percentile(r, 95); on = (r > max(.12 * top, 10 ** (-50 / 20))).astype(float)
        on = uniform_filter1d(maximum_filter1d(on, 45), 25); k = np.interp(np.arange(N) / h, np.arange(len(on)) + .5, on)[:, None]   # hold through short pauses, ease in and out
        mid = np.stack([bp(m[:, c], 250, 4000, 1) for c in (0, 1)], 1); rest = m - mid; m = mid * 10 ** (-11 * k / 20) + rest * 10 ** (-4 * k / 20)
    f = np.ones(N); a, b = int(min(.4, plan['dur'] / 8) * SR), int(min(1.5, plan['dur'] / 4) * SR); f[:a] = np.linspace(0, 1, a); f[N - b:] *= np.linspace(1, 0, b) ** 1.5; mix = mix + m * f[:, None]
pk = np.abs(mix).max(); mix = mix / max(1, pk / .97); sf.write(os.path.join(P, 'mix.wav'), mix, SR, subtype='FLOAT'); sf.write(os.path.join(P, 'voice.wav'), voice, SR, subtype='FLOAT')
print(f'sound: {plan["dur"]:.2f} s, peak {20 * np.log10(max(pk, 1e-6)):.1f} dB' + (', music' if M else ''))
