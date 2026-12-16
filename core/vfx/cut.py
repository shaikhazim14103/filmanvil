"""Cut the person out of every frame: python core/vfx/cut.py <project> [--how ai|green|empty] [--key "#00b140"] [--plate seconds|picture] [--fast] [--low .14] [--high .6]
Writes <project>/mask/ (white = person), <project>/fg/ (the person with the old background's colour taken off the edges),
cut.json, and cut.jpg: the person over magenta at six times, to check the edges.
ai     Robust Video Matting on the CPU (model: sh tools/fetch.sh cutout). Works on any clip of a person.
       Runs the clip twice at fine detail; --fast runs it once, coarser. Parts missing: lower --high. Haze around the person: raise --low.
green  green or blue screen. The colour is read from the edges of the first frame unless --key gives it.
empty  compares with the same view without the person (--plate: a time in the clip, or a picture). Needs a tripod."""
import argparse, json, os, shutil, sys, time
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image
from scipy import ndimage as nd
ap = argparse.ArgumentParser(); ap.add_argument('project'); ap.add_argument('--how', default='ai', choices=['ai', 'green', 'empty']); ap.add_argument('--key'); ap.add_argument('--plate'); ap.add_argument('--fast', action='store_true'); ap.add_argument('--low', type=float, default=.14); ap.add_argument('--high', type=float, default=.6)
a = ap.parse_args(); P = a.project; J = lambda *n: os.path.join(P, *n); clip = json.load(open(J('clip.json'))); N, W, H = clip['frames'], clip['w'], clip['h']
fr = lambda i: J('frames', f'{i:06d}.jpg'); rd = lambda p: np.asarray(Image.open(p).convert('RGB'), np.float32) / 255
ss = lambda x, lo, hi: (lambda v: v * v * (3 - 2 * v))(np.clip((x - lo) / (hi - lo), 0, 1)); cover = np.zeros(N + 1)
for d in ('mask', 'fg'): shutil.rmtree(J(d), ignore_errors=True); os.makedirs(J(d))


def save(i, al, fg):
    al = np.clip(al, 0, 1); cover[i] = al.mean(); Image.fromarray((al * 255 + .5).astype(np.uint8)).save(J('mask', f'{i:06d}.png'), compress_level=1)
    Image.fromarray((np.clip(fg, 0, 1) * 255 + .5).astype(np.uint8)).save(J('fg', f'{i:06d}.jpg'), quality=94, subsampling=0)


