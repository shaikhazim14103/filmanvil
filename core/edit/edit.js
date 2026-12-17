// The clip editor's page: plays plan.json (written by tools/edit.mjs) as render(t). Shots and the joins between them are drawn in WebGL,
// captions and titles on a 2D canvas above. Every frame depends on t alone, so frames can render in any order.
import { clamp, lerp, seg, ss, eo, eio, back, env, hash } from '/core/lib.js';
import { T, COMMON, DIR, LOOK, LOOKS } from './transitions.js';
const json = async u => { const r = await fetch(u); if (!r.ok) throw new Error(`${u}: ${r.status}`); return r.json(); };
const P = await json('plan.json'), { w: W, h: H, fps: FPS } = P, plain = new URLSearchParams(location.search).has('plain');
const cv = document.getElementById('c'), tx = document.getElementById('t'); for (const c of [cv, tx]) { c.width = W; c.height = H; }
const gl = cv.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false }); if (!gl) throw new Error('WebGL2 is not available');
const g = tx.getContext('2d');

// ---- shots ----
const VS = `#version 300 es
in vec2 q;out vec2 u;void main(){u=vec2(q.x*.5+.5,.5-q.y*.5);gl_Position=vec4(q,0,1);}`;
// m = scale and offset of the picture in the frame; a "blur" shot shows a soft, darker copy of itself where the picture doesn't reach
const FS = body => `#version 300 es
precision highp float;in vec2 u;out vec4 o;uniform sampler2D A,B;uniform vec4 mA,mB,cA,cB;uniform vec2 fA,fB,dir,lA,lB;uniform vec4 nA;uniform float p,asp,seed,bl;uniform vec3 hue;${COMMON}
${LOOK}
vec3 pic(sampler2D s,vec4 m,vec4 c,vec2 f,vec2 v){v=1.-abs(mod(v,2.)-1.);vec2 q=(v-.5)*m.xy+m.zw;if(f.x<.5)return textureLod(s,clamp(q,0.,1.),f.y).rgb;
 vec2 e=min(q,1.-q);float k=smoothstep(0.,.0015,min(e.x,e.y));vec3 z=vec3(0);if(f.x>1.5){vec2 r=(v-.5)*c.xy+c.zw;float n=0.;for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++){float w=exp(-float(i*i+j*j)*.3);z+=w*textureLod(s,r+vec2(i,j)*.022,5.).rgb;n+=w;}z*=.5/n;}
 return k>0.?mix(z,textureLod(s,clamp(q,0.,1.),f.y).rgb,k):z;}
vec3 a(vec2 v){return look(pic(A,mA,cA,fA,v),lA,v);}vec3 b(vec2 v){return look(pic(B,mB,cB,fB,v),lB,v);}
// a fast camera move smears: the frame is the average of the places the camera passed while the shutter was open
vec3 still(vec2 v){if(bl<.5)return a(v);vec3 c=vec3(0);for(int i=0;i<20;i++)c+=pic(A,mix(mA,nA,(float(i)+h2(v*771.+seed))/20.),cA,fA,v);return look(c/20.,lA,v);}
vec3 go(vec2 u,float p){${body}}
void main(){o=vec4(clamp(go(u,p),0.,1.),1.);}`;
const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
const programs = {};
function program(name) {
  if (programs[name]) return programs[name]; const p = gl.createProgram();
  for (const [k, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS(name === 'cut' ? 'return still(u);' : T[name].glsl)]]) { const h = gl.createShader(k); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(`${name}: ${gl.getShaderInfoLog(h)}`); gl.attachShader(p, h); }
  gl.bindAttribLocation(p, 0, 'q'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`${name}: ${gl.getProgramInfoLog(p)}`);
  const L = {}; return programs[name] = { p, at: n => L[n] ??= gl.getUniformLocation(p, n) };
}
const tex = [0, 1].map(() => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; });
const held = ['', ''];
async function load(unit, s, t) {
  const n = clamp(Math.floor((t - s.start) * FPS + 1e-4), 0, s.frames - 1), src = `${s.dir}/${String(n + 1).padStart(6, '0')}.jpg`;
  gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex[unit]); if (held[unit] === src) return;
  const im = new Image(); im.src = src; try { await im.decode(); } catch { throw new Error(`cannot load picture ${src}`); }
  gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex[unit]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); held[unit] = src;
}
// where the picture sits: [scale x, scale y, centre x, centre y] from frame to picture. Moves are slow pushes that last the whole shot.
// moves written in "camera": at time t (in the shot) the view goes to [x, y] and zoom within dur seconds. `now` decides which instant jumps have happened.
function aim(s, t, now) {
  let x = s.focus?.[0] ?? .5, y = s.focus?.[1] ?? .5, z = 1; const u = t - s.start, n = now - s.start;
  for (const c of s.camera ?? []) { if (c.dur ? u < c.t : n < c.t - 1e-6) break; const q = c.dur ? clamp((u - c.t) / c.dur) : 1, k = c.dur && c.dur <= .5 ? eo(q) : eio(q), zt = c.zoom ?? z; x = lerp(x, c.at?.[0] ?? x, k); y = lerp(y, c.at?.[1] ?? y, k); z = Math.exp(lerp(Math.log(z), Math.log(zt), k)); }
  return [x, y, z];
}
const wob = (t, n) => { const f = (w, k) => { const i = Math.floor(t * w), u = ss(t * w - i); return lerp(hash(i + n * 31.7 + k), hash(i + 1 + n * 31.7 + k), u) - .5; }; return f(1.1, 3) + .45 * f(2.7, 71) + .16 * f(7, 190); };   // a hand holding a camera
function place(s, t, cover, now = t) {
  const ra = W / H, rp = s.w / s.h, fill = cover || s.fit === 'fill'; let sx, sy; if ((rp > ra) === fill) { sy = 1; sx = ra / rp; } else { sx = 1; sy = rp / ra; }
  let z = 1, dx = 0, dy = 0; const k = seg(t, s.start, s.start + s.dur), amt = s.amount ?? .12;
  if (!cover) {
    if (s.move === 'in') z = 1 + amt * k; if (s.move === 'out') z = 1 + amt * (1 - k);
    if (['left', 'right', 'up', 'down'].includes(s.move)) { z = 1 + amt; const d = DIR[s.move], o = (k - .5) * amt / (1 + amt); dx = d[0] * o * sx; dy = d[1] * o * sy; }
    if (s.move === 'punch') for (const b of P.beats ?? []) if (b >= s.start - .01 && b < s.start + s.dur) z = Math.max(z, 1 + amt * .6 * Math.exp(-Math.max(0, t - b) * 7) * (t >= b));
  }
  let fx = s.focus?.[0] ?? .5, fy = s.focus?.[1] ?? .5;
  if (!cover && s.camera) { const c = aim(s, t, now); fx = c[0]; fy = c[1]; z *= c[2]; }
  if (!cover && s.shake) { z *= 1 + .07 * s.shake; dx += wob(t, s.start + 1) * .05 * s.shake * sx / z; dy += wob(t, s.start + 9) * .06 * s.shake * sy / z; }
  sx /= z; sy /= z; const hold = (c, r) => r < 1 ? clamp(c, r / 2, 1 - r / 2) : .5;
  return [sx, sy, hold(fx + dx, sx), hold(fy + dy, sy)];
}
const hex = c => { const n = parseInt(c.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => v / 255); };
async function picture(t) {
  let i = P.shots.length - 1; while (i > 0 && t < P.shots[i].start - 1e-6) i--;
  const B = P.shots[i], A = P.shots[i - 1], j = A?.next, on = j && j.with !== 'cut' && t < B.start + j.dur - 1e-6, name = on ? j.with : 'cut', pr = program(name);
  gl.viewport(0, 0, W, H); const use = on ? [A, B] : [B];
  for (let k = 0; k < use.length; k++) await load(k, use[k], t);
  gl.useProgram(pr.p); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  use.forEach((s, k) => { const n = 'AB'[k], m = place(s, t), lod = Math.max(0, Math.log2(Math.max(m[0] * s.w / W, m[1] * s.h / H)));
    gl.uniform1i(pr.at(n), k); gl.uniform4fv(pr.at('m' + n), m); gl.uniform4fv(pr.at('c' + n), place(s, t, true)); gl.uniform2f(pr.at('f' + n), s.fit === 'fill' ? 0 : s.fit === 'blur' ? 2 : 1, lod); });
  for (const [k, s] of use.entries()) { const f = Math.max(0, ...(s.flash ?? []).map(x => { const d = t - s.start - x; return d < -1e-4 ? 0 : Math.exp(-d * 15); })); gl.uniform2f(pr.at('l' + 'AB'[k]), 1 + LOOKS.indexOf(s.look), f < .02 ? 0 : f); }
  if (!on && (B.camera || B.shake)) { const h = .5 / FPS, m0 = place(B, Math.max(B.start, t - h), false, t), m1 = place(B, t + h, false, t), far = Math.max(...[0, 1].map(i => Math.max(Math.abs(m1[i] - m0[i]) / 2, Math.abs(m1[i + 2] - m0[i + 2])) / m0[i])) * Math.max(W, H) > 1.5; gl.uniform1f(pr.at('bl'), far ? 1 : 0); if (far) { gl.uniform4fv(pr.at('mA'), m0); gl.uniform4fv(pr.at('nA'), m1); } gl.uniform1f(pr.at('seed'), i * 3.1 + Math.round(t * FPS) % 97); } else if (!on) gl.uniform1f(pr.at('bl'), 0);
  if (on) { gl.uniform1f(pr.at('p'), clamp((t - B.start) / j.dur)); gl.uniform1f(pr.at('asp'), W / H); gl.uniform1f(pr.at('seed'), i * 13.7); gl.uniform2fv(pr.at('dir'), DIR[j.dir ?? 'left']); gl.uniform3fv(pr.at('hue'), hex(j.color ?? P.color)); }
  gl.drawArrays(gl.TRIANGLES, 0, 3); const S0 = on && t < B.start + j.dur / 2 ? A : B; return S0.bars ?? P.bars;
}

