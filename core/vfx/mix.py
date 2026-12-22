"""Sound for core/vfx: python core/vfx/mix.py <project> -> <project>/mix.wav
The clip's own sound at its own level, plus one synthesized sound per effect in vfx.json ("sound": false on an effect mutes it,
"volume" scales it; "sound" at the top level scales them all, 0 = none)."""
import json, os, sys
import numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', 'audio'))
import sfx as S
from sfx import SR, t_, env_exp, noise, norm, lp, hp, bp
P = sys.argv[1]; J = lambda n: os.path.join(P, n)
clip, cfg = json.load(open(J('clip.json'))), json.load(open(J('vfx.json'), encoding='utf-8'))
TR = json.load(open(J('track.json'), encoding='utf-8')) if os.path.exists(J('track.json')) else {}
for _e in cfg.get('effects', []):
    for _k, _v in list(_e.items()):
        if isinstance(_v, str) and _v[:1] == '@': _e[_k] = TR.get(_v[1:].split('+')[0], [[0, .5, .5]])   # a followed point
N = int(round(clip['frames'] / clip['fps'] * SR)); fx = np.zeros((N, 2)); src = np.zeros((N, 2))
if os.path.exists(J('source.wav')):
    y, sr = sf.read(J('source.wav'), always_2d=True); assert sr == SR
    y = np.repeat(y, 2, 1) if y.shape[1] == 1 else y[:, :2]; src[:min(N, len(y))] = y[:N]


def fade(x, a, b):
    n = len(x); e = np.ones(n); a, b = max(1, int(a * SR)), max(1, int(b * SR)); e[:a] *= np.linspace(0, 1, a)[:n]; e[-b:] *= np.linspace(1, 0, b)[-n:]; return x * e


def boom(d=1.6, f=52):
    tt = t_(d); return norm(np.sin(2 * np.pi * np.cumsum(f * (1 + 1.6 * np.exp(-tt * 18))) / SR) * env_exp(d, .38) + .7 * lp(noise(d), 500) * env_exp(d, .16) + .25 * hp(noise(d), 1500) * env_exp(d, .03))


def hum(d, f, wob=5):
    tt = t_(d); return norm(sum(a * np.sin(2 * np.pi * f * m * tt + 1.2 * np.sin(2 * np.pi * wob * tt + m)) for m, a in [(1, 1), (1.5, .5), (2.01, .5), (3.02, .28), (5.03, .12)]))


def put(x, t, v, pan):
    S.add(fx, x * v, t, 1.0, float(np.clip(pan, -.7, .7)))


def pan_of(p):
    x = p[0][1] if isinstance(p[0], list) else p[0]; return (x - .5) * 1.2


def impact(e, t, v, p, burn=True):   # the blow landing: crack, body, pieces falling, sizzle
    k = min(1.6, e.get('damage', 1))
    if not k: return
    rng = np.random.default_rng(int(t * 100)); put(norm(hp(noise(.12), 1200) * env_exp(.12, .018)), t, .5 * v * k, p); put(boom(.9, 64), t, .6 * v * k, p)
    tt = t_(.5); put(norm(sum(np.sin(2 * np.pi * f * tt) * np.exp(-tt * q) for f, q in [(311, 16), (523, 20), (847, 26), (1390, 34)])), t, .16 * v * k, p)
    for _ in range(9):
        x = t_(.07); f = 700 + rng.random() * 1900; put(np.sin(2 * np.pi * f * x) * env_exp(.07, .014), t + .3 + rng.random() * .7, (.03 + .07 * rng.random()) * v * k, p + rng.random() * .5 - .25)
    if burn: put(fade(norm(hp(noise(1.6), 3500) * env_exp(1.6, .5)), .05, .3), t + .05, .07 * v * k, p)


def hit(e, v): impact(e, e['t'], v, pan_of(e['at']), e.get('burn', True))


