// film.js: Dark Tech Keynote starter. One lit panel, a light-sweep reveal, a rolling number, toast captions.
// Replace the scenes with your treatment; keep the style's rules (STYLE.md): near-black ground, one accent, light does the reveals.
import * as E from './engine.js';
const { seg, ss, eo, clamp } = E;

export async function setup({ canvas, tl, cues, W, H }) {
  const g = canvas.getContext('2d');
  E.setAccent(tl.accent || '#B7F34A');                      // the one colour (timeline.json "accent")
  const titles = tl.titles || [];
  const shown = t => titles.filter(x => t >= x.t0 && t < x.t1);
  const TITLE = E.font(96, 600, 'disp');

  // A source canvas for the reveal: what the light sweeps across (draw your product, chart or screen here)
  const [src, sg] = E.buf('card', 900, 420);
  E.panel(sg, 20, 20, 860, 380, { r: 36 });
  sg.font = E.font(34, 500); sg.fillStyle = E.PAL.dim; sg.fillText('Your subject here', 80, 110);
  sg.fillStyle = E.PAL.accent; sg.beginPath(); sg.roundRect(80, 300, 520, 14, 7); sg.fill();

  return {
    subtitles: false,                                        // captions are the style's toasts (below)
    draw(t) {
      g.setTransform(1, 0, 0, 1, 0, 0);
      E.bg(g); E.grid(g, { ox: W / 2, oy: H / 2, alpha: 0.7 });
      // title: fades up, then leaves before the card arrives
      g.font = TITLE; g.textAlign = 'center'; g.textBaseline = 'middle';
      for (const x of shown(t)) { g.globalAlpha = Math.min(1, (t - x.t0) / 0.4, (x.t1 - t) / 0.4); g.fillStyle = E.PAL.text; g.fillText(x.text, W / 2, H / 2); }
      g.globalAlpha = 1;
      // the card is revealed by a light sweep, then a number rolls in under it
      const p = ss(seg(t, 3.2, 5.2));
      if (p > 0) E.lightReveal(g, src, W / 2 - 450, 220, 900, 420, p);
      if (t > 5.0) E.scramble(g, '42%', W / 2, 820, t - 5.0, [0.6, 0.8, 1.0], { px: 120, fam: 'disp', color: E.PAL.text });
      // captions as toasts
      const c = cues.find(c => t >= c.t0 && t < c.t1);
      if (c) E.toast(g, c.text, clamp(Math.min((t - c.t0) / 0.25, (c.t1 - t) / 0.25)));
      E.vignette(g);
    },
    texts(t) {
      g.font = TITLE;
      const out = shown(t).map(x => { const w = g.measureText(x.text).width; return { id: x.id, text: x.text, x0: W / 2 - w / 2, y0: H / 2 - 60, x1: W / 2 + w / 2, y1: H / 2 + 60 }; });
      if (t > 6.0) out.push({ id: 'num', text: '42%', x0: W / 2 - 200, y0: 750, x1: W / 2 + 200, y1: 890 });
      return out;
    },
  };
}
