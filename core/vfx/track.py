"""Follow a point through the clip: python core/vfx/track.py <project> <name> <x> <y> <t> [--from s] [--to s] [--box .12]
x, y = where the point is at time t (fractions of the picture). Writes <project>/track.json ({name: [[time, x, y], …]}), used in vfx.json as "@name",
and <project>/track.jpg: the point drawn on eight frames, to check it. Follows forwards and backwards from t, and stops where it loses the point.
The patch from frame t stops slow drift; a patch that is renewed as it goes copes with turning and changing light."""
import argparse, json, os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd, signal as sg
ap = argparse.ArgumentParser(); ap.add_argument('project'); ap.add_argument('name'); [ap.add_argument(k, type=float) for k in 'xyt']; ap.add_argument('--from', dest='a', type=float); ap.add_argument('--to', dest='b', type=float); ap.add_argument('--box', type=float, default=.12)
A = ap.parse_args(); P = A.project; J = lambda *n: os.path.join(P, *n); clip = json.load(open(J('clip.json'))); N, W, H, FPS = clip['frames'], clip['w'], clip['h'], clip['fps']
if not (0 <= A.x <= 1 and 0 <= A.y <= 1): sys.exit('track: x and y are fractions of the picture, 0 to 1')
S = 540 / max(W, H); w, h = round(W * S), round(H * S); R = max(8, round(A.box * h / 2)); K = round(R * 1.6); PAD = R + K + 4
f0 = min(N - 1, max(0, round(A.t * FPS))); lo = max(0, round((A.a or 0) * FPS)); hi = min(N - 1, round(A.b * FPS) if A.b is not None else N - 1)
if not lo <= f0 <= hi: sys.exit('track: t must lie between --from and --to, inside the clip')


def frame(i):
    im = np.asarray(Image.open(J('frames', f'{i + 1:06d}.jpg')).convert('RGB').resize((w, h), Image.BILINEAR), np.float32) / 255
    return np.pad(nd.gaussian_filter(im, (.7, .7, 0)), ((PAD, PAD), (PAD, PAD), (0, 0)), 'edge')


def patch(im, x, y, r):   # centred on x, y to a fraction of a pixel
    g = np.mgrid[-r:r + 1, -r:r + 1].astype(np.float32); return np.stack([nd.map_coordinates(im[..., c], [g[0] + y + PAD, g[1] + x + PAD], order=1, mode='nearest') for c in range(3)], -1)


yy, xx = np.mgrid[-R:R + 1, -R:R + 1]; G = np.exp(-(xx ** 2 + yy ** 2) / (2 * (R * .55) ** 2)).astype(np.float32)[..., None]; G /= G.sum() * 3   # the middle of the patch counts most


def score(area, T):   # weighted normalised cross-correlation of T over the search area
    conv = lambda a, k: sum(sg.fftconvolve(a[..., c], k[::-1, ::-1, c], 'valid') for c in range(3)); GG = np.repeat(G, 3, 2); m = (T * GG).sum(); t0 = T - m; s = np.sqrt((t0 ** 2 * GG).sum()) + 1e-4
    mu = conv(area, GG); v = np.maximum(conv(area ** 2, GG) - mu ** 2, 1e-6); return (conv(area, GG * t0)) / (np.sqrt(v) * s + 2e-3)


def follow(step, end):
    im = frame(f0); x, y = A.x * (w - 1), A.y * (h - 1); T0 = patch(im, x, y, R); T = T0; vx = vy = 0.; out = []; bad = 0; d2 = (np.mgrid[-K:K + 1, -K:K + 1] ** 2).sum(0)
    if T0.std() < .02: sys.exit('track: nothing to hold on to there (a flat area). Choose a point with an edge or a pattern, or a bigger --box')
    for i in range(f0 + step, end + step, step):
        im = frame(i); px, py = x + vx, y + vy; px, py = np.clip(px, 0, w - 1), np.clip(py, 0, h - 1); area = patch(im, px, py, R + K)
        a, b = score(area, T0), score(area, T); s = .45 * a + .55 * b - .10 * d2 / K ** 2; k = np.unravel_index(s.argmax(), s.shape); q = max(a[k], b[k])
        dy, dx = k[0] - K, k[1] - K; off = [0., 0.]
        for ax in (0, 1):   # between pixels
            if 0 < k[ax] < s.shape[ax] - 1: n = [list(k), list(k)]; n[0][ax] -= 1; n[1][ax] += 1; l, r, c = s[tuple(n[0])], s[tuple(n[1])], s[k]; off[ax] = float(np.clip((l - r) / (2 * (l - 2 * c + r) - 1e-9), -.5, .5))
        if q < .45: bad += 1; x, y = px, py; vx *= .7; vy *= .7
        else:
            bad = 0; nx, ny = px + dx + off[1], py + dy + off[0]; vx, vy = .6 * (nx - x) + .2 * vx, .6 * (ny - y) + .2 * vy; x, y = nx, ny; T = .75 * T + .25 * patch(im, x, y, R)
        out.append((i, x / (w - 1), y / (h - 1), q))
        if bad >= 5: out = out[:-5]; print(f'lost the point at {out[-1][0] / FPS if out else A.t:.2f} s'); break
    return out


back = follow(-1, lo) if f0 > lo else []; on = follow(1, hi) if f0 < hi else []; pts = back[::-1] + [(f0, A.x, A.y, 1.)] + on
v = np.array([p[1:3] for p in pts]); v = nd.gaussian_filter1d(v, .6, axis=0, mode='nearest') if len(v) > 4 else v
F = J('track.json'); D = json.load(open(F, encoding='utf-8')) if os.path.exists(F) else {}; D[A.name] = [[round(p[0] / FPS, 4), round(float(q[0]), 4), round(float(q[1]), 4)] for p, q in zip(pts, v)]; json.dump(D, open(F, 'w', encoding='utf-8'))
ims = []
for k in np.unique(np.linspace(0, len(pts) - 1, 8).round().astype(int)):
    im = Image.open(J('frames', f'{pts[k][0] + 1:06d}.jpg')).convert('RGB'); im.thumbnail((400, 400)); d = ImageDraw.Draw(im); x, y = v[k][0] * im.width, v[k][1] * im.height; d.ellipse([x - 9, y - 9, x + 9, y + 9], outline='#00ff66', width=2); d.line([x - 14, y, x + 14, y], fill='#00ff66'); d.line([x, y - 14, x, y + 14], fill='#00ff66'); d.text((6, 4), f'{pts[k][0] / FPS:.2f} s', fill='#fff'); ims.append(im)
sh = Image.new('RGB', (ims[0].width * 4, ims[0].height * ((len(ims) + 3) // 4))); [sh.paste(im, (i % 4 * im.width, i // 4 * im.height)) for i, im in enumerate(ims)]; sh.save(J('track.jpg'), quality=88)
print(f'@{A.name}: {pts[0][0] / FPS:.2f} to {pts[-1][0] / FPS:.2f} s, certainty {np.mean([p[3] for p in pts]):.0%} (lowest {min(p[3] for p in pts):.0%}). Check {J("track.jpg")}')
