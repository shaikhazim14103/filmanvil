// film.js: Watercolor Brush starter. Washes bloom in on paper, a horizon is brushed across, a tree paints itself
// stroke by stroke, a handwritten field note arrives on a leader line.
// engine.js is a classic script: mk, drawS, drawList, sprite, qcurve, polar, clump, withSeed, rnd, seg, ss, eo, lerp, rgba, PAPER, INK, INK2 are globals.
// Replace the subject with your treatment; keep STYLE.md's rules (paper shows through, washes before line, colour stays transparent).

// Layered wash: the same polygon filled a few times with a jittered edge, so the rim pools darker (STYLE.md §2)
function washPoly(c, pts, fill, a, passes = 3, jit = 5) {
  for (let p = 0; p < passes; p++) {
    c.beginPath(); pts.forEach(([x, y], i) => { const yy = y + (i % 3 === 0 ? rnd(-jit, jit) : 0); i ? c.lineTo(x, yy) : c.moveTo(x, yy); });
    c.closePath(); c.globalAlpha = a / passes * 1.6; c.fillStyle = fill; c.fill();
  }
  c.globalAlpha = 1;
}

// A broadleaf tree in local coordinates (root at 0,0, up is negative y): trunk, a few limbs, leaf clumps at their ends
function tree(sc) {
  const S = [];
  S.push(mk(qcurve(0, 0, 10 * sc, -300 * sc, 14 * sc, 16), 30 * sc, '#5b4636', { prof: 'trunk', nb: 6 }));
  const ends = [];
  for (const [y, ang, len] of [[-170, -2.3, 150], [-200, -0.9, 170], [-245, -1.9, 130], [-270, -1.2, 140], [-300, -1.6, 110]]) {
    const pts = polar(4 * sc, y * sc, ang, len * sc, rnd(-14, 14) * sc, 10);
    S.push(mk(pts, 11 * sc, '#5b4636', { prof: 'tip', nb: 3 })); ends.push(pts[pts.length - 1]);
  }
  for (const [x, y] of ends) clump(S, x, y - 20 * sc, 80 * sc, 34, ['#6f7f3e', '#8f9a4f', '#55633a', '#a3a65c'], { sx: 1.25, sy: 0.8, l0: 16 * sc, l1: 34 * sc, w0: 7 * sc, w1: 13 * sc });
  clump(S, 0, -330 * sc, 120 * sc, 46, ['#6f7f3e', '#8f9a4f', '#55633a'], { sx: 1.3, sy: 0.75, l0: 18 * sc, l1: 36 * sc, w0: 8 * sc, w1: 14 * sc });
  return { S };
}

export async function setup({ canvas, tl, W, H }) {
  const ctx = canvas.getContext('2d');
  const paper = new Image(); paper.src = 'paper.jpg'; await paper.decode();

  // Washes are painted once into their own canvases, then bloom in over the paper
  const layer = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
  const sky = layer(), hills = layer(), field = layer();
  withSeed(11, () => {
    const g = sky.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 640); gr.addColorStop(0, '#8fa9bf'); gr.addColorStop(1, '#e9dcc4');
    washPoly(g, [[0, 0], [W, 0], [W, 700], [0, 700]], gr, 0.55, 4, 4);
    const h = hills.getContext('2d'), pts = [];
    for (let x = 0; x <= W; x += 16) pts.push([x, 640 - 70 * Math.sin(x / 380 + 0.6) - 30 * Math.sin(x / 140)]);
    washPoly(h, [...pts, [W, 820], [0, 820]], '#8d9a7a', 0.5, 3, 6);
    const f = field.getContext('2d');
    washPoly(f, [[0, 780], [W, 760], [W, H], [0, H]], '#c9b27a', 0.45, 3, 8);
  });
  const horizon = withSeed(2, () => mk(qcurve(80, 772, 1840, 762, -4, 40), 5, INK2, { prof: 'even', nb: 5, a: 0.85, rough: 0.3 }));
  const T = withSeed(3, () => tree(1.0)); T.spr = sprite(T.S);
  const TX = 1240, TY = 800;

  const titles = tl.titles || [];
  const shown = t => titles.filter(x => t >= x.t0 && t < x.t1);
  const TITLE = '500 84px "Cormorant Garamond"', NOTE = '600 40px Caveat', NOTE_TXT = 'one oak, left of the path';
  const fade = (t, a, b) => ss(seg(t, a, a + 0.6)) * (1 - ss(seg(t, b - 0.5, b)));

  return {
    subFont: 'italic 500 46px "Cormorant Garamond", serif',
    draw(t) {
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.drawImage(paper, 0, 0);
      ctx.globalAlpha = ss(seg(t, 0.0, 1.6)); ctx.drawImage(sky, 0, 0);
      ctx.globalAlpha = ss(seg(t, 0.6, 2.2)); ctx.drawImage(hills, 0, 0);
      ctx.globalAlpha = ss(seg(t, 1.0, 2.6)); ctx.drawImage(field, 0, 0);
      ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = 0.7; ctx.drawImage(paper, 0, 0);   // paper grain shows through the washes
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
      drawS(ctx, horizon, seg(t, 1.2, 2.6));                                // the horizon brushed across
      const p = seg(t, 2.4, 6.5), sway = 0.006 * Math.sin(t * 1.15);
      ctx.setTransform(1, 0, sway, 1, TX, TY);                              // the tree paints itself, then sways as a sprite
      if (p < 1) drawList(ctx, T.S, p); else ctx.drawImage(T.spr.cv, T.spr.x0, T.spr.y0);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      // title in the sky
      ctx.font = TITLE; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      for (const x of shown(t)) { ctx.fillStyle = rgba(INK, 0.9 * fade(t, x.t0, x.t1)); ctx.fillText(x.text, 120, 230); }
      // a field note: leader line drawn out, then the handwriting wipes on
      const a = fade(t, 6.8, tl.dur);
      if (a > 0) {
        const lp = seg(t, 6.8, 7.4), pts = qcurve(860, 420, TX - 120, TY - 330, 30, 16), m = Math.max(1, Math.round(16 * lp));
        ctx.beginPath(); for (let i = 0; i <= m; i++) i ? ctx.lineTo(pts[i][0], pts[i][1]) : ctx.moveTo(pts[i][0], pts[i][1]);
        ctx.strokeStyle = rgba(INK, 0.75 * a); ctx.lineWidth = 1.6; ctx.lineCap = 'round'; ctx.stroke();
        ctx.save(); ctx.font = NOTE; ctx.textBaseline = 'middle'; const w = ctx.measureText(NOTE_TXT).width;
        ctx.beginPath(); ctx.rect(480, 360, (w + 20) * eo(seg(t, 7.1, 8.1)), 80); ctx.clip();
        ctx.fillStyle = rgba(INK, 0.9 * a); ctx.fillText(NOTE_TXT, 490, 400); ctx.restore();
      }
    },
    texts(t) {
      const out = [];
      ctx.font = TITLE;
      for (const x of shown(t)) out.push({ id: x.id, text: x.text, x0: 120, y0: 160, x1: 120 + ctx.measureText(x.text).width, y1: 250 });
      ctx.font = NOTE;
      if (t >= 8.1 && t < tl.dur - 0.5) out.push({ id: 'note', text: NOTE_TXT, x0: 490, y0: 375, x1: 490 + ctx.measureText(NOTE_TXT).width, y1: 425 });
      return out;
    },
  };
}
