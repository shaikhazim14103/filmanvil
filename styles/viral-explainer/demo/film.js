// film.js — Viral Explainer demo: "Signal Cut" (undersea cables).
// Self-contained Canvas 2D, vertical 1080x1920, deterministic: same t -> same frame.
// setup() bakes the dark relief map once; draw(t) composites push-in map + hotspots + kinetic
// captions + evidence cards + credit banner + logo bug + grain. subtitles:false (captions ARE the subs).

const ACCENT = '#ff3b30';     // alarm red — hotspots, credit slab, the one word that matters
const HILITE = '#ffd21e';     // evidence highlight yellow
const INK = '#f4f6f8';        // near-white type
const COND = 1.0;             // Barlow Condensed is already narrow; no extra squeeze

// ---- deterministic value noise -------------------------------------------------
const hash = (x, y) => { let h = x * 374761393 + y * 668265263; h = (h ^ (h >> 13)) * 1274126177; return ((h ^ (h >> 16)) >>> 0) / 4294967295; };
const smooth = t => t * t * (3 - 2 * t);
function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  const u = smooth(xf), v = smooth(yf);
  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
}
const fbm = (x, y) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < 5; i++) { s += a * noise(x * f, y * f); f *= 2; a *= 0.5; } return s; };

// ---- small 2D helpers ----------------------------------------------------------
function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function condText(g, text, x, y, px, weight, fill, { stroke, sc = COND, align = 'left' } = {}) {
  g.save(); g.translate(x, y); g.scale(sc, 1);
  g.font = `${weight} ${px}px BC, "Arial Narrow", sans-serif`;
  g.textAlign = align; g.textBaseline = 'alphabetic';
  if (stroke) { g.lineJoin = 'round'; g.lineWidth = px * 0.12; g.strokeStyle = stroke; g.strokeText(text, 0, 0); }
  g.fillStyle = fill; g.fillText(text, 0, 0);
  g.restore();
}
function condWidth(g, text, px, weight, sc = COND) { g.font = `${weight} ${px}px BC,"Arial Narrow",sans-serif`; return g.measureText(text).width * sc; }