def punch(e, v):
    p = pan_of(e['to']); tt = t_(.45); put(fade(norm(np.sin(2 * np.pi * np.cumsum(90 + 240 * (tt / .45) ** 2) / SR) * (tt / .45) ** 2), .02, .01), e['t'] - .45, .2 * v, pan_of(e['at'])); put(S.whoosh(.28), e['t'] - .24, .5 * v, p); put(boom(1.6, 40), e['t'], .7 * v, p); impact(e, e['t'], 1.1 * v, p, e.get('burn', False))


def sweep(t, f0, f1, d, v, p):
    tt = t_(d); f = f0 * (f1 / f0) ** (tt / d); put(fade(norm(np.sin(2 * np.pi * np.cumsum(f) / SR) + .5 * np.sin(2 * np.pi * np.cumsum(f * 1.5) / SR) + .3 * bp(noise(d), 400, 3000)), .03, .12), t, v, p)


def resize(e, v):
    up, p, t = e['to'] > 1, pan_of(e['at']), e['t']; sweep(t, *((160, 55) if up else (300, 1500)), .6, .34 * v, p)
    if up: put(boom(1.2, 38), t + .5, .6 * v, p)
    if e.get('dur') is not None: sweep(t + e['dur'], *((55, 160) if up else (1500, 300)), .6, .3 * v, p)


def fly(e, v):
    t, d, p = e['t'], e.get('dur', 3), pan_of(e['at']); put(boom(1.2, 46), t, .55 * v, p); put(S.whoosh(.9), t, .55 * v, p); put(fade(norm(bp(noise(d), 200, 1400)), .4, .5), t, .13 * v, p); put(S.whoosh(.6)[::-1], t + d - .5, .3 * v, p); put(S.thump(.8, 60), t + d, .5 * v, p)


def invisible(e, v):
    t, d, p = e['t'], e.get('dur', 2.5), pan_of(e.get('at', [.5, .5])); sweep(t, 1800, 260, .7, .2 * v, p); sweep(t + d - .6, 260, 1800, .7, .2 * v, p); put(fade(hum(d, 210, 2.3), .5, .5), t, .05 * v, p)


def freeze(e, v):
    t, d = e['t'], e.get('dur', 2); sweep(t, 420, 34, .8, .45 * v, 0); put(boom(1.4, 36), t, .4 * v, 0); put(fade(norm(lp(noise(d), 220)), .3, .2), t, .12 * v, 0)
    for i in range(int(d / .5)): x = t_(.05); put(np.sin(2 * np.pi * (2100 if i % 2 else 1600) * x) * env_exp(.05, .008), t + .4 + i * .5, .12 * v, 0)
    put(S.whoosh(.45)[::-1], t + d - .4, .45 * v, 0); put(S.thump(1, 64), t + d, .5 * v, 0)


def blast(e, v):
    ch, d, t, pf, pt = e.get('charge', .7), e.get('dur', 1.2), e['t'], pan_of(e['from']), pan_of(e['to'])
    if ch > .05:
        tt = t_(ch); put(fade(norm(np.sin(2 * np.pi * np.cumsum(180 + 900 * (tt / ch) ** 2) / SR) * .5 + bp(noise(ch), 1500, 6000) * .25) * (tt / ch) ** 2, .02, .01), t - ch, .28 * v, pf)
    tt = t_(d); beam = hum(d, 96, 31) * .6 + bp(noise(d), 900, 5200) * (.6 + .4 * np.sin(2 * np.pi * 43 * tt)) * .7
    put(fade(norm(beam), .01, .2), t, .4 * v, pf); put(boom(), t + .1, .85 * v, pt); put(S.crash(), t + .13, .2 * v, pt); impact(e, t + .1, .6 * v, pt)


