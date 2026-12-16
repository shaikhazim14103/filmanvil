// Text check: node core/render/textcheck.mjs <demo> [--step 0.1] [--contrast 2.5] [--safe 0.03] [--q 'k=v'] [--size 1920x1080]
// Finds text that is hard to read, in films with window.TEXTS(t) (the contract is in the header of readcheck.mjs, which checks how long text stays):
//   OVERLAP   two texts cover each other by a fifth of the smaller one or more     OUT    text is cut by the edge of the frame
// and, as notes to look at (they don't fail the check):
//   CONTRAST  the letters and what is behind them are too alike (ratio below --contrast; measured from the finished picture, so it also works on canvas and WebGL.
//             Over photos and maps it is only a hint)
//   EDGE      text is closer to the edge than --safe of the frame
// Text meant to lie over other text can carry over: true in TEXTS; pass: true (text the camera only passes) is not checked at all.
// Exit code: 0 no problems, 1 OVERLAP or OUT found, 2 could not check (no TEXTS, or it never returned text): not a pass.
import { openDemo, closeServer, requireDemo, takeSize } from './page.mjs';
const args = process.argv.slice(2), { w: W, h: H } = takeSize(args), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const dir = args[0]; requireDemo(dir); const STEP = +opt('--step', .1), LOW = +opt('--contrast', 2.5), SAFE = +opt('--safe', .03);
if (![STEP, LOW, SAFE].every(Number.isFinite) || STEP <= 0) { console.error('bad option value'); process.exit(2); }
const { browser, page } = await openDemo(dir, { w: W, h: H, q: opt('--q', '') });
const seen = await page.evaluate(async ({ STEP, W, H, SAFE }) => {
  if (typeof window.TEXTS !== 'function') return null; const texts = {}, over = {};
  for (let t = 0; t < window.DUR; t += STEP) {
    await window.render(t); const L = (window.TEXTS(t) || []).filter(b => !b.pass), area = b => Math.max(0, b.x1 - b.x0) * Math.max(0, b.y1 - b.y0);
    for (const b of L) { const k = b.id + '\u0000' + b.text, s = texts[k] ??= { id: String(b.id), text: b.text, t0: t, t1: t, best: -1, edge: 1e9 }; s.t1 = t; const inside = Math.min(b.x0, b.y0, W - b.x1, H - b.y1); if (inside > s.best || s.best < 0) s.best = inside; if (inside >= 0) s.edge = Math.min(s.edge, Math.min(b.x0 / W, (W - b.x1) / W, b.y0 / H, (H - b.y1) / H)); }
    L.forEach((a, i) => L.slice(i + 1).forEach(b => { if (a.over || b.over) return; const c = Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0)), m = Math.min(area(a), area(b)), k = a.id + '|' + b.id; if (m > 0 && c / m >= .2) { const o = over[k] ??= { t0: t, t1: t, share: 0, a: a.text, b: b.text }; o.t1 = t; o.share = Math.max(o.share, c / m); } }));
  }
  return { texts: Object.values(texts), over: Object.values(over) };
}, { STEP, W, H, SAFE });
if (!seen || !seen.texts.length) { console.error('textcheck: NOT CHECKED: ' + (seen ? 'window.TEXTS(t) never returned any text.' : 'the page has no window.TEXTS(t) (see the header of core/render/readcheck.mjs).') + ' This is not a pass.'); await browser.close(); closeServer(); process.exit(2); }
// (some films draw while they answer TEXTS, so the picture is drawn once more after asking)
// contrast: split the pixels of the text's box into two groups, dark and light (Otsu), and compare them by the WCAG ratio. Read at two moments, the better one counts.
const lab = await browser.newPage(); const show = s => JSON.stringify(s.length > 34 ? s.slice(0, 33) + '…' : s), out = [];
for (const s of seen.texts) {
  let best = 0, at = s.t0; if (s.best < 0) { out.push(`OUT       ${s.t0.toFixed(1)}s  ${show(s.text)} is never fully inside the frame (${Math.round(-s.best)} px over the edge)`); continue; }
  for (const k of [.45, .7]) {
    const t = s.t0 + (s.t1 - s.t0) * k, b = await page.evaluate(async ({ t, id, text }) => { await window.render(t); const b = (window.TEXTS(t) || []).find(b => String(b.id) === id && b.text === text); await window.render(t); return b && { x0: b.x0, y0: b.y0, x1: b.x1, y1: b.y1 }; }, { t, id: s.id, text: s.text }); if (!b) continue;
    const x = Math.max(0, Math.floor(b.x0)), y = Math.max(0, Math.floor(b.y0)), w = Math.min(W, Math.ceil(b.x1)) - x, h = Math.min(H, Math.ceil(b.y1)) - y; if (w < 4 || h < 4) continue;
    const png = (await page.screenshot({ timeout: 120000 })).toString('base64');
    const r = await lab.evaluate(async ({ src, x, y, w, h }) => {
      const i = new Image(); i.src = 'data:image/png;base64,' + src; await i.decode(); const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.drawImage(i, -x, -y); const d = g.getImageData(0, 0, c.width, c.height).data, f = v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, n = new Float64Array(256), v = new Float64Array(256); let N = 0, S = 0;
      for (let j = 0; j < d.length; j += 4) { const l = .2126 * f(d[j]) + .7152 * f(d[j + 1]) + .0722 * f(d[j + 2]), q = Math.min(255, Math.round(255 * l ** (1 / 2.2))); n[q]++; v[q] += l; N++; S += q; }
      let w0 = 0, s0 = 0, top = -1, cut = 0; for (let q = 0; q < 255; q++) { w0 += n[q]; s0 += q * n[q]; if (!w0 || w0 === N) continue; const z = w0 * (N - w0) * (s0 / w0 - (S - s0) / (N - w0)) ** 2; if (z > top) { top = z; cut = q; } }
      // the soft pixels at the letters' edges lie between the two colours: each group keeps only its outer 60%
      const part = (from, to, by) => { let all = 0, k = 0, l = 0; for (let q = from; q !== to; q += by) all += n[q]; for (let q = from; q !== to && k < all * .6; q += by) { k += n[q]; l += v[q]; } return k ? l / k : null; };
      const dark = part(0, cut + 1, 1), light = part(255, cut, -1); return dark != null && light != null ? (light + .05) / (dark + .05) : 1;
    }, { src: png, x, y, w, h });
    if (r > best) { best = r; at = t; }
  }
  if (best && best < LOW) out.push(`CONTRAST  ${at.toFixed(1)}s  ${show(s.text)} ratio ${best.toFixed(1)}, needs ${LOW}`); if (s.edge < SAFE) out.push(`EDGE      ${s.t0.toFixed(1)}s  ${show(s.text)} comes within ${(s.edge * 100).toFixed(1)}% of the edge`);
}
for (const o of seen.over) if (o.t1 - o.t0 >= STEP * 1.5) out.push(`OVERLAP   ${o.t0.toFixed(1)}–${o.t1.toFixed(1)}s  ${show(o.a)} and ${show(o.b)} (${Math.round(o.share * 100)}%)`);
await browser.close(); closeServer(); out.forEach(l => console.log(l)); const bad = out.filter(l => /^O/.test(l)).length;
console.log(`${seen.texts.length} texts checked, ${bad} problem${bad === 1 ? '' : 's'}, ${out.length - bad} to look at`); process.exit(bad ? 1 : 0);
