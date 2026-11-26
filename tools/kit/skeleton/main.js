// The page contract (core/README.md): window.READY, render(t), DUR, EV, TEXTS.
// Timing lives in timeline.json, the picture in film.js. You rarely need to edit this file.
import { setup } from './film.js';

const W = 1920, H = 1080;
const Q = new URLSearchParams(location.search);
const get = async (u, d) => { try { const r = await fetch(u); return r.ok ? await r.json() : d; } catch { return d; } };

const tl = await get('timeline.json', null);
if (!tl || !(tl.dur > 0)) throw new Error('timeline.json is missing, invalid, or has no "dur"');
const dur = await get('voices/dur.json', {});   // written by the voice step; before that, speech length is estimated

// Subtitle cues: one per voice line, held max(1.8 s, speech + 0.6 s). tools/kit.py cues uses the same rule for the .srt.
const words = s => s.trim().split(/\s+/).length, cjk = s => (s.match(/[　-鿿가-힯]/g) || []).length;
const est = s => cjk(s) ? cjk(s) / 4.5 : words(s) / 2.6;
const CUES = (tl.vo || []).map(v => ({ id: v.id, t0: v.t, t1: +(v.t + Math.max(1.8, (dur[v.id] ?? est(v.text)) + 0.6)).toFixed(3), text: v.sub ?? v.text }));

// Load every @font-face in fonts/fonts.css before the first frame (fonts that aren't used yet aren't loaded otherwise)
await Promise.all([...document.fonts].map(f => f.load().catch(() => console.warn('font failed: ' + f.family))));

const ov = document.getElementById('ov'), og = ov.getContext('2d');   // 2D overlay above the picture, cleared every frame (titles, subtitles)
const film = await setup({ canvas: document.getElementById('c'), overlay: og, tl, cues: CUES, W, H, Q });
const SUBS = !Q.has('nosub') && film.subtitles !== false;   // film.js returns subtitles: false when it draws its own

// Default subtitle: bottom centre, light text on a soft dark plate. Restyle it in film.js (subtitles: false + your own drawing) to match the style.
function drawSub(t) {
  const c = CUES.find(c => t >= c.t0 && t < c.t1); if (!c) return;
  const a = Math.min(1, (t - c.t0) / 0.15, (c.t1 - t) / 0.15);
  og.save(); og.globalAlpha = a; og.font = film.subFont || '500 42px system-ui, sans-serif';
  og.textAlign = 'center'; og.textBaseline = 'middle';
  const w = og.measureText(c.text).width, y = H - 96;
  og.fillStyle = 'rgba(0,0,0,.45)'; og.beginPath(); og.roundRect(W / 2 - w / 2 - 28, y - 34, w + 56, 68, 14); og.fill();
  og.fillStyle = '#f2f2f2'; og.fillText(c.text, W / 2, y); og.restore();
}

window.DUR = tl.dur;
window.EV = [...(tl.sfx || []), ...(tl.vo || []).map(v => ({ t: v.t, type: 'vo', id: v.id }))].sort((a, b) => a.t - b.t);
window.CUES = CUES;
window.TEXTS = t => (film.texts ? film.texts(t) : []);   // on-screen text for readcheck; subtitles are checked by the .srt instead
window.render = t => { og.clearRect(0, 0, W, H); film.draw(t); if (SUBS) drawSub(t); };
window.render(0);
window.READY = true;