def lightning(e, v):
    d, t, p, rng = e.get('dur', 2), e['t'], pan_of(e['at']), np.random.default_rng(e.get('seed', 3))
    if e.get('strike', True):
        c = norm(hp(noise(.35), 900) * env_exp(.35, .045)); put(c, t, .75 * v, p)
        r = norm(lp(S.brown(2.8), 260) * env_exp(2.8, .8)); put(fade(r, .02, .6), t + .04, .75 * v, p)
    z = np.zeros(int(d * SR))
    for _ in range(int(d * 26)):
        k, s = .02 + rng.random() * .06, int(rng.random() * (d - .1) * SR); x = hp(noise(k), 1800) * env_exp(k, k * .4) * (.3 + rng.random()); z[s:s + len(x)] += x[:len(z) - s]
    put(fade(norm(z + .22 * np.sign(np.sin(2 * np.pi * 100 * t_(d))[:len(z)]) * np.abs(z).max() * .35), .02, .3), t, .26 * v, p)


def portal(e, v):
    d, t, p = e.get('dur', 4), e['t'], pan_of(e['at']); tt = t_(d)
    put(S.whoosh(1.1), t, .5 * v, p); put(fade(hum(d, 62, .7) * .8 + .12 * norm(bp(noise(d), 500, 2600)) * (1 + .5 * np.sin(2 * np.pi * 1.4 * tt)), .6, .4), t, .34 * v, p)
    w = S.whoosh(.6)[::-1]; put(w, t + d - .6, .4 * v, p); put(S.thump(1, 60), t + d - .07, .4 * v, p)


def slam(e, v):
    p, t = pan_of(e['at']), e['t']; put(boom(2.2, 40), t, 1.0 * v, p); put(S.crash(), t + .02, .4 * v, p); put(fade(S.rumble(1.8)[::-1], .02, .5), t + .05, .45 * v, p)
    rng = np.random.default_rng(5)
    for _ in range(22): put(S.clack(.5 + rng.random() * .5), t + .35 + rng.random() ** 1.5 * 1.5, .07 * v * rng.random(), p + rng.random() - .5)