export async function setup({ canvas, W, H }) {
  const g = canvas.getContext('2d');

  // ---- bake the dark relief map once (ground, graticule, landmasses, cables) ----
  const base = document.createElement('canvas'); base.width = W; base.height = H;
  const b = base.getContext('2d');

  // ocean ground
  const og = b.createLinearGradient(0, 0, 0, H);
  og.addColorStop(0, '#0a131d'); og.addColorStop(0.5, '#070d15'); og.addColorStop(1, '#05080e');
  b.fillStyle = og; b.fillRect(0, 0, W, H);

  // graticule
  b.strokeStyle = 'rgba(120,150,180,0.06)'; b.lineWidth = 1;
  for (let x = 0; x <= W; x += 108) { b.beginPath(); b.moveTo(x, 0); b.lineTo(x, H); b.stroke(); }
  for (let y = 0; y <= H; y += 108) { b.beginPath(); b.moveTo(0, y); b.lineTo(W, y); b.stroke(); }

  // landmasses: irregular blobs (continents). Each: centre, radius, lobes.
  const lands = [
    { cx: W * 0.30, cy: H * 0.40, r: 440, k: 0.42, seed: 3 },
    { cx: W * 0.86, cy: H * 0.30, r: 300, k: 0.5, seed: 11 },
    { cx: W * 0.74, cy: H * 0.74, r: 360, k: 0.46, seed: 19 },
    { cx: W * 0.08, cy: H * 0.86, r: 240, k: 0.5, seed: 27 },
  ];
  const landPath = (ctx, L) => {
    ctx.beginPath();
    for (let a = 0; a <= Math.PI * 2 + 0.001; a += 0.12) {
      const n = fbm(Math.cos(a) * 1.6 + L.seed, Math.sin(a) * 1.6 + L.seed);
      const rr2 = L.r * (1 - L.k + L.k * 2 * n);
      const x = L.cx + Math.cos(a) * rr2, y = L.cy + Math.sin(a) * rr2 * 1.05;
      a === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.closePath();
  };

  for (const L of lands) {
    // coastline glow
    b.save(); landPath(b, L); b.shadowColor = 'rgba(90,150,200,0.5)'; b.shadowBlur = 26;
    b.strokeStyle = 'rgba(120,180,220,0.5)'; b.lineWidth = 2.4; b.stroke(); b.restore();
    // land fill + relief
    b.save(); landPath(b, L); b.clip();
    const lg = b.createLinearGradient(0, L.cy - L.r, 0, L.cy + L.r);
    lg.addColorStop(0, '#1b232c'); lg.addColorStop(1, '#10161d');
    b.fillStyle = lg; b.fillRect(L.cx - L.r * 2, L.cy - L.r * 2, L.r * 4, L.r * 4);
    // ridge shading via fbm
    const step = 7;
    for (let y = L.cy - L.r * 1.6; y < L.cy + L.r * 1.6; y += step) {
      for (let x = L.cx - L.r * 1.6; x < L.cx + L.r * 1.6; x += step) {
        const n = fbm(x * 0.012 + L.seed, y * 0.012 + L.seed);
        const sh = (fbm(x * 0.012 + L.seed, (y - step) * 0.012 + L.seed) - n); // slope -> light
        const l = Math.max(0, Math.min(1, 0.5 + sh * 8));
        b.fillStyle = `rgba(${36 + l * 120},${50 + l * 130},${60 + l * 140},${0.2 + n * 0.16})`;
        b.fillRect(x, y, step, step);
      }
    }
    b.restore();
  }

  // undersea cables: bezier arcs between coastal anchor points, thin cyan dashed with faint glow
  const anchors = [[W * 0.30, H * 0.40], [W * 0.86, H * 0.30], [W * 0.74, H * 0.74], [W * 0.08, H * 0.86]];
  const cables = [[0, 1], [0, 2], [0, 3], [1, 2], [2, 3]];
  for (const [i, j] of cables) {
    const [x0, y0] = anchors[i], [x1, y1] = anchors[j];
    const mx = (x0 + x1) / 2 + (y1 - y0) * 0.22, my = (y0 + y1) / 2 - (x1 - x0) * 0.22;
    b.save(); b.setLineDash([7, 9]); b.lineCap = 'round';
    b.shadowColor = 'rgba(80,200,230,0.35)'; b.shadowBlur = 10;
    b.strokeStyle = 'rgba(120,215,235,0.55)'; b.lineWidth = 2;
    b.beginPath(); b.moveTo(x0, y0); b.quadraticCurveTo(mx, my, x1, y1); b.stroke(); b.restore();
  }

  // the cut site + secondary hotspots (positions only; drawn pulsing per-frame)
  const hotspots = [
    { x: W * 0.52, y: H * 0.355, main: true },   // the cut, on the 0-1 cable
    { x: W * 0.80, y: H * 0.52, main: false },
    { x: W * 0.40, y: H * 0.64, main: false },
  ];

  // ---- demo content -------------------------------------------------------------
  // Kinetic caption lines: each {t0, words:[...], hot:index-of-accent-word}
  const caps = [
    { t0: 0.5, line: 'CUT ONE CABLE', hot: 1 },
    { t0: 2.0, line: 'AND A COUNTRY GOES DARK', hot: 4 },
    { t0: 5.2, line: 'NINETY-NINE PERCENT OF THE', hot: -1 },
    { t0: 6.6, line: "WORLD'S DATA RUNS UNDER THE SEA", hot: 5 },
    { t0: 10.2, line: 'A FEW HUNDRED CABLES', hot: -1 },
    { t0: 11.6, line: 'HOLD THE WHOLE INTERNET UP', hot: 4 },
    { t0: 15.0, line: 'SO WHEN AN ANCHOR DRAGS', hot: 3 },
    { t0: 16.4, line: 'MILLIONS LOSE SIGNAL AT ONCE', hot: 1 },
    { t0: 21.0, line: 'THERE IS NO CLOUD', hot: 3 },
    { t0: 22.4, line: 'ONLY SOMEONE ELSE’S WIRE', hot: 3 },
  ];
  // Evidence cards: {t0,t1, kicker, head, hi:[word idxs], src}
  const cards = [
    { t0: 9.2, t1: 14.6, kicker: 'REUTERS', head: 'Three undersea cables in the Red Sea damaged, disrupting networks', hi: [0, 1, 2], src: 'Reuters · Mar 2024' },
    { t0: 16.0, t1: 20.6, kicker: 'AP', head: 'Tonga cut off from the world after volcano severs sole cable', hi: [3, 4, 5], src: 'AP · Jan 2022' },
  ];

  const DUR = 29.5;
  const ENDCARD = 27.0;   // sign-off holds to DUR

  // ---- per-frame pieces ---------------------------------------------------------
  function drawMap(t) {
    const k = Math.min(1, t / DUR);
    const sc = 1.02 + 0.07 * smooth(k);           // slow push-in
    g.save(); g.translate(W / 2, H * 0.44); g.scale(sc, sc); g.translate(-W / 2, -H * 0.44);
    g.drawImage(base, 0, 0);
    // hotspots pulse
    for (const h of hotspots) {
      const ph = h.main ? (0.5 + 0.5 * Math.sin(t * 4.5)) : (0.4 + 0.4 * Math.sin(t * 3 + h.x));
      const rad = (h.main ? 10 : 6) + (h.main ? 10 : 6) * ph;
      const grad = g.createRadialGradient(h.x, h.y, 0, h.x, h.y, rad * 4);
      grad.addColorStop(0, `rgba(255,70,55,${0.55 * (0.5 + ph / 2)})`); grad.addColorStop(1, 'rgba(255,70,55,0)');
      g.fillStyle = grad; g.beginPath(); g.arc(h.x, h.y, rad * 4, 0, 7); g.fill();
      g.fillStyle = ACCENT; g.beginPath(); g.arc(h.x, h.y, h.main ? 5 : 3, 0, 7); g.fill();
      if (h.main) {   // fracture ticks
        g.strokeStyle = ACCENT; g.lineWidth = 2;
        for (let a = 0; a < 6; a++) { const an = a * 1.05 + 0.3; g.beginPath(); g.moveTo(h.x, h.y); g.lineTo(h.x + Math.cos(an) * (10 + 8 * ph), h.y + Math.sin(an) * (10 + 8 * ph)); g.stroke(); }
      }
    }
    g.restore();
  }

  function drawVignetteGrain(t) {
    // vignette
    const vg = g.createRadialGradient(W / 2, H * 0.46, H * 0.25, W / 2, H * 0.5, H * 0.72);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.55)');
    g.fillStyle = vg; g.fillRect(0, 0, W, H);
    // grain (sparse, time-varying but deterministic)
    const fr = Math.floor(t * 24); g.save(); g.globalAlpha = 0.05;
    for (let i = 0; i < 1400; i++) { const x = (hash(i, fr) * W) | 0, y = (hash(i + 7, fr) * H) | 0; g.fillStyle = hash(i, fr + 1) > 0.5 ? '#fff' : '#000'; g.fillRect(x, y, 2, 2); }
    g.restore();
  }

  function activeCaps(t) {
    // show the most recent 2 caption lines whose t0 <= t, within a 4.2s window
    return caps.filter(c => t >= c.t0 && t < c.t0 + 4.2).slice(-2);
  }
  function drawCaptions(t) {
    const shown = activeCaps(t);
    let y = H * 0.14;
    const maxW = W - 90, weight = 900;
    for (const c of shown) {
      let px = 98;
      const lineW = p => condWidth(g, c.line, p, weight);
      if (lineW(px) > maxW) px = Math.max(60, px * maxW / lineW(px));   // auto-fit to frame width
      const wgap = condWidth(g, ' ', px, weight);
      const words = c.line.split(' ');
      // reveal one word at a time (~0.14 s each); unrevealed words draw nothing (no stroke blob)
      const rev = Math.min(words.length, 1 + Math.floor((t - c.t0) / 0.14));
      let totalW = 0; for (let i = 0; i < words.length; i++) totalW += condWidth(g, words[i], px, weight) + wgap;
      let x = W / 2 - totalW / 2;
      for (let i = 0; i < words.length; i++) {
        const w = condWidth(g, words[i], px, weight);
        if (i >= rev) { x += w + wgap; continue; }
        const pop = Math.min(1, (t - c.t0 - i * 0.14) / 0.12);   // quick fade-in per word
        g.save(); g.globalAlpha = pop;
        if (i === c.hot) { g.fillStyle = ACCENT; rr(g, x - 8, y - px * 0.78, w + 16, px * 0.96, 8); g.fill(); }
        condText(g, words[i], x, y, px, weight, i === c.hot ? '#fff' : INK, { stroke: 'rgba(0,0,0,0.85)' });
        g.restore();
        x += w + wgap;
      }
      y += px * 1.12;
    }
  }

  function drawCard(t) {
    const card = cards.find(c => t >= c.t0 && t < c.t1); if (!card) return;
    const inA = Math.min(1, (t - card.t0) / 0.45), outA = Math.min(1, (card.t1 - t) / 0.4);
    const a = Math.min(inA, outA), slide = (1 - smooth(inA)) * 90;
    const cw = 760, ch = 430, cx = W / 2 - cw / 2, cy = H * 0.52 + slide;
    g.save(); g.globalAlpha = a; g.translate(cx + cw / 2, cy + ch / 2); g.rotate(-0.02); g.translate(-(cx + cw / 2), -(cy + ch / 2));
    // shadow + paper
    g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = 40; g.shadowOffsetY = 18;
    g.fillStyle = '#f7f5f0'; rr(g, cx, cy, cw, ch, 14); g.fill(); g.shadowColor = 'transparent';
    // kicker tab
    g.fillStyle = ACCENT; rr(g, cx + 28, cy + 26, 150, 44, 6); g.fill();
    g.font = '700 26px Barlow, sans-serif'; g.fillStyle = '#fff'; g.textAlign = 'left'; g.textBaseline = 'middle';
    g.fillText(card.kicker, cx + 42, cy + 49);
    // image box
    const ix = cx + 28, iy = cy + 90, iw = cw - 56, ih = 150;
    const ig = g.createLinearGradient(ix, iy, ix, iy + ih); ig.addColorStop(0, '#20303c'); ig.addColorStop(1, '#0e1820');
    g.fillStyle = ig; rr(g, ix, iy, iw, ih, 8); g.fill();
    g.save(); rr(g, ix, iy, iw, ih, 8); g.clip();
    g.strokeStyle = 'rgba(120,215,235,0.5)'; g.setLineDash([6, 8]); g.lineWidth = 2;
    g.beginPath(); g.moveTo(ix, iy + ih * 0.7); g.quadraticCurveTo(ix + iw * 0.5, iy + ih * 0.2, ix + iw, iy + ih * 0.8); g.stroke();
    g.fillStyle = ACCENT; g.beginPath(); g.arc(ix + iw * 0.52, iy + ih * 0.44, 6, 0, 7); g.fill(); g.restore();
    // headline, wrapped, with yellow highlight on hi words
    g.textBaseline = 'alphabetic';
    const words = card.head.split(' '); const hpx = 34; g.font = `700 ${hpx}px Barlow, sans-serif`;
    let lx = cx + 30, ly = cy + 300; const maxx = cx + cw - 30; let idx = 0;
    const lineH = 42;
    const draw = () => { };
    let line = []; let lineWidth = 0;
    const flush = () => {
      let xx = lx;
      for (const wd of line) {
        const ww = g.measureText(wd.t + ' ').width;
        if (wd.hi) { g.fillStyle = HILITE; g.fillRect(xx - 2, ly - hpx + 6, g.measureText(wd.t).width + 6, hpx + 2); }
        g.fillStyle = '#15181c'; g.fillText(wd.t, xx, ly); xx += ww;
      }
      line = []; lineWidth = 0; ly += lineH;
    };
    for (let i = 0; i < words.length; i++) {
      const wd = words[i], ww = g.measureText(wd + ' ').width;
      if (lineWidth + ww > (maxx - lx) && line.length) flush();
      line.push({ t: wd, hi: card.hi.includes(i) }); lineWidth += ww;
    }
    if (line.length) flush();
    // source
    g.font = '500 24px Barlow, sans-serif'; g.fillStyle = '#6a6f77'; g.fillText(card.src, cx + 30, cy + ch - 26);
    g.restore();
  }

  function drawCreditLogo(t) {
    // credit lower-third slab
    const cy = H * 0.86;
    g.save();
    g.fillStyle = ACCENT; g.translate(W / 2, cy); g.rotate(-0.012); g.translate(-W / 2, -cy);
    rr(g, W * 0.06, cy - 34, 470, 70, 6); g.fill();
    condText(g, 'BY — THE SIGNAL DESK', W * 0.06 + 26, cy + 14, 44, 800, '#fff', { sc: 0.9 });
    g.restore();
    // logo bug top-right
    g.save();
    g.fillStyle = 'rgba(10,16,22,0.72)'; rr(g, W - 236, 40, 196, 76, 14); g.fill();
    g.strokeStyle = ACCENT; g.lineWidth = 3; rr(g, W - 236, 40, 196, 76, 14); g.stroke();
    g.fillStyle = ACCENT; g.beginPath(); g.arc(W - 200, 78, 16, 0, 7); g.fill();
    g.fillStyle = '#0a1016'; g.beginPath(); g.arc(W - 200, 78, 7, 0, 7); g.fill();
    condText(g, 'SIGNAL', W - 170, 90, 40, 800, INK, { sc: 0.92 });
    g.restore();
  }

  function drawProgress(t) {
    const p = Math.min(1, t / DUR);
    g.fillStyle = 'rgba(255,255,255,0.14)'; g.fillRect(0, H - 10, W, 10);
    g.fillStyle = ACCENT; g.fillRect(0, H - 10, W * p, 10);
  }

  // library demo sign-off (this card belongs to the library demo only; a user's film carries none)
  function drawEndCard(t) {
    if (t < ENDCARD) return;
    const a = Math.min(1, (t - ENDCARD) / 0.5), cx = W / 2, cy = H * 0.44;
    g.save();
    g.globalAlpha = a; g.fillStyle = '#06090e'; g.fillRect(0, 0, W, H);
    // logo lockup, centred: red puck + SIGNAL
    const word = 'SIGNAL', wpx = 90; const ww = condWidth(g, word, wpx, 900);
    const lock = 60 + ww, lx = cx - lock / 2;
    g.fillStyle = ACCENT; g.beginPath(); g.arc(lx + 22, cy, 24, 0, 7); g.fill();
    g.fillStyle = '#06090e'; g.beginPath(); g.arc(lx + 22, cy, 10, 0, 7); g.fill();
    condText(g, word, lx + 60, cy + 30, wpx, 900, INK);
    // rule + sign-off
    g.strokeStyle = 'rgba(255,255,255,0.18)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(W * 0.24, cy + 92); g.lineTo(W * 0.76, cy + 92); g.stroke();
    g.font = '500 36px Barlow, sans-serif'; g.fillStyle = 'rgba(240,242,245,0.82)';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('LemoLab × Claude Opus 5.5', cx, cy + 142);
    g.restore();
  }

  return {
    subtitles: false,
    draw(t) {
      g.clearRect(0, 0, W, H);
      drawMap(t);
      drawVignetteGrain(t);
      drawCard(t);
      drawCaptions(t);
      drawCreditLogo(t);
      drawProgress(t);
      drawEndCard(t);
    },
    // on-screen text boxes for readcheck (the kinetic caption lines)
    texts(t) {
      const out = [];
      let y = H * 0.14; const maxW = W - 90, weight = 900;
      for (const c of activeCaps(t)) {
        let px = 98; const w0 = condWidth(g, c.line, px, weight);
        if (w0 > maxW) px = Math.max(60, px * maxW / w0);
        const w = condWidth(g, c.line, px, weight);
        out.push({ id: 'cap-' + c.t0, text: c.line, x0: W / 2 - w / 2, y0: y - px * 0.8, x1: W / 2 + w / 2, y1: y + px * 0.2 });
        y += px * 1.12;
      }
      return out;
    },
  };
}