def green():
    f = rd(fr(1)); e = max(4, H // 40)
    if a.key: key = np.array([int(a.key.lstrip('#')[k:k + 2], 16) for k in (0, 2, 4)], np.float32) / 255
    else:
        b = np.concatenate([f[:e].reshape(-1, 3), f[:H // 2, :e].reshape(-1, 3), f[:H // 2, -e:].reshape(-1, 3)]); s = np.sort(b, 1); b = b[s[:, 2] - s[:, 1] > .08]
        if len(b) < 500: sys.exit('green: no green or blue screen found along the edges of the first frame. Give its colour with --key "#rrggbb", or use --how ai')
        key = np.median(b, 0)
    c = int(np.argmax(key)); o = [k for k in range(3) if k != c]; d0 = key[c] - max(key[o[0]], key[o[1]])
    if c == 0 or d0 < .06: sys.exit(f'green: the key colour {key.round(2).tolist()} is not a green or a blue')
    def one(i):
        x = rd(fr(i)); m = np.maximum(x[..., o[0]], x[..., o[1]]); al = 1 - ss(x[..., c] - m, .12 * d0, .62 * d0); y = x.copy(); y[..., c] = np.minimum(x[..., c], m); save(i, nd.gaussian_filter(al, .5), y)
    return one, {'key': '#%02x%02x%02x' % tuple(int(v * 255) for v in key)}


def empty():
    if a.plate is None: sys.exit('empty: say where the view without the person is: --plate <seconds in the clip, or a picture>')
    try: t = float(a.plate)
    except ValueError: B = np.asarray(Image.open(a.plate if os.path.exists(a.plate) else J(a.plate)).convert('RGB').resize((W, H), Image.LANCZOS), np.float32) / 255
    else: k = int(t * clip['fps']) + 1; B = np.median([rd(fr(min(N, max(1, k + j)))) for j in range(-3, 4)], 0)
    Bs = nd.gaussian_filter(B, (.8, .8, 0))
    def one(i):
        x = rd(fr(i)); s = nd.gaussian_filter(x, (.8, .8, 0)); d = np.sqrt(((s - Bs) ** 2).sum(2)); q = (s + .02) / (Bs + .02); sh = (q.mean(2) > .4) & (q.mean(2) < 1.02) & (q.max(2) - q.min(2) < .13)   # only darker, same colour: a shadow
        solid = nd.binary_opening((d > .13) & ~sh, iterations=1); lab, n = nd.label(nd.binary_closing(solid, iterations=max(2, H // 200)))
        if n: sz = np.bincount(lab.ravel()); sz[0] = 0; solid = nd.binary_fill_holes((sz > W * H * .0006)[lab])
        near = nd.binary_dilation(solid, iterations=2); al = nd.gaussian_filter(np.where(near, np.maximum(solid, ss(d, .06, .16) * ~sh), 0).astype(np.float32), .7)
        u = np.maximum(al, .15)[..., None]; save(i, al, np.where((al > .02)[..., None] & (al < .98)[..., None], (x - (1 - al[..., None]) * B) / u, x))
    return one, {'plate': a.plate}


def ai():
    m = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'models', 'rvm_mobilenetv3_fp32.onnx')
    if not os.path.exists(m): sys.exit('ai: the cut-out model is not installed (15 MB, free, GPL-3.0). Get it with: sh tools/fetch.sh cutout')
    import onnxruntime as ort
    s = ort.InferenceSession(m, providers=['CPUExecutionProvider']); t0 = time.time()
    ratio = np.array([min(1, (512 if a.fast else 850) / max(W, H))], np.float32)
    def sweep(order, use, k0):                                                     # the model remembers earlier frames: let it settle on the first one
        r = [np.zeros((1, 1, 1, 1), np.float32)] * 4
        for k, i in enumerate([order[0]] * 6 + order):
            x = rd(fr(i)); f, al, *r = s.run(None, {'src': x.transpose(2, 0, 1)[None], 'r1i': r[0], 'r2i': r[1], 'r3i': r[2], 'r4i': r[3], 'downsample_ratio': ratio}); use(i, x, f[0].transpose(1, 2, 0), al[0, 0])
            if k % 100 == 99: print(f'{k0 + k}/{N * (1 if a.fast else 2)}  {time.time() - t0:.0f}s', flush=True)
    F = list(range(1, N + 1))
    if a.fast: sweep(F, lambda i, x, f, al: save(i, al, np.where((al > .02)[..., None], f, x)), 0); return None, {}
    # twice, forwards and backwards: what one sweep misses (dark hair on a dark wall) the other often has. Then half-seen parts are made solid and haze is dropped
    tmp = J('mask', 'back'); os.makedirs(tmp); sweep(F[::-1], lambda i, x, f, al: np.save(os.path.join(tmp, str(i)), (al * 255).astype(np.uint8)), 0)
    def both(i, x, f, al):
        b = np.load(os.path.join(tmp, f'{i}.npy')).astype(np.float32) / 255; al = ss(.5 * np.maximum(al, b) + .25 * (al + b), a.low, a.high); e = al[..., None]
        save(i, al, np.where(e > .97, x, np.where(e > .02, f, x)))
    sweep(F, both, N); shutil.rmtree(tmp)
    return None, {}


t0 = time.time(); one, info = {'ai': ai, 'green': green, 'empty': empty}[a.how]()
if one:
    with ThreadPoolExecutor(max(2, (os.cpu_count() or 4) // 2)) as ex: list(ex.map(one, range(1, N + 1)))
json.dump({'how': a.how, **info}, open(J('cut.json'), 'w')); c = cover[1:]
pick = [1 + round((N - 1) * k / 5) for k in range(6)]; w = 480 if W > H else 300; h = round(w * H / W); sheet = Image.new('RGB', (w * 3, h * 2))
for k, i in enumerate(pick):
    al = np.asarray(Image.open(J('mask', f'{i:06d}.png')), np.float32)[..., None] / 255; sheet.paste(Image.fromarray((rd(J('fg', f'{i:06d}.jpg')) * al * 255 + (1 - al) * np.array([255, 0, 200])).astype(np.uint8)).resize((w, h), Image.LANCZOS), (k % 3 * w, k // 3 * h))
sheet.save(J('cut.jpg'), quality=88); print(f'cut out with {a.how} {info or ""}: {N} frames in {time.time() - t0:.0f} s; the person fills {c.min() * 100:.1f}–{c.max() * 100:.1f}% of the picture. Check {J("cut.jpg")}')
if c.max() < .003: print('warning: almost nothing was cut out. Is there a person in the clip?')
if c.min() > .9: print('warning: nearly the whole picture was kept. Try another --how')
