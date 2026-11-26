// film.js: Chinese Ink Wash starter. Far and near peaks bloom out of the mist, a pale moon is left as bare paper inside
// one ring of ink, reeds are brushed in one by one, rings spread on still water, the seal is pressed last.
// Replace the subject with your treatment; keep STYLE.md's rules (liubai blank space, five ink tones, one vermilion).
import { makeComp, layerSet } from './comp.js';
import { mk, draw, TONE } from './ink.js';
import { ridgeFn, mountainLayer, reed, ripple } from './land.js';
import { seal } from './seal.js';
import { subtitle } from './subs.js';
import { clamp, seg, ss, lerp } from '/core/lib.js';

export async function setup({ canvas, tl, cues, W, H }) {
  const comp = makeComp(canvas), A = layerSet(W, H);
  // Mountain masses are per-pixel and slow: build them once
  const far = mountainLayer({ W, H, ridge: ridgeFn([[1300, 300, 150], [1540, 210, 120], [1060, 170, 170], [720, 100, 190]], 610, 4, 26), depth: 260, tone: TONE.qing * 1.1, rim: 0.55, rimW: 22, mist: 0.9, seed: 4 });
  const near = mountainLayer({ W, H, ridge: ridgeFn([[380, 330, 160], [210, 230, 120], [620, 180, 150]], 730, 9, 34), depth: 300, tone: TONE.dan * 1.25, rim: 0.8, rimW: 14, mist: 0.7, seed: 9 });
  // Water lines: a few long pale strokes, fixed seeds
  const water = [[180, 810, 520], [820, 840, 460], [1340, 820, 380], [560, 900, 600]].map(([x, y, l], i) =>
    mk([[x, y], [x + l * 0.5, y + 2], [x + l, y - 1]], { w: 3, tone: TONE.dan, dry: 0.6, wet: 0.2, prof: 'even', seed: 40 + i }));
  const REEDS = [[1480, 930, 260, 1.0, -0.15], [1530, 945, 330, 1.1, -0.25], [1585, 925, 230, 0.9, -0.1], [1640, 950, 300, 1.0, -0.3], [1700, 935, 210, 0.85, -0.2]];

  const titles = tl.titles || [];
  const shown = t => titles.filter(x => t >= x.t0 && t < x.t1);
  const TITLE = 64, TX = 160, TY = 210;

  return {
    subtitles: false,                                         // inscriptions, below
    draw(t) {
      A.clear();
      const w = A.cw;
      w.globalAlpha = ss(seg(t, 0.0, 2.0)); w.drawImage(far, 0, 0);
      w.globalAlpha = ss(seg(t, 1.0, 3.0)); w.drawImage(near, 0, 0);
      w.globalAlpha = 1;
      ripple(A.ink, 1250, 250, 64, ss(seg(t, 2.6, 3.4)) * 0.6, 3, 1, 2.2);           // the moon: paper inside one pale ring
      water.forEach((s, i) => draw(A.ink, s, seg(t, 2.0 + i * 0.3, 3.2 + i * 0.3), 0.8));
      REEDS.forEach(([x, y, h, s, b], i) => { if (t > 4.0 + i * 0.45) reed(A.ink, x, y, h, s, 9 + i * 4, b + 0.04 * Math.sin(t * 0.9 + i), TONE.nong); });
      for (let k = 0; k < 3; k++) {                                                  // rings spreading on the water, one every 2 s
        const u = seg(t, 5.0 + k * 2.0, 8.0 + k * 2.0); if (u <= 0 || u >= 1) continue;
        ripple(A.ink, 1000 + k * 60, 880 + k * 8, lerp(12, 170, ss(u)), (1 - u) * 0.9, 7 + k, 0.16, 2.6);
      }
      for (const x of shown(t)) subtitle(A, x.text, TX, TY, Math.min(clamp((t - x.t0) / 0.5), clamp((x.t1 - t) / 0.5)), { size: TITLE });
      const c = cues.find(c => t >= c.t0 && t < c.t1);
      if (c) subtitle(A, c.text, 160, 1000, Math.min(clamp((t - c.t0) / 0.35), clamp((c.t1 - t) / 0.4)), { size: 44 });
      seal(A.cc, 1760, 300, 62, ss(seg(t, tl.dur - 3, tl.dur - 2.5)), 5);         // the seal is pressed last
      comp(A, null, { paper: [t * 1.5, 0, 1] });
    },
    texts(t) {
      A.cd.font = `italic 500 ${TITLE}px Cormorant`;
      return shown(t).map(x => ({ id: x.id, text: x.text, x0: TX, y0: TY - TITLE, x1: TX + TITLE * 0.62 + A.cd.measureText(x.text).width, y1: TY + TITLE * 0.3 }));
    },
  };
}
