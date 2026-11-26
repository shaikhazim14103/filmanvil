// film.js: Impasto Oil Painting starter. One painted plate (sky, hills, field), a slow push-in, a sun painted as live strokes.
// Replace the plate and the moves with your treatment; keep STYLE.md's rules (raking light, knife marks follow form).
import { Impasto, Strokes, KNIFE, DAB, hex, mixc } from './engine/impasto.js';
import { Ref, paintRef } from './engine/plate.js';
import { P, E as ELL, lin, seg, ss, lerp } from './scenes/common.js';

const PW = 2100, PH = 1200;                                    // plate size in units (a little larger than the frame, for camera moves)

function paintPlate() {
  const R = new Ref(PW, PH, 0.45);                             // scale: reference pixels per unit (lower = faster, coarser)
  R.fill(P([[0, 0], [PW, 0], [PW, 700], [0, 700]]), lin(0, 0, 0, 700, [[0, '#3d5a80'], [0.6, '#98a6b8'], [1, '#e8c39e']]), { dir: 0, group: 'sky', maxR: 40 });
  R.fill(c => { c.moveTo(0, 640); c.bezierCurveTo(500, 470, 900, 560, 1250, 600); c.bezierCurveTo(1600, 640, 1850, 520, PW, 560); c.lineTo(PW, PH); c.lineTo(0, PH); c.closePath(); },
    lin(0, 500, 0, 800, [[0, '#4a5d4e'], [1, '#2f3b33']]), { dir: 'edge', group: 'hills', maxR: 30 });
  R.fill(c => { c.moveTo(0, 820); c.bezierCurveTo(700, 760, 1400, 800, PW, 770); c.lineTo(PW, PH); c.lineTo(0, PH); c.closePath(); },
    lin(0, 760, 0, PH, [[0, '#b88a3e'], [1, '#6e4a26']]), { dir: 0.05, group: 'field', maxR: 34 });
  for (let i = 0; i < 6; i++) R.fill(ELL(PW / 2, 880 + i * 55, 1300, 6 + i * 2), '#7a5530', { dir: 0, group: 'furrow' + i, maxR: 8 });   // furrows, wider as they come closer
  return { R, strokes: paintRef(R, { R: [30, 15, 7.5, 4], T: 12, seed: 7 }) };
}

export async function setup({ canvas, overlay, tl, W, H }) {
  const Eng = new Impasto(canvas, { W, H, ss: 2 });
  const plate = paintPlate();
  const batch = Eng.batch(plate.strokes.data()), under = Eng.texture(plate.R.ctx.canvas);
  const sun = new Strokes(64);
  const titles = tl.titles || [];
  const shown = t => titles.filter(x => t >= x.t0 && t < x.t1);
  const TITLE = 'italic 500 104px "Cormorant Garamond", serif';

  return {
    subFont: 'italic 500 46px "Cormorant Garamond", serif',
    draw(t) {
      const u = ss(seg(t, 0, tl.dur));
      const cam = { x: PW / 2, y: lerp(640, 600, u), zoom: lerp(1.0, 1.08, u) };   // slow push-in
      Eng.begin();
      Eng.under(under, PW, PH, { cam, t, grey: 0 });
      Eng.draw(batch, { cam, t, grey: 0 });
      // the sun rises as live strokes: a dab core and short knife rays (rebuilt each frame from t only)
      const y = lerp(470, 290, ss(seg(t, 1.0, 7.0))), c = hex('#f4c76a'), c2 = hex('#fbe7b4');
      sun.clear().push({ x: 1380, y, len: 120, wid: 120, c: c2, c2: c, type: DAB, seed: 3 });
      for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2; sun.push({ x: 1380 + Math.cos(a) * 92, y: y + Math.sin(a) * 92, ang: a, len: 70, wid: 26, c: mixc(c, c2, 0.4), type: KNIFE, taper: 0.9, seed: 10 + k }); }
      Eng.drawNow(sun.data(), { cam, t, grey: 0, run: 0 });
      Eng.finish();
      // titles on the overlay, in the style's serif
      overlay.font = TITLE; overlay.textAlign = 'center'; overlay.textBaseline = 'middle';
      for (const x of shown(t)) {
        overlay.globalAlpha = Math.min(1, (t - x.t0) / 0.5, (x.t1 - t) / 0.5);
        overlay.fillStyle = 'rgba(20,14,8,.35)'; overlay.fillText(x.text, W / 2 + 3, H * 0.36 + 4);
        overlay.fillStyle = '#f6ecd8'; overlay.fillText(x.text, W / 2, H * 0.36);
      }
      overlay.globalAlpha = 1;
    },
    texts(t) {
      overlay.font = TITLE;
      return shown(t).map(x => { const w = overlay.measureText(x.text).width; return { id: x.id, text: x.text, x0: W / 2 - w / 2, y0: H * 0.36 - 64, x1: W / 2 + w / 2, y1: H * 0.36 + 64 }; });
    },
  };
}