// ---- words on screen ----
const tall = H > W, U = Math.min(W, H) / 1080, FALL = '"Nirmala UI","Noto Sans Devanagari","Kohinoor Devanagari","Segoe UI",system-ui,sans-serif';
const font = (px, face, wt) => `${wt} ${px}px "${face}",${FALL}`;
// case: capitals only where the script has them. say = how many words share the screen. Each style draws one word at a time from its own clock.
const STYLES = {
  pop: { face: 'Lilita One', wt: 400, px: 92, upper: true, line: 2 },
  karaoke: { face: 'Fredoka', wt: 700, px: 74, line: 2 },
  box: { face: 'Fredoka', wt: 700, px: 74, line: 2 },
  slam: { face: 'Lilita One', wt: 400, px: 170, upper: true, line: 1 },
  glow: { face: 'Fredoka', wt: 600, px: 78, line: 2 },
  type: { face: 'Fredoka', wt: 600, px: 62, line: 2 },
  clean: { face: 'Fredoka', wt: 500, px: 54, line: 2 },
};
const C = P.captions, S = C && { ...STYLES[C.style] }, FACE = C?.font ?? S?.face, upper = C?.upper ?? S?.upper;
const rr = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
// break a group into lines and find one size at which it fits: measured, never guessed, so no word runs out of the frame
function layout(words, px, face, wt, maxW, maxLines, gap = .12) {
  for (let s = px; ; s *= .94) {
    g.font = font(s, face, wt); const sp = g.measureText(' ').width + s * gap, ws = words.map(w => g.measureText(w).width), lines = [[]]; let x = 0;
    const total = ws.reduce((a, b) => a + b, 0) + sp * (ws.length - 1), want = maxLines > 1 && total > maxW ? Math.min(maxW, total / Math.ceil(total / maxW) * 1.14) : maxW;
    ws.forEach((w, i) => { if (x && x + w > want) { lines.push([]); x = 0; } lines.at(-1).push({ i, x, w }); x += w + sp; });
    const wide = Math.max(...ws, ...lines.map(l => l.at(-1).x + l.at(-1).w)); if ((lines.length > maxLines || wide > maxW) && s > 16) continue;
    const lh = s * 1.16, out = []; lines.forEach((l, n) => { const L = l.at(-1).x + l.at(-1).w; for (const b of l) out[b.i] = { x: -L / 2 + b.x, w: b.w, y: n * lh - (lines.length - 1) * lh / 2, n }; });
    return { s, lh, at: out, w: wide, h: lines.length * lh };
  }
}
const groups = (P.groups ?? []).map(G => { const words = G.words.map(w => upper ? w.text.toUpperCase() : w.text); return { ...G, text: words }; });
function caption(t) {
  const G = groups.find(G => t >= G.t0 && t < G.t1); if (!G) return;
  const size = (C.size ?? 1) * S.px * U * (tall ? 1.06 : 1), L = G.L ??= layout(G.text, size, FACE, S.wt, W * (tall ? .84 : .74) / (C.style === 'slam' ? 1.1 : 1), S.line, C.style === 'clean' || C.style === 'type' ? 0 : C.style === 'box' ? .18 : .13);
  // upright video: apps cover the lowest third with their own buttons and text, so "bottom" there means just above it
  const cy = Array.isArray(C.place) ? C.place[1] * H : { top: H * .14 + L.h / 2, middle: H * .5, bottom: H * (tall ? .65 : .92) - L.h / 2 }[C.place], cx = Array.isArray(C.place) ? C.place[0] * W : W / 2;
  const col = C.color ?? P.color, s = L.s, inn = ss(seg(t, G.t0, G.t0 + .12)), out = 1 - seg(t, G.t1 - .1, G.t1), now = G.words.findLastIndex(w => t >= w.t0);
  g.save(); g.translate(cx, cy); g.globalAlpha = out; g.font = font(s, FACE, S.wt); g.textBaseline = 'middle'; g.textAlign = 'center'; g.lineJoin = 'round';
  const ink = (txt, fill, edge = s * .15) => { if (edge) { g.lineWidth = edge; g.strokeStyle = 'rgba(0,0,0,.86)'; g.strokeText(txt, 0, 0); } g.fillStyle = fill; g.fillText(txt, 0, 0); };
  if (C.style === 'clean' || C.style === 'type') { g.globalAlpha = out * inn * .62; g.fillStyle = '#000'; rr(-L.w / 2 - s * .5, -L.h / 2 - s * .26, L.w + s, L.h + s * .52, s * .34); g.fill(); g.globalAlpha = out; }
  if (C.style === 'box' && now >= 0) {   // the pill glides from word to word
    const b = L.at[now], a = L.at[Math.max(0, now - 1)], k = now ? eo(seg(t, G.words[now].t0, G.words[now].t0 + .13)) : 1, same = a.n === b.n, x = same ? lerp(a.x, b.x, k) : b.x, w = same ? lerp(a.w, b.w, k) : b.w, pop = now ? 1 : back(seg(t, G.t0, G.t0 + .16));
    g.fillStyle = col; g.save(); g.translate(x + w / 2, b.y); g.scale(pop, pop); rr(-w / 2 - s * .18, -s * .6, w + s * .36, s * 1.16, s * .24); g.fill(); g.restore();
  }
  G.words.forEach((w, i) => {
    const b = L.at[i], txt = G.text[i], k = seg(t, w.t0, w.t0 + .16), on = i === now; g.save(); g.translate(b.x + b.w / 2, b.y);
    if (C.style === 'pop') { if (t >= w.t0) { const z = on ? lerp(1.12, 1.06, k) * lerp(.6, 1, back(k, 2.4)) : 1; g.scale(z, z); ink(txt, on ? col : '#fff', s * .19); } }
    else if (C.style === 'slam') { if (on || t < w.t1) { if (on) { const z = lerp(2.1, 1, eo(k)); g.globalAlpha *= k; g.scale(z, z); g.rotate((hash(i + G.t0) - .5) * .1); ink(txt, i % 2 ? col : '#fff', s * .13); } } }
    else if (C.style === 'karaoke') { g.globalAlpha *= inn; ink(txt, '#fff'); const f = seg(t, w.t0, Math.max(w.t0 + .08, w.t1)); if (f > 0) { g.beginPath(); g.rect(-b.w / 2 - s * .05, -s, (b.w + s * .1) * f, s * 2); g.clip(); g.fillStyle = col; g.fillText(txt, 0, 0); } }
    else if (C.style === 'box') { g.globalAlpha *= inn; on ? ink(txt, lum(col) > .42 ? '#111' : '#fff', 0) : ink(txt, '#fff'); }
    else if (C.style === 'glow') { g.globalAlpha *= ss(seg(t, w.t0 - .05, w.t0 + .22)); g.translate(0, (1 - eo(seg(t, w.t0 - .05, w.t0 + .3))) * s * .35); g.shadowColor = 'rgba(0,0,0,.75)'; g.shadowBlur = s * .5; g.lineWidth = s * .13; g.strokeStyle = 'rgba(0,0,0,.8)'; g.strokeText(txt, 0, 0); g.shadowColor = col; g.shadowBlur = s * (on ? .75 : .38); g.fillStyle = '#fff'; g.fillText(txt, 0, 0); g.fillText(txt, 0, 0); }
    else if (C.style === 'type') { const n = [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(txt)].map(x => x.segment), c = Math.ceil(n.length * seg(t, w.t0 - .01, Math.max(w.t0 + .12, Math.min(w.t1, w.t0 + .3)))); if (c > 0) { g.textAlign = 'left'; g.translate(-b.w / 2, 0); ink(n.slice(0, c).join(''), '#fff', 0); } }
    else { g.globalAlpha *= inn; ink(txt, '#fff', 0); }
    g.restore();
  }); g.restore();
}
const lum = c => { const [r, v, b] = hex(c).map(x => x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * v + .0722 * b; };
const titleBox = T0 => { const L = T0.L ??= layout(T0.text.split(/\s+/), (T0.size ?? 1) * 120 * U, T0.font ?? 'Lilita One', T0.font ? 700 : 400, W * .84, 3); const [x, y] = T0.at ?? [.5, .45]; return { L, x: x * W, y: y * H }; };
function title(T0, t) {
  const { L, x, y } = titleBox(T0), e = T0.t + T0.dur, s = L.s, words = T0.text.split(/\s+/); g.save(); g.translate(x, y); g.font = font(s, T0.font ?? 'Lilita One', T0.font ? 700 : 400); g.textBaseline = 'middle'; g.textAlign = 'center'; g.lineJoin = 'round';
  words.forEach((w, i) => { const b = L.at[i], d = T0.t + i * .07, k = seg(t, d, d + .38), o = seg(t, e - .25, e); g.save(); g.globalAlpha = Math.min(1, k * 2.5) * (1 - o); g.translate(b.x + b.w / 2, b.y + (1 - eo(k)) * s * .7 - eio(o) * s * .3); const z = lerp(.8, 1, back(k)); g.scale(z, z);
    g.lineWidth = s * .16; g.strokeStyle = 'rgba(0,0,0,.8)'; g.strokeText(w, 0, 0); g.fillStyle = T0.color ?? '#fff'; g.fillText(w, 0, 0); g.restore(); }); g.restore();
}
const titles = P.titles ?? [];
async function render(t) {
  t = clamp(t, 0, P.dur - 1e-4); const bars = await picture(t); g.clearRect(0, 0, W, H);
  if (bars) { const h = Math.round((H - W / bars) / 2), w = Math.round((W - H * bars) / 2); g.fillStyle = '#000'; if (h > 0) { g.fillRect(0, 0, W, h); g.fillRect(0, H - h, W, h); } else if (w > 0) { g.fillRect(0, 0, w, H); g.fillRect(W - w, 0, w, H); } }
  if (plain) return;
  for (const T0 of titles) if (t >= T0.t && t < T0.t + T0.dur) title(T0, t);
  if (C) caption(t);
}
window.TEXTS = t => titles.flatMap((T0, i) => { if (t < T0.t || t >= T0.t + T0.dur) return []; const { L, x, y } = titleBox(T0); return [{ id: `title ${i + 1}`, text: T0.text, x0: x - L.w / 2, y0: y - L.h / 2, x1: x + L.w / 2, y1: y + L.h / 2 }]; });
window.CAPTION = t => { const G = groups.find(G => t >= G.t0 && t < G.t1); return G ? G.text.join(' ') : ''; };
const faces = [FACE && [S.wt, FACE], ...titles.map(x => [x.font ? 700 : 400, x.font ?? 'Lilita One'])].filter(Boolean), all = groups.flatMap(G => G.text).join(' ') + titles.map(x => x.text).join(' ');
await Promise.all(faces.map(([w, f]) => document.fonts.load(`${w} 40px "${f}"`, all || 'A')));
for (const s of P.shots) if (s.next && s.next.with !== 'cut') program(s.next.with);
window.DUR = P.dur; window.render = render; window.EV = P.shots.slice(1).map(s => ({ t: s.start, type: 'cut' }));
await render(0); window.READY = true;