def disintegrate(e, v):
    d, t = e.get('dur', 2.5) + 1, e['t']; tt = t_(d); env = np.sin(np.pi * np.clip(tt / d, 0, 1)) ** .7
    grain = np.repeat(np.random.default_rng(9).random(len(tt) // 240 + 1) ** 3, 240)[:len(tt)]
    put(fade(norm(bp(noise(d), 1800, 7500) * (.25 + grain) + .5 * bp(noise(d), 250, 900) * .6) * env, .05, .5), t, .34 * v, 0); put(fade(hum(d, 70, .9) * env, .1, .6), t, .16 * v, 0)


def forcefield(e, v):
    d, t, p = e.get('dur', 4), e['t'], pan_of(e['at']); tt = t_(d)
    put(fade(hum(d, 110, .5) * (.75 + .25 * np.sin(2 * np.pi * 3 * tt)), .35, .4), t, .2 * v, p); n = .6; x = t_(n); put(fade(norm(np.sin(2 * np.pi * np.cumsum(140 + 700 * (x / n) ** 2) / SR)), .02, .2), t, .25 * v, p)
    for h in e.get('hits', []):
        x = t_(1.1); put(norm(sum(np.sin(2 * np.pi * f * x) * env_exp(1.1, k) for f, k in [(420, .3), (633, .22), (1187, .15), (1904, .08)]) + 1.2 * noise(1.1) * env_exp(1.1, .02)), h[0], .5 * v, (h[1] - .5) * 1.2); put(S.thump(1, 62), h[0], .6 * v, p)


def teleport(e, v):
    t, T, a, b = e['t'], .2 + e.get('gap', .25), (e['box'][0] + e['box'][2] - 1) * .6, pan_of(e['to']); jumps = [(t, a, 1), (t + T, b, 0)]
    if e.get('dur') is not None: jumps += [(t + e['dur'], b, 1), (t + e['dur'] + T, a, 0)]
    for at, p, out in jumps:
        n = .32; x = t_(n); f = 300 * (9 ** (x / n if out else 1 - x / n)); z = norm(np.sin(2 * np.pi * np.cumsum(f) / SR + 2 * np.sin(2 * np.pi * 61 * x)) + .6 * bp(noise(n), 1500, 7000)) * ((x / n) ** 1.2 if out else env_exp(n, .12))
        put(fade(z, .004, .03), at, .42 * v, p); put(boom(.9, 60), at + (.18 if out else 0), .5 * v, p)


def speed(e, v):
    d, t, rng = e.get('dur', 2), e['t'], np.random.default_rng(7); put(fade(S.whoosh(d), .05, .1), t, .6 * v, 0); z = np.zeros(int(d * SR))
    for _ in range(int(d * 34)):
        k, s = .015 + rng.random() * .04, int(rng.random() * (d - .08) * SR); x = hp(noise(k), 2200) * env_exp(k, k * .4) * (.3 + rng.random()); z[s:s + len(x)] += x[:len(z) - s]
    put(fade(norm(z), .05, .2), t, .25 * v, 0); put(fade(norm(lp(S.brown(d), 160)), .1, .3), t, .45 * v, 0)


def hologram(e, v):
    d, t, p = e.get('dur', 4), e['t'], pan_of(e['at'])
    for i, f in enumerate([880, 1320, 1760]): x = t_(.07); put(fade(np.sin(2 * np.pi * f * x), .004, .03), t + .06 * i, .22 * v, p)
    put(fade(hum(d, 220, 6) * .5 + .2 * norm(hp(noise(d), 5000)), .2, .2), t, .07 * v, p)
    for i in range(len(e.get('lines', 'abc')) * 4): x = t_(.02); put(fade(np.sin(2 * np.pi * (2400 + 300 * (i % 3)) * x), .002, .01), t + .45 + i * .055, .07 * v, p)


def magic(e, v):
    d, t, p, rng = e.get('dur', 3), e['t'], pan_of(e['at']), np.random.default_rng(11); put(fade(hum(d, 98, .4) * .7, .5, .5), t, .24 * v, p); put(S.whoosh(.9), t, .4 * v, p)
    for i in range(int(d * 7)):
        f = [523, 659, 784, 988, 1175, 1568][rng.integers(6)] * (1 + (i % 2)); x = t_(.7); put(np.sin(2 * np.pi * f * x) * env_exp(.7, .16), t + .1 + i / 7, .08 * v, p + rng.random() - .5)


def flame(e, v):
    d, t, p = e.get('dur', 3), e['t'], pan_of(e['at']); put(fade(S.whoosh(.5), .01, .1), t, .45 * v, p); put(S.roar(max(1.1, d)), t, .4 * v, p)


def eyebeam(e, v):
    d, t, p = e.get('dur', 2), e['t'], pan_of(e['to']); tt = t_(d)
    put(fade(norm(np.sin(2 * np.pi * np.cumsum(300 + 1400 * t_(.35) / .35) / SR)) * .4, .2, .02), t - .35, .16 * v, pan_of(e['at'])); impact(e, t + .07, v, p)
    put(fade(hum(d, 140, 37) * .5 + norm(bp(noise(d), 2000, 9000)) * (.6 + .4 * np.sin(2 * np.pi * 61 * tt)) * .6, .02, .25), t, .34 * v, p)
    put(fade(norm(lp(S.brown(d + 1), 1800) * (.6 + .4 * np.abs(np.sin(2 * np.pi * 7 * t_(d + 1))))), .05, .8), t + .07, .22 * v, p)


def web(e, v):
    t, d = e['t'], e.get('dur', 2.5); tt = t_(.14); put(fade(norm(bp(noise(.14), 1500, 7000) * np.sin(np.pi * tt / .14) ** 2 * np.sin(2 * np.pi * np.cumsum(900 + 2400 * tt / .14) / SR) ** 2), .005, .03), t, .5 * v, pan_of(e['from']))
    s = norm(lp(noise(.12), 2200) * env_exp(.12, .025)); put(s, t + .12, .45 * v, pan_of(e['to'])); impact(e, t + .12, .55 * v, pan_of(e['to']), False)


def ice(e, v):
    if e.get('shatter'):
        rng2, t2 = np.random.default_rng(8), e['t'] + e['shatter']; put(norm(hp(noise(.5), 2500) * env_exp(.5, .09)), t2, .45 * v, pan_of(e['to']))
        for _ in range(34): x = t_(.16); put(np.sin(2 * np.pi * (1800 + 4200 * rng2.random()) * x) * env_exp(.16, .03), t2 + rng2.random() ** 2 * 1.1, (.03 + .07 * rng2.random()) * v, pan_of(e['to']) + rng2.random() * .5 - .25)
    t, b, p = e['t'], e.get('beam', 1), pan_of(e['to']); tt = t_(b); rng = np.random.default_rng(5)
    put(fade(norm(bp(noise(b), 2500, 11000)) * .7 + hum(b, 420, 9) * .2, .03, .2), t, .32 * v, pan_of(e['from']))
    z = np.zeros(int((b + .6) * SR))
    for _ in range(int((b + .6) * 40)):
        k, s = .006 + rng.random() * .02, int(rng.random() * b * SR); x = hp(noise(k), 3000) * env_exp(k, k * .3) * (.3 + rng.random()); z[s:s + len(x)] += x[:len(z) - s]
    put(fade(norm(z), .01, .3), t + .08, .3 * v, p); put(S.thump(.6, 70), t + .1, .25 * v, p)


def aura(e, v):
    d, t, p = e.get('dur', 3), e['t'], pan_of(e['at']); tt = t_(d)
    put(boom(1.4, 44), t, .55 * v, p); put(fade(S.roar(d) * .8 + hum(d, 55, 3) * .4 * (tt / d), .2, .5), t, .38 * v, p); put(S.whoosh(.8), t, .35 * v, p)


def hex(e, v):
    d, t, p = e.get('dur', 3), e['t'], pan_of(e['at']); tt = t_(d)
    put(fade(norm(bp(noise(d), 300, 2500) * (.5 + .5 * np.sin(2 * np.pi * 2.3 * tt + np.sin(2 * np.pi * .7 * tt) * 3))) * .6 + hum(d, 73, 1.3) * .4, .4, .5), t, .3 * v, p)
    if e.get('throw') is not None and e.get('to'):
        put(S.whoosh(.5), t + e['throw'] - .1, .45 * v, p); impact(e, t + e['throw'] + .25, 1.25 * v, pan_of(e['to']))


def shake(e, v): put(S.rumble(max(.5, e.get('dur', .6)))[::-1], e['t'], .4 * v, 0)


FN = dict(punch=punch, resize=resize, fly=fly, invisible=invisible, freeze=freeze, hit=hit, eyebeam=eyebeam, web=web, ice=ice, aura=aura, hex=hex, blast=blast, lightning=lightning, portal=portal, slam=slam, disintegrate=disintegrate, shake=shake, forcefield=forcefield, teleport=teleport, speed=speed, hologram=hologram, magic=magic, flame=flame)
for e in cfg.get('effects', []):
    if e.get('sound') is not False: FN[e['type']](e, e.get('volume', 1))
fx *= .55 * cfg.get('sound', 1)
mix = src + fx
pk = np.abs(mix).max()
if pk > .89: mix = np.stack([S.limit(mix[:, c], .89) for c in (0, 1)], 1)
sf.write(J('mix.wav'), np.clip(mix, -1, 1).astype(np.float32), SR, subtype='FLOAT')
print(f"mix.wav {N / SR:.2f} s, {len(cfg.get('effects', []))} effects, clip sound: {'yes' if src.any() else 'none'}, peak before limiting {pk:.2f}")
