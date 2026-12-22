// Page contract (core/README.md): window.READY, render(t), DUR, EV, TEXTS, CUES.
// Vertical 1080x1920. Timing lives in timeline.json; the picture + all on-screen type live in film.js.
import { setup } from './film.js';

const c = document.getElementById('c'), ov = document.getElementById('ov');
const W = c.width, H = c.height;
const Q = new URLSearchParams(location.search);
const get = async (u, d) => { try { const r = await fetch(u); return r.ok ? await r.json() : d; } catch { return d; } };

const tl = await get('timeline.json', null);
if (!tl || !(tl.dur > 0)) throw new Error('timeline.json is missing, invalid, or has no "dur"');
const dur = await get('voices/dur.json', {});   // written by the voice step; estimated before that

// Subtitle cues: one per voice line, held max(1.8 s, speech + 0.6 s).
const words = s => s.trim().split(/\s+/).length, cjk = s => (s.match(/[　-鿿가-힯]/g) || []).length;
const est = s => cjk(s) ? cjk(s) / 4.5 : words(s) / 2.6;
const CUES = (tl.vo || []).map(v => ({ id: v.id, t0: v.t, t1: +(v.t + Math.max(1.8, (dur[v.id] ?? est(v.text)) + 0.6)).toFixed(3), text: v.sub ?? v.text }));

// Load every @font-face declared (fonts.css), if present, before the first frame.
try { await Promise.all([...document.fonts].map(f => f.load().catch(() => console.warn('font failed: ' + f.family)))); } catch {}

const og = ov.getContext('2d');
const film = await setup({ canvas: c, overlay: og, tl, cues: CUES, W, H, Q });

window.DUR = tl.dur;
window.EV = [...(tl.sfx || []), ...(tl.vo || []).map(v => ({ t: v.t, type: 'vo', id: v.id }))].sort((a, b) => a.t - b.t);
window.CUES = CUES;
window.TEXTS = t => (film.texts ? film.texts(t) : []);
window.render = t => { og.clearRect(0, 0, W, H); film.draw(t); };
window.render(0);
window.READY = true;
