// Effects over footage. A project is a folder with frames/000001.jpg…, clip.json (written by tools/vfx.mjs) and vfx.json (the effects list).
// Everything is a pure function of t: random numbers come from the effect's seed, so parallel render workers agree on every frame.
// Add an effect: write FX.<name> = (e, u, t, S) below (u = seconds since e.t) and a sound of the same name in core/vfx/mix.py.
import { clamp, lerp, seg, ss, eo, mulberry, vnoise } from '/core/lib.js';
import { VS, BGP, BGM, PERSON, BASE, LIGHT, PVS, PFS, BLUR, FINAL } from './shaders.js';

const json = async u => { const r = await fetch(u); if (!r.ok) throw new Error(`${u}: ${r.status}`); return r.json(); };
const image = async src => { const i = new Image(); i.src = src; try { await i.decode(); } catch { throw new Error(`cannot load picture ${src}`); } return i; };
const clip = await json('clip.json'), list = await json('vfx.json');
// "@name" = a point followed with tools/vfx.mjs track; "@name+0.02,-0.1" = the same, moved a little
{ let TR = null; const pos = async v => { const [, n, dx = 0, dy = 0] = v.match(/^@([\w-]+)(?:\+(-?[\d.]+),(-?[\d.]+))?$/) ?? []; TR ??= await json('track.json').catch(() => ({})); if (!TR[n]) throw new Error(`vfx.json: no followed point "${v}" (known: ${Object.keys(TR).map(k => '@' + k).join(', ') || 'none, make one with: node tools/vfx.mjs track'})`); return TR[n].map(([t, x, y]) => [t, x + +dx, y + +dy]); };
  for (const e of list.effects ?? []) for (const k in e) if (typeof e[k] === 'string' && e[k][0] === '@') e[k] = await pos(e[k]); }
const W = clip.w, H = clip.h, ASP = W / H, FPS = clip.fps, DUR = clip.frames / FPS;
const frameSrc = t => `frames/${String(clamp(Math.round(t * FPS), 0, clip.frames - 1) + 1).padStart(6, '0')}.jpg`;
const rgb = h => [1, 3, 5].map(i => Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2));
const key = (v, t) => {   // a position: [x, y], or keyframes [[time, x, y], …] to follow something that moves. Fractions of the frame.
  if (!Array.isArray(v[0])) return [v[0] * ASP, v[1]];
  let i = 0; while (i < v.length - 1 && v[i + 1][0] <= t) i++;
  const a = v[i], b = v[Math.min(i + 1, v.length - 1)], k = b[0] > a[0] ? ss(seg(t, a[0], b[0])) : 0;
  return [lerp(a[1], b[1], k) * ASP, lerp(a[2], b[2], k)];
};
const env = (u, d, i, o) => Math.min(seg(u, 0, i), 1 - seg(u, d - o, d));

// ---------- GL ----------
const cv = document.getElementById('c'); cv.width = W; cv.height = H; cv.style.cssText = `display:block;width:${W}px;height:${H}px`;
const gl = cv.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false, alpha: false });
if (!gl || !gl.getExtension('EXT_color_buffer_float')) throw new Error('WebGL2 with float targets is needed');
gl.getExtension('OES_texture_float_linear');
function prog(vs, fs) {
  const p = gl.createProgram();
  for (const [k, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); }
  gl.bindAttribLocation(p, 0, 'q'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const loc = {}; return { p, u: n => (n in loc ? loc[n] : (loc[n] = gl.getUniformLocation(p, n))) };
}
const tex = (w, h, f = gl.RGBA8, filt = gl.LINEAR) => {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, f, w, h, 0, gl.RGBA, f === gl.RGBA16F ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filt], [gl.TEXTURE_MAG_FILTER, filt], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  return t;
};
const up = (t, src) => { gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, src); return t; };
const fbo = (...ts) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); ts.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0)); gl.drawBuffers(ts.map((_, i) => gl.COLOR_ATTACHMENT0 + i)); return f; };
const bind = (P, n, t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(P.u(n), i); };
const pBase = prog(VS, BASE), pLight = prog(VS, LIGHT), pPart = prog(PVS, PFS), pBlur = prog(VS, BLUR), pFin = prog(VS, FINAL);
const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
const vaoQ = gl.createVertexArray(); gl.bindVertexArray(vaoQ); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
const vaoP = gl.createVertexArray(), pbuf = gl.createBuffer(); gl.bindVertexArray(vaoP);
gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, pbuf);
['a0', 'a1', 'a2'].forEach((n, i) => { const l = gl.getAttribLocation(pPart.p, n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, i < 2 ? 4 : 3, gl.FLOAT, false, 44, i * 16); gl.vertexAttribDivisor(l, 1); });
const tS = tex(W, H, gl.RGBA16F), tE = tex(W, H, gl.RGBA16F), fS = fbo(tS, tE);
const LV = [1, 2, 3, 4, 5].map(i => { const w = Math.max(2, W >> i), h = Math.max(2, H >> i), a = tex(w, h, gl.RGBA16F), b = tex(w, h, gl.RGBA16F); return { w, h, a, b, fa: fbo(a), fb: fbo(b) }; });
const tEch = [0, 1, 2, 3, 4].map(() => tex(2, 2)); const tHold = tex(2, 2), tPaint = tex(2, 2), tF = tex(2, 2), tPlate = tex(2, 2), tRel = tex(2, 2), tIn = tex(2, 2), tLay = tex(2, 2), tDark = tex(2, 2);
const pBgp = prog(VS, BGP), pBgm = prog(VS, BGM), pPer = prog(VS, PERSON), mips = t => { gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.generateMipmap(gl.TEXTURE_2D); return t; };
const BODY = ['resize', 'fly', 'invisible'], isBody = e => BODY.includes(e.type);   // these change the cut-out person themself
const use = list.background != null || (list.effects ?? []).some(e => e.behind || isBody(e)), big = (...a) => use ? tex(W, H, ...a) : tex(2, 2, ...a);   // the layers cost memory: only when needed
const tP = mips(big(gl.RGBA16F)), tB = mips(big(gl.RGBA16F)), tB2 = big(gl.RGBA16F), tS1 = big(gl.RGBA16F), tE1 = big(gl.RGBA16F), fP = fbo(tP), fB = fbo(tB, tB2), f1 = fbo(tS1, tE1), tMk = mips(tex(2, 2)), tFg = tex(2, 2), tBg = tex(2, 2); let bgNow = null;
const lay = document.createElement('canvas'), dark = document.createElement('canvas'), paint = document.createElement('canvas'); lay.width = dark.width = paint.width = W; lay.height = dark.height = paint.height = H;
const gL = lay.getContext('2d'), gD = dark.getContext('2d'), gP = paint.getContext('2d');   // light (added), dark (darkens), paint (solid colour over the picture)

// ---------- effects ----------
// S collects what this frame needs: waves, portals, lights, orbs, beams, particles, shake, flash. Lengths are fractions of the frame height.
// part(x, y, length, width, angle, colour, alpha, kind 0 light / 1 smoke / 2 chip, seed)
const part = (S, x, y, l, w, ang, c, a, kind, sd = 0) => { if (a > .003) S.p[kind].push(x, y, l, w, c[0], c[1], c[2], a, ang, kind, sd); };
const light = (S, p, r, i, c) => { if (i > .004 && S.l.length < 12) S.l.push([p[0], p[1], r, i, c]); };
const shake = (S, a) => { S.shake += a; };
const px = v => v * H, smoothstep_ = x => ss(clamp((x - .35) / .65));

function bolt(g, a, b, rnd, rough, w, col, branch = 2) {   // midpoint displacement; branches are thinner bolts leaving the main one
  let pts = [a, b];
  for (let amp = Math.hypot(b[0] - a[0], b[1] - a[1]) * rough; amp > .004; amp *= .54) {
    const n = [pts[0]]; for (let i = 1; i < pts.length; i++) { const p = pts[i - 1], q = pts[i], dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy) + 1e-6, o = (rnd() - .5) * 2 * amp; n.push([(p[0] + q[0]) / 2 - dy / L * o, (p[1] + q[1]) / 2 + dx / L * o], q); }
    pts = n;
  }
  g.lineJoin = g.lineCap = 'round';
  for (const [k, c, al] of [[5, col, .16], [2.2, col, .5], [.8, '#ffffff', 1]]) { g.globalAlpha = al; g.strokeStyle = c; g.lineWidth = Math.max(.8, px(w) * k); g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(px(p[0]), px(p[1])) : g.moveTo(px(p[0]), px(p[1]))); g.stroke(); }
  g.globalAlpha = 1;
  for (let i = 0; i < branch; i++) { const k = Math.floor((.15 + rnd() * .6) * pts.length), p = pts[k], L = Math.hypot(b[0] - a[0], b[1] - a[1]) * (.15 + rnd() * .25), th = Math.atan2(b[1] - a[1], b[0] - a[0]) + (rnd() < .5 ? -1 : 1) * (.35 + rnd() * .6);
    bolt(g, p, [p[0] + Math.cos(th) * L, p[1] + Math.sin(th) * L], rnd, rough, w * .5, col, branch > 1 ? 1 : 0); }
}

// What an attack does to whoever it hits. v = seconds since it lands on p, from = where it came from, e.damage scales it (0 = none), e.body = keyframes of the target
// (any point on it): the wound then moves with it. o: burn (glowing cracks and soot), bits (pieces knocked off), smoke
const moved = (e, p, w, t) => { if (!e.body) return p; const a = key(e.body, w), b = key(e.body, t); return [p[0] + b[0] - a[0], p[1] + b[1] - a[1]]; };
const FIRE = rgb('#ff6a1e');
function hurt(S, e, t, v, p, from, o = {}) {
  const k = (e.damage ?? 1) * (o.k ?? 1); if (v < 0 || !k) return; const R = n => e.rnd(n + (o.salt ?? 1100)), c = o.rgb ?? e.rgb, sz = (e.size ?? 1) * (o.size ?? 1), th0 = Math.atan2(p[1] - from[1], p[0] - from[0]), w = t - v, n = moved(e, p, w, t), life = e.scar ?? 6, al = 1 - seg(v, life * .7, life);
  // the hit itself: a hard white flash, a jolt, a ring
  const f = Math.exp(-v * 13) * k; S.flash += .08 * Math.min(f, 1.2); shake(S, .024 * Math.exp(-v * 7) * Math.min(k, 1.5)); light(S, n, .4 * sz, 2 * f, [lerp(c[0], 1, .5), lerp(c[1], 1, .5), lerp(c[2], 1, .5)]);
  if (v < .16) { const q = 1 - v / .16, g = gL; g.save(); g.translate(px(n[0]), px(n[1])); g.rotate(R(3) * 6); g.fillStyle = '#fff'; g.globalAlpha = clamp(q * 1.4); g.beginPath(); for (let i = 0; i < 18; i++) { const r = px((i % 2 ? .022 : .07 + .07 * R(i + 5)) * sz * Math.sqrt(k) * (.6 + .6 * (1 - q))), a = i / 18 * 6.283; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); g.restore(); g.globalAlpha = 1; }
  if (v < .45) S.w.push([p[0], p[1], .02 + .42 * sz * eo(v / .45), .02 * (1 - v / .45) * k, 1, .045]);
  for (let i = 0; i < 70 * Math.min(k, 2); i++) { const l = .2 + .45 * R(i + 30); if (v > l) continue; const a = th0 + (R(i + 110) - .5) * 3.6 + (R(i + 190) < .35 ? 3.14 : 0), sp = (.4 + 1.3 * R(i + 270) ** 2) * Math.sqrt(sz), d = (1 - Math.exp(-v * 4)) / 4, g = 1 - v / l;
    part(S, p[0] + Math.cos(a) * sp * d, p[1] + Math.sin(a) * sp * d + .8 * v * v, .008 + .02 * sp * g, .0022, Math.atan2(Math.sin(a) * sp * Math.exp(-v * 4) + 1.6 * v, Math.cos(a) * sp * Math.exp(-v * 4)), [lerp(c[0], 1, .55 * g), lerp(c[1], 1, .55 * g), lerp(c[2], 1, .55 * g)], g * 7, 0); }
  // pieces knocked off: they fly on the way the blow went, spin, fall and bounce once
  const gr = e.ground ?? .9; for (let i = 0; i < (o.bits ?? 26) * k; i++) { const a = th0 + (R(i + 400) - .5) * 2.2, sp = (.2 + .65 * R(i + 440)) * Math.sqrt(sz), vy = Math.sin(a) * sp - .35 - .5 * R(i + 480), T = (-vy + Math.sqrt(vy * vy + 4.4 * Math.max(.01, gr - p[1] + .09 * (R(i + 520) - .4)))) / 2.2, q = v - T, s = (.004 + .011 * R(i + 560) ** 2) * Math.sqrt(sz); let x, y, r = R(i + 600) * 6 + Math.min(v, T) * 11 * (R(i + 640) - .5);
    if (q < 0) { x = Math.cos(a) * sp * v; y = p[1] + vy * v + 1.1 * v * v; } else { const u2 = Math.min(q, .28); x = Math.cos(a) * sp * (T + u2 * .4); y = p[1] + vy * T + 1.1 * T * T - .3 * u2 + 1.07 * u2 * u2; }
    const b = .35 + .65 * R(i + 680); part(S, p[0] + x, y, s * 1.6, s, r, e.bitsRgb.map(z => z * b), al, 2); if (o.burn && v < .9 && i % 3 === 0) part(S, p[0] + x, y, s * 1.2, s * .8, r, c, (1 - v / .9) * 3, 0); }
  if (o.smoke !== 0) for (let i = 0; i < 16; i++) { const q = v - R(i + 720) * .12, l = .6 + .8 * R(i + 740); if (q < 0 || q > l) continue; const g = q / l, a = R(i + 760) * 6.283, r = .09 * sz * (1 - Math.exp(-q * 5)), s = (.03 + .07 * Math.sqrt(g)) * sz; part(S, p[0] + Math.cos(a) * r + Math.cos(th0) * .05 * g, p[1] + Math.sin(a) * r - .06 * g, s, s, a + g, o.smokeRgb ?? [.09, .085, .085], .5 * Math.min(1, k) * seg(q, 0, .05) * (1 - g) ** 1.5, 1, R(i + 780)); }
  if (!o.burn || al <= 0) return;   // the wound: soot and cracks that glow, cool, and go on smoking
  const gs = eo(seg(v, 0, .12)), fl = .85 + .15 * Math.sin(t * 23 + R(1) * 9), hot = (Math.exp(-v * .9) * .6 + .4) * fl * al, rs = .075 * sz * (o.hole ?? 1) * Math.sqrt(k) * gs, X = px(n[0]), Y = px(n[1]);
  const blob = (g, f) => { g.beginPath(); for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, r = px(rs * f * (.72 + .5 * R(i + 1000) * (i % 2 ? 1 : .55))); g.lineTo(X + Math.cos(a) * r, Y + Math.sin(a) * r); } g.closePath(); };
  const sg = gD.createRadialGradient(X, Y, 0, X, Y, Math.max(1, px(rs * 1.7))); sg.addColorStop(0, `rgba(0,0,0,${.9 * al})`); sg.addColorStop(.55, `rgba(0,0,0,${.7 * al})`); sg.addColorStop(1, 'rgba(0,0,0,0)'); gD.fillStyle = sg; gD.beginPath(); gD.arc(X, Y, px(rs * 1.7), 0, 6.283); gD.fill();   // soot around it
  gP.globalAlpha = al; gP.fillStyle = '#8d8580'; blob(gP, .84); gP.fill(); gP.fillStyle = '#0c0908'; blob(gP, .74); gP.fill(); gP.globalAlpha = 1;   // a torn hole with a bare edge: seen on light and on dark
  gL.globalAlpha = clamp(hot); const mg = gL.createRadialGradient(X, Y, 0, X, Y, Math.max(1, px(rs * .62))); mg.addColorStop(0, '#fff0c8'); mg.addColorStop(.25, o.hex ?? e.color); mg.addColorStop(1, '#000'); gL.fillStyle = mg; blob(gL, .6); gL.fill();   // molten inside
  gL.lineCap = gL.lineJoin = 'round'; for (const ln of e.wound) for (const [st, w2, a] of [[o.hex ?? e.color, 2.6, .4], [o.hex ?? e.color, 1, 1], ['#fff3d8', .4, Math.max(0, hot - .3)]]) { gL.strokeStyle = st; gL.globalAlpha = clamp(a * hot); gL.beginPath(); ln.forEach((q, i) => gL[i ? 'lineTo' : 'moveTo'](px(n[0] + q[0] * rs * 1.3), px(n[1] + q[1] * rs * 1.3))); gL.lineWidth = Math.max(.7, px(.0028 * sz) * w2); gL.stroke(); } gL.globalAlpha = 1; light(S, n, .2 * sz, 1.5 * hot, c);
  const fire = e.fire === false ? 0 : ss(seg(v, .1, .5)) * (1 - ss(seg(v, life * .45, life * .7))); if (fire > .02 && S.k.length < 4) S.k.push([n[0], n[1] + rs * .3, .075 * sz * (o.hole ?? 1), .13 * sz * (o.hole ?? 1) * (.6 + .4 * fire), FIRE, fire * .9]);
  for (let i = 0; i < 30; i++) { const cyc = life / 2.2, ph = (v - R(i + 820) * cyc) / cyc, g = ph - Math.floor(ph); if (ph < 0) continue; const born = v - g * cyc; if (born < .1 || born > life * .8) continue; const b = moved(e, p, w, w + born), s = (.012 + .05 * g) * sz;
    part(S, b[0] + (R(i + 860) - .5) * .03 + .05 * g * Math.sin(i + g * 3), b[1] - .24 * g, s, s, i + g, [.1, .095, .095], .38 * seg(g, 0, .12) * (1 - g) ** 1.4 * al, 1, R(i + 900)); }
  for (let i = 0; i < 14; i++) { const g = (R(i + 940) + v * .9) % 1; part(S, n[0] + (R(i + 960) - .5) * .06, n[1] - .02 + .12 * g * g * (R(i + 980) < .5 ? 1 : -.8), .004, .0018, 1.57, c, hot * (1 - g) * 4, 0); }
}

const FX = {
  // A hit: what a punch, a throw or any blow does to the one who takes it. at = where it lands, t = the frame it lands, from (where it came from), size, body (keyframes of the target), burn: false for a clean blow
  hit(e, u, t, S) { if (u < 0 || u > (e.scar ?? 6)) return; const p = key(e.at, e.t), f = e.from ? key(e.from, e.t) : [p[0] - .3, p[1]]; hurt(S, e, t, u, p, f, { burn: e.burn !== false }); },

  // Energy blast. t = the moment it fires. from (the hand), to (the target), dur, charge (seconds of build-up before t), size, color
  blast(e, u, t, S) {
    const d = e.dur ?? 1.2, ch = e.charge ?? .7, sz = e.size ?? 1, c = e.rgb, a = key(e.from, t), b = key(e.to, t), k = e.strength ?? 1;
    if (u < -ch || u > Math.max(d + 2.5, .1 + (e.scar ?? 6))) return;
    const R = e.rnd;
    if (u < 0) {   // gathering: light is drawn into the hand
      const g = ss(seg(u, -ch, 0)); S.o.push([a[0], a[1], .035 * sz * (.3 + g), g * (.8 + .2 * Math.sin(t * 60)), c]); light(S, a, .5, g * 1.2 * k, c);
      for (let i = 0; i < 46; i++) { const ph = (R(i) + (u + ch) * (1.2 + R(i + 90))) % 1, r = (1 - ph) * (.1 + .13 * R(i + 50)) * sz, th = R(i + 20) * 6.283 + ph * 2.6; part(S, a[0] + Math.cos(th) * r, a[1] + Math.sin(th) * r, .014 * sz * (1 - ph * .5), .0022, th + .5, c, g * ph * 5, 0); }
      return;
    }
    const on = env(u, d, .05, .18), head = seg(u, 0, .1);
    if (on > 0) { S.b.push([a[0], a[1], b[0], b[1], .022 * sz * (.65 + .35 * on) * (1 + .5 * Math.exp(-u * 12)), head, on * k, (e.seed % 17) + .5, c]);
      S.o.push([a[0], a[1], .05 * sz, on, c]); light(S, a, .6, on * 1.6 * k, c); shake(S, .0035 * on * k); }
    const v = u - .1; if (v < 0) return;   // impact
    hurt(S, e, t, v, key(e.to, e.t + .1), a, { burn: true });
    const hit = Math.exp(-v * 7) + .55 * on, th0 = Math.atan2(a[1] - b[1], a[0] - b[0]);
    S.o.push([b[0], b[1], .075 * sz * (1 + .25 * Math.sin(t * 47)), hit, c]); light(S, b, .75, hit * 2.6 * k, c);
    S.flash += .22 * Math.exp(-v * 16) * k; shake(S, .02 * Math.exp(-v * 5) * k);
    if (v < .7) S.w.push([b[0], b[1], .03 + .75 * eo(v / .7), .022 * (1 - v / .7) * k, 1, .05]);
    for (let i = 0; i < 190; i++) { const born = R(i) < .35 ? 0 : R(i) * (d - .1), q = v - born, life = .3 + .6 * R(i + 300); if (q < 0 || q > life) continue;
      const th = th0 + (R(i + 600) - .5) * 3.5, sp = (.35 + 1.15 * R(i + 900) ** 2) * sz, dr = (1 - Math.exp(-q * 3)) / 3, x = b[0] + Math.cos(th) * sp * dr, y = b[1] + Math.sin(th) * sp * dr + .55 * q * q;
      const vx = Math.cos(th) * sp * Math.exp(-q * 3), vy = Math.sin(th) * sp * Math.exp(-q * 3) + 1.1 * q, f = 1 - q / life; part(S, x, y, .006 + Math.hypot(vx, vy) * .022, .0022 * (.6 + R(i + 40)), Math.atan2(vy, vx), [lerp(c[0], 1, f * .6), lerp(c[1], 1, f * .6), lerp(c[2], 1, f * .6)], f * 7, 0); }
    for (let i = 0; i < 26; i++) { const q = v - R(i) * d * .8, life = 1 + R(i + 11) * 1.1; if (q < 0 || q > life) continue; const f = q / life; part(S, b[0] + (R(i + 5) - .5) * .12 * sz + (R(i + 6) - .5) * .16 * f, b[1] + (R(i + 7) - .5) * .08 - .2 * f, (.045 + .11 * f) * sz, (.045 + .11 * f) * sz, R(i + 8) * 6 + f, [.16, .16, .18], .42 * seg(f, 0, .12) * (1 - f) ** 1.4, 1, R(i + 9)); }
  },

  // Lightning power. at = the body; a strike from the sky at t, then arcs around the body for dur. from (default above the frame), size (body height), strike: false for arcs only
  lightning(e, u, t, S) {
    const d = e.dur ?? 2, c = e.rgb, at = key(e.at, t), sz = e.size ?? .5, k = e.strength ?? 1; if (u < 0 || u > d) return;
    const from = e.from ? key(e.from, t) : [at[0] + .12, -.05], st = Math.floor(t * 15), rnd = mulberry(e.seed * 977 + st * 31);
    const foot = [at[0], at[1] + sz * .5], top = [at[0], at[1] - sz * .45];
    if (e.strike !== false && u < .42) {
      const f = u < .09 ? 1 : u < .15 ? .25 : 1 - seg(u, .15, .42), w = .0042 * k * (.5 + .5 * f);
      if (f > .1) { bolt(gL, from, top, rnd, .16, w, e.color, 4); bolt(gL, top, foot, rnd, .12, w * .7, e.color, 2); }
      S.flash += .3 * f * k; light(S, top, 1.1, 4.5 * f * k, c); S.o.push([top[0], top[1], .06, f, c]); shake(S, .014 * f * k);
      if (u < .4) S.w.push([foot[0], foot[1], .02 + .7 * eo(u / .4), .012 * (1 - u / .4), .3, .05]);
    }
    const on = env(u, d, .05, .35), fl = .55 + .45 * vnoise(t * 17 + e.seed);
    for (let i = 0; i < 5; i++) { if (rnd() > .25 + .7 * on) continue;   // arcs crawl over the body
      const y0 = rnd(), y1 = clamp(y0 + (rnd() - .5) * .7), s = rnd() < .5 ? -1 : 1, wd = sz * .2;
      bolt(gL, [at[0] + s * wd * (.2 + rnd() * .7), at[1] + (y0 - .5) * sz], [at[0] - s * wd * rnd(), at[1] + (y1 - .5) * sz], rnd, .3, .0016 * k * on, e.color, 1); }
    if (rnd() < .5 * on) { const s = rnd() < .5 ? -1 : 1; bolt(gL, [at[0] + s * sz * .12, at[1] + (rnd() - .3) * sz * .6], [at[0] + s * sz * (.45 + rnd() * .5), foot[1] + (rnd() - .5) * .04], rnd, .2, .002 * k, e.color, 2); }
    light(S, at, .62, (.9 + fl) * on * k, c);
    for (let i = 0; i < 70; i++) { const ph = (e.rnd(i) + u * (.5 + e.rnd(i + 70) * .7)) % 1, a = e.rnd(i + 140) * 6.283 + ph * 2; part(S, at[0] + Math.cos(a) * sz * .3 * (.5 + ph * .6), foot[1] - ph * sz * 1.05 + Math.sin(a) * .02, .006, .0016, -1.57, c, on * 4 * Math.sin(ph * 3.14), 0); }
  },

  // Portal. at, size (radius), dur (open time, opening and closing included), inside (a picture in the project folder; default: deep space)
  portal(e, u, t, S) {
    const d = e.dur ?? 4, c = e.rgb, at = key(e.at, t), k = e.strength ?? 1; if (u < 0 || u > d + 1) return;
    if (e.sparks) {   // a ring of sparks: they fly off the rim along its turn and fall
      const g0 = (1 - Math.pow(1 - seg(u, 0, .9), 3)) * (1 - ss(seg(u, d - .55, d))), R0 = (e.size ?? .28) * g0, n = 420; light(S, at, R0 * 2, 1.2 * g0 * k, c);
      for (let i = 0; i < n; i++) { const born = e.rnd(i) * (d + .2), q = u - born, life = .25 + .5 * e.rnd(i + 900); if (q < 0 || q > life) continue; const r0 = (e.size ?? .28) * (1 - Math.pow(1 - seg(born, 0, .9), 3)) * (1 - ss(seg(born, d - .55, d))); if (r0 < .01) continue;
        const a = e.rnd(i + 450) * 6.283 + born * 7, sp = .5 + .7 * e.rnd(i + 1300), vx = -Math.sin(a) * sp, vy = Math.cos(a) * sp * .9, x = at[0] + Math.cos(a) * r0 + vx * q, y = at[1] + Math.sin(a) * r0 + vy * q + .9 * q * q, f = 1 - q / life;
        part(S, x, y, .008 + .02 * sp * f, .0022, Math.atan2(vy + 1.8 * q, vx), [1, lerp(c[1], 1, f * .5), lerp(c[2], .7, f * .4)], f * 6 * k, 0); }
    }
    if (u > d) return;
    const op = seg(u, 0, .9), cl = seg(u, d - .55, d), g = (op < 1 ? 1 - Math.pow(1 - op, 3) * Math.cos(op * 5) : 1) * (1 - cl * cl * (3 - 2 * cl)), R = (e.size ?? .28) * g;
    if (R < .002) return; S.port.push([at[0], at[1], R, u * 2.4, c, (1 + .8 * (1 - op) + cl) * k]);
    light(S, at, R * 2.6 + .05, 1.5 * g * k, c);
    if (u < .5) S.w.push([at[0], at[1], R * 1.2 + u * .5, .012 * (1 - u / .5), 1, .05]);
    S.flash += .05 * Math.exp(-u * 9) + .07 * Math.exp(-Math.pow((u - d + .06) * 14, 2));
    for (let i = 0; i < 230; i++) { const sp = .5 + e.rnd(i) * .8, ph = (e.rnd(i + 250) + u * sp) % 1, a = e.rnd(i + 500) * 6.283 + u * 1.5 + ph * 1.5, out = e.rnd(i + 750) < .3;
      const r = R * (out ? 1 + ph * .45 : 1.5 - ph * .5), th = a + (out ? .5 : 2); part(S, at[0] + Math.cos(a) * r, at[1] + Math.sin(a) * r, .011 * (.4 + e.rnd(i + 30)), .0018, th, [lerp(c[0], 1, .3), lerp(c[1], 1, .3), lerp(c[2], 1, .3)], Math.sin(ph * 3.14) * 4.5 * g * k, 0); }
  },

  // Ground slam. at = the point of impact on the ground, size, dur (how long the cracks stay), dust (colour), color (light in the cracks)
  slam(e, u, t, S) {
    const c = e.rgb, at = key(e.at, e.t), sz = e.size ?? 1, k = e.strength ?? 1, sq = e.flat ?? .26, d = e.dur ?? 3, R = e.rnd; if (u < 0 || u > Math.max(d, 3.2)) return;
    S.flash += .16 * Math.exp(-u * 18) * k; shake(S, .034 * Math.exp(-u * 3.2) * k); light(S, at, .8 * sz, 3 * Math.exp(-u * 3) * k, c);
    if (u < .85) S.w.push([at[0], at[1], .03 + 1.15 * sz * eo(u / .85), .035 * (1 - u / .85) * k, sq, .07]);
    if (u < .28) S.o.push([at[0], at[1], .07 * sz, 1 - u / .28, c]);
    // cracks: jagged spokes on the ground plane, dark with light inside that cools down
    const gr = eo(seg(u, 0, .16)), al = 1 - seg(u, d - .6, d), hot = Math.exp(-u * 2.6) * al;
    if (al > 0) e.cracks.forEach(ln => { const n = Math.max(2, Math.ceil(ln.pts.length * clamp(gr * 1.5 - ln.delay)));
      if (gr * 1.5 <= ln.delay) return;
      for (const [g, st, w, a] of [[gD, '#000', ln.w * 2.1, .88 * al], [gL, e.color, ln.w * .8, hot * .5], [gL, '#fff', ln.w * .25, hot * .35]]) { g.lineJoin = g.lineCap = 'round'; g.strokeStyle = st; g.globalAlpha = a;
        for (let i = 1; i < n; i++) { const p = ln.pts[i - 1], q = ln.pts[i]; g.lineWidth = Math.max(.6, px(w) * (1 - i / ln.pts.length * .85)); g.beginPath(); g.moveTo(px(at[0] + p[0] * sz), px(at[1] + p[1] * sz * sq)); g.lineTo(px(at[0] + q[0] * sz), px(at[1] + q[1] * sz * sq)); g.stroke(); } g.globalAlpha = 1; } });
    const dc = e.dustRgb;
    for (let i = 0; i < 120; i++) { const q = u - R(i) * .12, life = 1.1 + R(i + 120) * 1.9; if (q < 0 || q > life) continue; const f = q / life, a = R(i + 240) * 6.283, reach = (.1 + .42 * R(i + 360)) * sz * (1 - Math.exp(-q * 4)), s = (.035 + (.05 + .09 * R(i + 480)) * Math.sqrt(f)) * sz;
      part(S, at[0] + Math.cos(a) * reach, at[1] + Math.sin(a) * reach * sq - s * .5 - (.03 + .1 * R(i + 600)) * f * sz, s * 1.25, s, R(i + 720) * .8 - .4, dc, .72 * seg(q, 0, .07) * (1 - f) ** 1.6, 1, R(i + 840)); }
    for (let i = 0; i < 90; i++) { const a = R(i + 50) * 6.283, v = (.15 + .55 * R(i + 150)) * sz, vy = (.45 + 1.1 * R(i + 250)) * Math.sqrt(sz), T = 2 * vy / 2.2, q = Math.min(u, T), x = at[0] + Math.cos(a) * v * q, y = at[1] + Math.sin(a) * v * q * sq - vy * q + 1.1 * q * q, s = (.0025 + .006 * R(i + 350) ** 2) * Math.sqrt(sz), sh = .2 + .5 * R(i + 450);
      part(S, x, y, s * 1.3, s, R(i + 550) * 6 + q * 12 * (R(i + 650) - .5), dc.map(z => z * sh), (1 - seg(u, d - .8, d - .1)) * 1, 2); }
    for (let i = 0; i < 70; i++) { const life = .25 + R(i + 33) * .6; if (u > life) break; const a = -R(i + 133) * 3.14, v = .5 + R(i + 233), f = 1 - u / life; part(S, at[0] + Math.cos(a) * v * u * .7, at[1] + Math.sin(a) * v * u * .7 + 1.1 * u * u, .012, .002, Math.atan2(Math.sin(a) * v + 2.2 * u, Math.cos(a) * v), c, f * 6, 0); }
  },

  // Disintegration. box [x0, y0, x1, y1] around the subject, plate (a time in the clip, or a picture, showing the same view without them), dur, wind [x, y]
  disintegrate(e, u, t, S) {
    const d = e.dur ?? 2.5; if (u < 0) return; const prog = u / d, b = e.box;
    S.dis = { e, prog: Math.min(1.1, prog), box: [b[0] * ASP, b[1], b[2] * ASP, b[3]] };
    const w = e.wind ?? [.35, -.22], P = e.bits;
    for (let i = 0; i < P.length; i++) { const q = P[i], age = u - q.r * d, life = .8 + q.s * 1.5; if (age < 0 || age > life) continue;
      const f = age / life, g = age * age * .55 + age * .06, wob = .05 * f, x = q.x + w[0] * g * (.5 + q.s) + (vnoise(q.y * 9 + age * 1.7 + q.s * 5) - .5) * wob * 3, y = q.y + w[1] * g * (.5 + q.k) + (vnoise(q.x * 9 + age * 1.9 + q.k * 7) - .5) * wob * 3;
      const sz = e.cell * (.75 - .5 * f); part(S, x, y, sz, sz * (.6 + .4 * q.k), q.s * 6 + age * 4 * (q.k - .5), q.c, 1 - seg(f, .55, 1), 2);
      if (q.k > .8) part(S, x, y, .0035, .0035, 0, e.rgb, (1 - f) ** 2 * 3.5, 0); }
  },

  // Force field. at, size (radius), dur, hits [[time, x, y], …], ground (the height where it meets the floor: makes it a dome)
  forcefield(e, u, t, S) {
    const d = e.dur ?? 4, c = e.rgb, at = key(e.at, t), R = e.size ?? .3, k = e.strength ?? 1; if (u < 0 || u > d) return;
    const op = ss(seg(u, 0, .55)) * (1 - ss(seg(u, d - .45, d))), i = S.f.length; if (i > 1) return;
    S.f.push([at[0], at[1], R, op, c.map(v => v * k), e.ground ?? 0]); light(S, [at[0], e.ground ?? at[1]], R * 1.5, .45 * op * k, c);
    for (const [j, h] of (e.hits ?? []).entries()) { const a = t - h[0], x = h[1] * ASP, y = h[2]; if (a < 0 || a > 1.8) continue;
      if (S.h.length < 8) S.h.push([x, y, a, i]); const f = Math.exp(-a * 8); light(S, [x, y], .5, 2 * f * k, c); shake(S, .012 * f * k); S.flash += .06 * f * k;
      const th0 = Math.atan2(y - at[1], x - at[0]); for (let n = 0; n < 60; n++) { const m = n + j * 70, life = .25 + e.rnd(m) * .5; if (a > life) continue; const th = th0 + (e.rnd(m + 400) - .5) * 2.8, v = .25 + .9 * e.rnd(m + 800), q = 1 - a / life;
        part(S, x + Math.cos(th) * v * a * .7, y + Math.sin(th) * v * a * .7 + .8 * a * a, .012, .0019, Math.atan2(Math.sin(th) * v + 1.6 * a, Math.cos(th) * v), [lerp(c[0], 1, .4), lerp(c[1], 1, .4), lerp(c[2], 1, .4)], q * 6, 0); } }
  },

  // Teleport. box around the person, to [x, y] where their feet land, plate (the same view without them), gap (seconds away), scale (size there), dur (then they jump back; default: they stay)
  teleport(e, u, t, S) {
    if (u < 0) return; const b = e.box, gap = e.gap ?? .25, k = e.strength ?? 1, c = e.rgb, A = [e.mid, b[3]], B = [e.to[0] * ASP, e.to[1]], sc = e.scale ?? 1, hh = (b[3] - b[1]) * .5;
    const leave = v => v < 0 ? [1, 0, 1, 0] : v < .2 ? [lerp(1, .05, ss(v / .2)), seg(v, 0, .09), 1, 0] : [1, 0, 0, 0], come = v => v < 0 ? [1, 0, 0, 0] : [lerp(.05, 1, eo(seg(v, 0, .16))), 1 - seg(v, .04, .42), 1, 0];
    const T1 = .2 + gap, v = e.dur == null ? -9 : u - e.dur; if (v > T1 + 2.2) return;
    const a = v < T1 ? leave(u) : come(v - T1), z = v < 0 ? come(u - T1) : leave(v); S.tp = { e, a, z, box: [b[0] * ASP, b[1], b[2] * ASP, b[3]], to: [B[0] - A[0], B[1] - A[1], sc, v < T1 + .42 ? 1 : 0] };
    for (const [w, P, s, out, sd] of [[u, A, 1, 1, 0], [u - T1, B, sc, 0, 200], [v, B, sc, 1, 400], [v - T1, A, 1, 0, 600]]) { if (w < 0 || w > 2.2) continue; const h = hh * s, m = [P[0], P[1] - h], R = e.rnd, f = Math.exp(-Math.pow((w - (out ? .16 : .03)) * 9, 2));
      S.o.push([m[0], m[1], Math.min(.13, h * .5), f * k, c]); light(S, m, .6, 2.6 * f * k, c); S.flash += .09 * f * k; shake(S, .007 * f * k);
      if (w > .1 && w < .6) S.w.push([m[0], m[1], .02 + .5 * eo((w - .1) / .5), .014 * (1 - (w - .1) / .5), 1, .04]);
      for (let i = 0; i < 26; i++) { const x = m[0] + (R(i + sd) - .5) * h * .55, l = h * (.5 + R(i + sd + 50)) * Math.max(0, 1 - w * 2.6), y = m[1] + (R(i + sd + 80) - .5) * h * 1.3 - w * h * 1.5; part(S, x, y, l, .0022, 1.5708, c, f * 2 + 2.5 * Math.max(0, .35 - w), 0); }
      for (let i = 0; i < 70; i++) { const life = .4 + R(i + sd + 110) * .9, q = w - .08; if (q < 0 || q > life) continue; const th = R(i + sd + 190) * 6.283, r = h * (.2 + R(i + sd + 270) * 1.1) * (1 - Math.exp(-q * 4)); part(S, m[0] + Math.cos(th) * r * .8, m[1] + Math.sin(th) * r * 1.1 - q * q * .05, .0045, .0024, th, c, (1 - q / life) * 5, 0); }
      for (let i = 0; i < 34; i++) { const life = .8 + R(i + sd + 300) * 1.2, q = w - .06; if (q < 0 || q > life) continue; const g = q / life, th = R(i + sd + 340) * 6.283, r = h * .55 * (1 - Math.exp(-q * 3)) * R(i + sd + 380), z2 = h * (.2 + .42 * Math.sqrt(g)); part(S, m[0] + Math.cos(th) * r, m[1] + (R(i + sd + 420) - .5) * h * 1.5 - .04 * g, z2, z2, th + g, e.smokeRgb, .5 * Math.min(1, k) * seg(q, 0, .06) * (1 - g) ** 1.6, 1, R(i + sd + 460)); } }
  },

  // Super speed. The person runs through the picture; plate = the same view without them. trail (seconds of afterimages), dur
  speed(e, u, t, S) {
    const d = e.dur ?? 2, k = (e.strength ?? 1) * env(u, d, .1, .3); if (u < 0 || u > d || k <= 0) return; const tr = e.trail ?? .4, c = e.rgb;
    S.ec = { e, k, times: [1, 2, 3, 4, 5].map(i => Math.max(e.t, t - tr * i / 5)) };
    const now = S.where[0], path = S.where.filter(Boolean); if (!now || path.length < 3) return; const last = path[path.length - 1], run = Math.hypot(now[0] - last[0], now[1] - last[1]); if (run < .03) return;
    const rnd = mulberry(e.seed * 533 + Math.floor(t * 20) * 17), h = now[2]; light(S, now, .5, 1.1 * k, c);
    for (let i = 0; i < 5; i++) { const o = (rnd() - .5) * h * .85; for (let j = 1; j < path.length; j++) if (rnd() < 1.1 - j * .14) { const a = path[j - 1], b = path[j], q = (rnd() - .5) * h * .18; bolt(gL, [a[0], a[1] + o], [b[0], b[1] + o + q], rnd, .13, .0026 * k * (1 - j / 7), e.color, j < 3 ? 1 : 0); } }
    const dir = Math.atan2(now[1] - last[1], now[0] - last[0]); for (let i = 0; i < 60; i++) { const g = rnd(), p = path[Math.floor(g * (path.length - .01))]; part(S, p[0] + (rnd() - .5) * h * .3, p[1] + (rnd() - .5) * h, .02 + .05 * rnd(), .0016, dir, c, (1 - g) * 3 * k, 0); }
  },

  // Hologram screen. at (its middle), size (height), dur, title, lines ["…"], tilt (−1…1, turns it to the side)
  hologram(e, u, t, S) {
    const d = e.dur ?? 4, at = key(e.at, t), h = e.size ?? .3, w = h * 1.55, k = (e.strength ?? 1) * env(u, d, .12, .2); if (u < 0 || u > d) return; const op = eo(seg(u, 0, .35)) * (1 - ss(seg(u, d - .25, d))), tl = e.tilt ?? .25, g = gL;
    const fk = (.86 + .14 * vnoise(t * 22 + e.seed)) * (vnoise(t * 7 + 40) > .93 ? .55 : 1), A = v => { g.globalAlpha = clamp(v * k * fk); }; light(S, at, h * 1.6, .7 * k, e.rgb);
    g.save(); g.transform(px(h) * (1 - Math.abs(tl) * .3), px(h) * tl * .22, 0, px(h) * Math.max(.02, op), px(at[0]), px(at[1])); const W2 = w / h / 2; g.strokeStyle = g.fillStyle = e.color; g.lineCap = 'butt';
    const line = (x0, y0, x1, y1) => { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }, arc = (x, y, r, a, b) => { g.beginPath(); g.arc(x, y, r, a, b); g.stroke(); };
    A(.07); g.fillRect(-W2, -.5, W2 * 2, 1); A(.06); for (let i = 0; i < 40; i++) g.fillRect(-W2, -.5 + ((i / 40 + t * .05) % 1), W2 * 2, .006);
    A(.34); g.lineWidth = .006; g.strokeRect(-W2, -.5, W2 * 2, 1); A(.8); g.lineWidth = .014; for (const x of [-1, 1]) for (const y of [-1, 1]) { line(x * W2, y * .5, x * (W2 - .12), y * .5); line(x * W2, y * .5, x * W2, y * .38); }
    const cx = -W2 + .36, cy = .04; g.lineWidth = .01; A(.6); for (const [r, s, n] of [[.25, .9, 3], [.2, -1.5, 2], [.14, 2.4, 4]]) for (let i = 0; i < n; i++) arc(cx, cy, r, t * s + i / n * 6.283, t * s + (i + .62) / n * 6.283);
    A(.5); g.lineWidth = .006; for (let i = 0; i < 48; i++) { const a = i / 48 * 6.283, q = i % 4 ? .28 : .27; line(cx + Math.cos(a) * q, cy + Math.sin(a) * q, cx + Math.cos(a) * .3, cy + Math.sin(a) * .3); } A(.75); const sw = t * 1.9; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, .12, sw, sw + .9); g.fill();
    g.textBaseline = 'middle'; const type = (s, x, y, from) => { const n = Math.floor(Math.max(0, u - from) * 32); if (n > 0) { g.save(); g.translate(x, y); g.scale(.01, .01); g.fillText(s.slice(0, n), 0, 0); g.restore(); } };
    g.fillStyle = '#dff8ff'; A(.42); g.font = '700 10px Consolas, Menlo, monospace'; type(e.title ?? 'SCANNING', -W2 + .07, -.4, .2); A(.4); g.lineWidth = .005; line(-W2 + .07, -.33, W2 - .07, -.33);
    g.font = '700 8px Consolas, Menlo, monospace'; A(.38); (e.lines ?? ['POWER   98%', 'SHIELD  READY', 'TARGET  LOCKED']).slice(0, 4).forEach((s, i) => type(s, -.02, -.22 + i * .115, .45 + i * .22)); g.fillStyle = e.color;
    for (let i = 0; i < 16; i++) { const v = .03 + .13 * vnoise(t * 3 + i * 5.3); A(.6); g.fillRect(.03 + i * .042, .42 - v, .026, v); } g.restore(); g.globalAlpha = 1;
  },

  // Magic circle. at (its middle), size (radius), dur, flat (1 faces the camera, about 0.26 lies on the ground)
  magic(e, u, t, S) {
    const d = e.dur ?? 3, at = key(e.at, t), R = e.size ?? .25, fl = e.flat ?? 1, k = (e.strength ?? 1) * env(u, d, .15, .4); if (u < 0 || u > d) return; const c = e.rgb, op = eo(seg(u, 0, .8)), g = gL, end = seg(u, d - .4, d);
    light(S, at, R * 2.4, 1.1 * k, c); if (u < .5) S.w.push([at[0], at[1], R * (.2 + 1.4 * eo(u / .5)), .012 * (1 - u / .5), fl, .05]);
    g.save(); g.transform(px(R) * (1 + .35 * end), 0, 0, px(R) * fl * (1 + .35 * end), px(at[0]), px(at[1])); g.strokeStyle = e.color; g.lineCap = g.lineJoin = 'round';
    const pass = (lw, al) => { g.globalAlpha = clamp(al * k); g.lineWidth = lw; const ring = (r, dir, from) => { const a = op * 6.283 * dir; g.beginPath(); g.arc(0, 0, r, from, from + a, dir < 0); g.stroke(); };
      ring(1, 1, t * .4); ring(.93, -1, -t * .4); ring(.7, 1, t * .9); ring(.34, -1, -t * 1.2); ring(.28, 1, t);
      const star = (n, s, r, rot) => { g.beginPath(); const m = n * op; for (let i = 0; i <= m; i++) { const a = rot + i * s / n * 6.283; i ? g.lineTo(Math.cos(a) * r, Math.sin(a) * r) : g.moveTo(Math.cos(a) * r, Math.sin(a) * r); } g.stroke(); }; star(7, 3, .7, t * .5); star(4, 1, .34, -t * .9);
      for (const [i, q] of e.runes.entries()) { if (i / e.runes.length > op) break; const a = i / e.runes.length * 6.283 - t * .35; g.save(); g.rotate(a); g.translate(0, -.815); g.scale(.062, .075); g.lineWidth = lw / .068; g.beginPath(); for (const [x0, y0, x1, y1] of q) { g.moveTo(x0, y0); g.lineTo(x1, y1); } g.stroke(); g.restore(); }
      for (let i = 0; i < 7; i++) { const a = t * .5 + i / 7 * 6.283; g.beginPath(); g.arc(Math.cos(a) * .7, Math.sin(a) * .7, .055 * op, 0, 6.283); g.stroke(); } };
    pass(.05, .16); pass(.016, .75); g.restore(); g.globalAlpha = 1;
    for (let i = 0; i < 120; i++) { const ph = (e.rnd(i) + u * (.35 + e.rnd(i + 130) * .5)) % 1, a = e.rnd(i + 260) * 6.283 + u * .8, r = R * Math.sqrt(e.rnd(i + 390)) * (fl > .6 ? 1 + ph * .25 : 1); part(S, at[0] + Math.cos(a) * r, at[1] + Math.sin(a) * r * fl - ph * R * (fl > .6 ? .25 : 1.5), .004, .003, 0, [lerp(c[0], 1, .3), lerp(c[1], 1, .3), lerp(c[2], 1, .3)], Math.sin(ph * 3.14) * 4 * k, 0); }
  },

  // Flame. at (its foot), size (height), width (default half of size), dur. Keyframe "at" to keep it on a hand
  flame(e, u, t, S) {
    const d = e.dur ?? 3, at = key(e.at, t), h = e.size ?? .2, w = e.width ?? h * .55, c = e.rgb, g = eo(seg(u, 0, .3)) * (1 - ss(seg(u, d - .35, d))), k = e.strength ?? 1; if (u < 0 || u > d || g < .01) return;
    if (S.k.length < 4) S.k.push([at[0], at[1], w, h * (.35 + .65 * g), c, g * k]); light(S, [at[0], at[1] - h * .35], h * 2.6, (1 + .5 * vnoise(t * 11 + e.seed)) * g * k, c);
    if (u < .3) S.flash += .04 * Math.exp(-u * 14) * k;
    for (let i = 0; i < 46; i++) { const sp = .5 + e.rnd(i) * .7, n = (e.rnd(i + 60) + u * sp) % 1, x = at[0] + (e.rnd(i + 120) - .5) * w * .7 + (vnoise(n * 4 + i * 3.1) - .5) * h * .5 * n; part(S, x, at[1] - n * h * 1.9, .0045, .0017, -1.57, [lerp(c[0], 1, .25), lerp(c[1], 1, .25), c[2]], (1 - n) * 4 * g * k * seg(n, 0, .1), 0); }
    if (e.smoke !== false) for (let i = 0; i < 12; i++) { const n = (e.rnd(i + 200) + u * .45) % 1; part(S, at[0] + (e.rnd(i + 230) - .5) * w * .5, at[1] - h * (.9 + n * 1.3), h * (.14 + .25 * n), h * (.14 + .25 * n), i + n, [.03, .03, .032], .22 * g * Math.sin(n * 3.14), 1, e.rnd(i + 260)); }
  },

  // Heat vision. at = between the eyes, to = what they burn (both may be keyframed), dur, gap (between the eyes), size
  eyebeam(e, u, t, S) {
    const d = e.dur ?? 2, c = e.rgb, at = key(e.at, t), to = key(e.to, t), k = e.strength ?? 1, sz = e.size ?? 1, gp = (e.gap ?? .02) / 2, R = e.rnd; if (u < -.35 || u > Math.max(d + 3, .07 + (e.scar ?? 6))) return; if (u > .07) hurt(S, e, t, u - .07, key(e.to, e.t + .07), at, { burn: true, size: .85 });
    const eye = [[at[0] - gp, at[1]], [at[0] + gp, at[1]]], on = u < 0 ? 0 : env(u, d, .06, .2), glow = u < 0 ? ss(seg(u, -.35, 0)) : on;
    for (const p of eye) { S.o.push([p[0], p[1], .012 * sz * (.5 + glow), glow * (.85 + .15 * Math.sin(t * 70)), c]); } light(S, at, .25, 1.3 * glow * k, c);
    if (on > 0) { const head = seg(u, 0, .07); for (const [j, p] of eye.entries()) S.b.push([p[0], p[1], to[0] + (j - .5) * .012, to[1], .0085 * sz * (.7 + .3 * on), head, on * k, (e.seed % 13) + j * 3.7, c]); shake(S, .004 * on * k); if (head >= 1) { light(S, to, .5, 2.2 * on * k, c); S.o.push([to[0], to[1], .045 * sz * (1 + .2 * Math.sin(t * 53)), on, c]); } }
    // what it burns: a black mark that glows, then cools, along everything the beams touched
    const v = Math.min(u, d) - .07; if (v <= 0) return; const cool = Math.exp(-Math.max(0, u - d) * 1.1), fade = 1 - seg(u, d + 1.5, d + 3);
    for (let n = 0, s = Math.max(0, v - 1.2); n < 24; n++) { const w = e.t + .07 + s + (v - s) * n / 23, q = moved(e, key(e.to, w), w, t), age = u - (w - e.t), hot = Math.exp(-age * 1.6) * cool;
      gD.fillStyle = '#000'; gD.globalAlpha = .5 * fade; gD.beginPath(); gD.ellipse(px(q[0]), px(q[1]), px(.013 * sz), px(.008 * sz), 0, 0, 6.283); gD.fill();
      gL.globalAlpha = clamp(hot) * fade; gL.fillStyle = e.color; gL.beginPath(); gL.ellipse(px(q[0]), px(q[1]), px(.008 * sz), px(.005 * sz), 0, 0, 6.283); gL.fill(); }
    gL.globalAlpha = gD.globalAlpha = 1;
    for (let i = 0; i < 120; i++) { const born = R(i) * Math.max(.01, Math.min(u, d) - .07), q = u - .07 - born, life = .25 + .45 * R(i + 200); if (q < 0 || q > life) continue; const o = key(e.to, e.t + .07 + born), th = -1.57 + (R(i + 400) - .5) * 3, sp = .3 + .9 * R(i + 600), f = 1 - q / life;
      part(S, o[0] + Math.cos(th) * sp * q * .6, o[1] + Math.sin(th) * sp * q * .6 + 1.2 * q * q, .01, .0018, Math.atan2(Math.sin(th) * sp + 2.4 * q, Math.cos(th) * sp), [1, lerp(c[1], 1, f * .5), c[2]], f * 6 * k, 0); }
    for (let i = 0; i < 22; i++) { const born = R(i + 900) * Math.max(.01, Math.min(u, d)), q = u - born, life = 1.2 + R(i + 950); if (q < 0 || q > life) continue; const o = key(e.to, e.t + born), f = q / life, s = (.03 + .08 * f) * sz;
      part(S, o[0] + (R(i + 970) - .5) * .05, o[1] - .03 - .22 * f, s, s, R(i + 990) * 6 + f, [.12, .11, .11], .4 * seg(f, 0, .1) * (1 - f) ** 1.5, 1, R(i + 999)); }
  },

  // Web shot. from (the wrist), to (where it sticks), t = it fires, dur (how long the line stays), size (of the splat)
  web(e, u, t, S) {
    const d = e.dur ?? 2.5, a = key(e.from, t), b = key(e.to, t), sz = e.size ?? 1, R = e.rnd; if (u < 0 || u > d + .4) return;   // keyframe "to" and the web stays stuck to what it hit
    const fly = eo(seg(u, 0, .12)), al = 1 - seg(u, d, d + .4), tip = [lerp(a[0], b[0], fly), lerp(a[1], b[1], fly)], L = Math.hypot(tip[0] - a[0], tip[1] - a[1]), sag = u < .12 ? 0 : .025 * L * (1 - Math.exp(-(u - .12) * 6));
    const g = gP; g.lineCap = g.lineJoin = 'round';
    const strand = (o, w, col, al2) => { g.strokeStyle = col; g.globalAlpha = al * al2; g.lineWidth = Math.max(.7, px(w)); g.beginPath(); for (let i = 0; i <= 24; i++) { const s = i / 24, tw = Math.sin(s * 19 + o * 7 + u * 3) * .0016 * (1 - Math.abs(s - .5) * 2); const x = lerp(a[0], tip[0], s), y = lerp(a[1], tip[1], s) + Math.sin(s * 3.1416) * sag; i ? g.lineTo(px(x), px(y + tw + o * .0012)) : g.moveTo(px(x), px(y)); } g.stroke(); };
    strand(0, .0065, '#1a1d22', .35); for (let j = 0; j < 3; j++) strand(j - 1, .0024, '#f4f6f8', .95); light(S, tip, .15, .25, [1, 1, 1]);
    if (u < .12) { for (let i = 0; i < 10; i++) part(S, tip[0] + (R(i) - .5) * .01, tip[1] + (R(i + 20) - .5) * .01, .012, .0015, Math.atan2(b[1] - a[1], b[0] - a[0]), [1, 1, 1], .6, 0); return; }
    hurt(S, e, t, u - .12, key(e.to, e.t + .12), a, { bits: 8, size: .6, k: .5, rgb: [1, 1, 1], smokeRgb: [.75, .77, .8] });
    const v = u - .12, op = eo(seg(v, 0, .1)), r0 = .055 * sz * op; shake(S, .006 * Math.exp(-v * 9));
    g.strokeStyle = '#f4f6f8'; g.globalAlpha = al * .92; g.lineWidth = Math.max(.7, px(.0022));
    const n = 9, ang = i => i / n * 6.283 + R(i + 50) * .4, rad = i => r0 * (.75 + .45 * R(i + 70));
    for (let i = 0; i < n; i++) { g.beginPath(); g.moveTo(px(b[0]), px(b[1])); g.lineTo(px(b[0] + Math.cos(ang(i)) * rad(i)), px(b[1] + Math.sin(ang(i)) * rad(i) * .8)); g.stroke(); }
    for (const f of [.3, .55, .8]) { g.beginPath(); for (let i = 0; i <= n; i++) { const m = i % n, x = b[0] + Math.cos(ang(m)) * rad(m) * f, y = b[1] + Math.sin(ang(m)) * rad(m) * f * .8; if (!i) g.moveTo(px(x), px(y)); else { const pm = (i - 1) % n, cx = b[0] + Math.cos((ang(pm) + ang(m) + (m ? 0 : 6.283)) / 2) * rad(m) * f * .78, cy = b[1] + Math.sin((ang(pm) + ang(m) + (m ? 0 : 6.283)) / 2) * rad(m) * f * .62; g.quadraticCurveTo(px(cx), px(cy), px(x), px(y)); } } g.stroke(); }
    g.globalAlpha = 1;
  },

  // Ice. from (the hand), to (where it freezes), t, dur (how long the ice stays), size
  ice(e, u, t, S) {
    const sh = e.shatter ?? 1e9, d = Math.min(e.dur ?? 3, sh), c = e.rgb, a = key(e.from, t), b = key(e.to, t), sz = e.size ?? 1, k = e.strength ?? 1, R = e.rnd, beam = e.beam ?? 1; if (u < 0 || u > d + (sh < 1e9 ? 3 : .8)) return;
    if (u > sh) { const v = u - sh, n = 130; shake(S, .02 * Math.exp(-v * 6)); light(S, b, .5, 2 * Math.exp(-v * 9), c); if (v < .5) S.w.push([b[0], b[1], .03 + .5 * eo(v / .5), .02 * (1 - v / .5), .5, .05]);   // it bursts
      for (let i = 0; i < n; i++) { const th = -1.57 + (R(i) - .5) * 2.9, sp = (.25 + .95 * R(i + 140)) * Math.sqrt(sz), vy = Math.sin(th) * sp * .8, T = (-vy + Math.sqrt(Math.max(0, vy * vy + 4.4 * (.02 + .09 * R(i + 980))))) / 2.2, q = Math.min(v, T), s = (.0025 + .0075 * R(i + 280) ** 2) * sz, f = (.85 - .4 * R(i + 33)) * (1 - seg(v, 1 + R(i + 77), 2.2 + .7 * R(i + 77))); part(S, b[0] + (R(i + 420) - .5) * .16 * sz + Math.cos(th) * sp * q, b[1] - .03 + vy * q + 1.1 * q * q, s * (1.6 + 2 * R(i + 610)), s * .7, R(i + 700) * 6 + q * 9 * (R(i + 840) - .5), [.2 + .5 * R(i + 900), .5 + .35 * R(i + 900), .8 + .2 * R(i + 900)], f, 2); if (i < 50) part(S, b[0] + Math.cos(th) * sp * q * .8, b[1] + Math.sin(th) * sp * q * .8 + .8 * q * q, .006, .004, th, [.8, .95, 1], Math.exp(-v * 3) * 4, 0); }
      for (let i = 0; i < 20; i++) { const l = .8 + R(i + 60), g = v / l; if (g > 1) continue; const s = (.05 + .1 * Math.sqrt(g)) * sz; part(S, b[0] + (R(i + 90) - .5) * .5 * sz * Math.sqrt(g), b[1] - .05 - .1 * g * R(i + 30), s * 1.4, s, i, [.8, .9, 1], .5 * (1 - g) ** 1.5, 1, R(i + 10)); } return; }
    if (u > .1) hurt(S, e, t, u - .1, key(e.to, e.t + .1), a, { bits: 0, size: .7, smokeRgb: [.8, .9, 1] });
    const on = env(u, beam, .05, .2); if (on > 0) { S.b.push([a[0], a[1], b[0], b[1], .011 * sz * (.6 + .4 * on), seg(u, 0, .1), on * .8 * k, (e.seed % 11) + .3, c]); light(S, a, .4, .8 * on * k, c);
      for (let i = 0; i < 60; i++) { const s = (R(i) + u * (1.4 + R(i + 60))) % 1, x = lerp(a[0], b[0], s) + (R(i + 120) - .5) * .03, y = lerp(a[1], b[1], s) + (R(i + 180) - .5) * .03; part(S, x, y, .005, .004, R(i) * 6, [.85, .95, 1], on * 3, 0); } }
    const gr = eo(seg(u, .08, .08 + beam * .9)), melt = seg(u, d, d + .8); light(S, b, .45 * sz, .8 * gr * (1 - melt) * k, c); if (gr <= 0) return;
    const g = gP, fl = e.flat ?? .35;   // frost on the ground, then crystals growing out of it
    const fr = g.createRadialGradient(px(b[0]), px(b[1]), 0, px(b[0]), px(b[1]), px(.17 * sz * gr)); fr.addColorStop(0, 'rgba(232,246,255,.85)'); fr.addColorStop(.6, 'rgba(190,226,248,.45)'); fr.addColorStop(1, 'rgba(190,226,248,0)');
    g.save(); g.globalAlpha = 1 - melt; g.translate(px(b[0]), px(b[1])); g.scale(1, fl); g.translate(-px(b[0]), -px(b[1])); g.fillStyle = fr; g.beginPath(); g.arc(px(b[0]), px(b[1]), px(.17 * sz * gr), 0, 6.283); g.fill(); g.restore();
    for (const s of e.shards) { const q = clamp((gr - s.delay) / (1 - s.delay)); if (q <= 0) continue; const L = s.len * sz * eo(q) * (1 - melt * .6), x = b[0] + s.x * sz, y = b[1] + s.y * sz * fl, ca = Math.cos(s.ang), sa = Math.sin(s.ang), w = s.w * sz * (.4 + .6 * q);
      const P = [[x - ca * w, y - sa * w * .4], [x + ca * w, y + sa * w * .4], [x + Math.cos(s.ang - 1.57) * L * .15 + ca * w * .3, y + Math.sin(s.ang - 1.57) * L * .9], [x + Math.cos(s.ang - 1.57) * L * .2, y + Math.sin(s.ang - 1.57) * L]].map(p => [px(p[0]), px(p[1])]);
      const lg = g.createLinearGradient(P[0][0], P[0][1], P[3][0], P[3][1]); lg.addColorStop(0, 'rgba(120,180,220,.8)'); lg.addColorStop(.5, 'rgba(205,238,255,.66)'); lg.addColorStop(1, 'rgba(245,252,255,.9)');
      g.globalAlpha = 1 - melt; g.fillStyle = lg; g.beginPath(); g.moveTo(...P[0]); g.lineTo(...P[1]); g.lineTo(...P[2]); g.lineTo(...P[3]); g.closePath(); g.fill(); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = Math.max(.6, px(.0012)); g.beginPath(); g.moveTo(...P[0]); g.lineTo(...P[3]); g.stroke();
      if (R(Math.floor(t * 8) + s.i * 7) > .9) part(S, (P[3][0]) / H, (P[3][1]) / H, .01, .01, .78, [1, 1, 1], 2.5 * (1 - melt), 0); }
    g.globalAlpha = 1;
    for (let i = 0; i < 26; i++) { const q = u - .1 - R(i + 300) * beam, life = 1.4 + R(i + 330); if (q < 0 || q > life) continue; const f = q / life, s = (.04 + .07 * f) * sz; part(S, b[0] + (R(i + 360) - .5) * .25 * sz, b[1] - .02 - .06 * f, s * 1.4, s, 0, [.8, .9, 1], .35 * seg(f, 0, .15) * (1 - f) ** 1.5, 1, R(i + 390)); }
  },

  // Power-up aura. at = the middle of the body, size (body height), dur. Put it "behind" the person (after cut) for an outline of light around them
  aura(e, u, t, S) {
    const d = e.dur ?? 3, c = e.rgb, at = key(e.at, t), h = e.size ?? .55, k = (e.strength ?? 1), R = e.rnd, on = env(u, d, .25, .5); if (u < 0 || u > d) return;
    const foot = at[1] + h * .5; light(S, at, h * 1.2, 1.1 * on * k, c); shake(S, .004 * on * k + .016 * Math.exp(-u * 6) * k); S.flash += .14 * Math.exp(-u * 10) * k;
    if (u < .6) S.w.push([at[0], foot, .02 + .9 * eo(u / .6), .02 * (1 - u / .6) * k, .25, .05]);
    if (e.behind) S.o.push([at[0], at[1], h * .22, .45 * on, c]);   // in front, a glow in the middle would hide the person
    for (let i = 0; i < 160; i++) { const ph = (R(i) + u * (1.1 + R(i + 160) * .9)) % 1, side = R(i + 320) - .5, wx = h * .26 * Math.sign(side) * Math.pow(Math.abs(side) * 2, .5) * (1 - ph * .35), sw = (vnoise(ph * 2.5 + i * .37 + u * 1.7) - .5) * h * .16 * ph, x = at[0] + wx + sw + (vnoise(ph * 3 + i) - .5) * .03, y = foot - ph * h * 1.25;   // flames sway and lick outwards as they rise
      part(S, x, y, (.025 + .045 * R(i + 480)) * (1.2 - ph * .5), .004 + .004 * R(i + 640), -1.57 + side * .5 * ph + sw / h * 2.2, [lerp(c[0], 1, .35 * (1 - ph)), lerp(c[1], 1, .35 * (1 - ph)), lerp(c[2], 1, .2)], on * (e.behind ? 3.2 : 1.6) * k * Math.sin(ph * 3.14) * (e.behind ? 1 : smoothstep_(Math.abs(wx) / (h * .26))), 0); }
    for (let i = 0; i < 24; i++) { const ph = (R(i + 800) + u * (.25 + .2 * R(i + 830))) % 1, x = at[0] + (R(i + 860) - .5) * h * .9, y = foot - ph * h * .9, s = .004 + .008 * R(i + 890); part(S, x, y, s * 1.3, s, ph * 6 + i, [.22, .2, .2], on * seg(ph, 0, .1) * (1 - ph), 2); }
    if (R(Math.floor(t * 12)) < .35 * on) { const r = mulberry(e.seed * 71 + Math.floor(t * 12)); const y0 = at[1] + (r() - .5) * h * .7, s = r() < .5 ? -1 : 1; bolt(gL, [at[0] + s * h * .2, y0], [at[0] + s * h * (.3 + r() * .15), y0 - h * (.1 + r() * .2)], r, .3, .0016 * k, e.color, 1); }
  },

  // Chaos magic. at (the hand), at2 (the other hand, optional), to (where it is thrown, optional), throw (seconds after t when it is thrown), dur, size
  hex(e, u, t, S) {
    const d = e.dur ?? 3, c = e.rgb, k = e.strength ?? 1, sz = e.size ?? 1, R = e.rnd, on = env(u, d, .3, .4), th = e.throw ?? null; if (u < 0 || u > Math.max(d + 1.5, (th ?? 0) + .25 + (th != null ? e.scar ?? 6 : 0))) return;
    const hands = [key(e.at, t), ...(e.at2 ? [key(e.at2, t)] : [])], g = gL; g.lineCap = 'round';
    const wisp = (o, i, len, reach, al) => { const pts = []; for (let s = 0; s <= 16; s++) { const q = s / 16, a = R(i) * 6.283 + u * (1.6 + R(i + 40)) * (R(i + 80) < .5 ? -1 : 1) + q * (2 + 2 * R(i + 120)), r = reach * (.25 + .75 * q) * (.7 + .3 * Math.sin(u * 3 + i));
        pts.push([o[0] + Math.cos(a) * r + (vnoise(q * 3 + u * 2 + i) - .5) * .03 * sz, o[1] + Math.sin(a) * r * .75 - q * len * .3 + (vnoise(q * 3 + u * 2 + i + 50) - .5) * .03 * sz]); }
      for (const [w, a2] of [[.009, .12], [.0035, .45], [.0012, 1]]) { g.globalAlpha = clamp(al * a2); g.strokeStyle = a2 > .9 ? '#ffd6dc' : e.color; g.lineWidth = Math.max(.7, px(w * sz)); g.beginPath(); pts.forEach((p, j) => j ? g.lineTo(px(p[0]), px(p[1])) : g.moveTo(px(p[0]), px(p[1]))); g.stroke(); } };
    hands.forEach((o, h) => { light(S, o, .3 * sz, 1.4 * on * k, c); S.o.push([o[0], o[1], .02 * sz, .7 * on, c]); for (let i = 0; i < 7; i++) wisp(o, i + h * 20, .1 * sz, .07 * sz, on * k);
      for (let i = 0; i < 40; i++) { const ph = (R(i + h * 50 + 300) + u * .8) % 1, a = R(i + 400) * 6.283 + u; part(S, o[0] + Math.cos(a) * .08 * sz * ph, o[1] + Math.sin(a) * .06 * sz * ph - ph * .05, .006, .002, a, c, on * 3 * Math.sin(ph * 3.14), 0); } });
    if (th != null && e.to && u > th) { const v = u - th, b = key(e.to, Math.min(t, e.t + th + .25)), go = v < .25 ? (v / .25) ** 1.4 : 1, o = hands[0];
      for (let i = 0; i < 6; i++) { const pts = []; const fq = 5 + 7 * R(i + 700), am = .5 + R(i + 720); for (let s = 0; s <= 20; s++) { const q = s / 20 * go, x = lerp(o[0], b[0], q), y = lerp(o[1], b[1], q), wob = (Math.sin(q * fq + i * 1.7 + u * 6) + (vnoise(q * 4 + i * 9 + u * 3) - .5) * 1.4) * .02 * am * sz * Math.sin(q * 3.14) ** .6; pts.push([x - (b[1] - o[1]) * wob * 3, y + (b[0] - o[0]) * wob * 3]); }
        for (const [w, a2] of [[.012, .14], [.004, .5], [.0014, 1]]) { g.globalAlpha = clamp((1 - seg(v, .4, .8)) * a2 * k); g.strokeStyle = a2 > .9 ? '#ffe0e4' : e.color; g.lineWidth = Math.max(.7, px(w * sz)); g.beginPath(); pts.forEach((p, j) => j ? g.lineTo(px(p[0]), px(p[1])) : g.moveTo(px(p[0]), px(p[1]))); g.stroke(); } }
      if (v > .25) { hurt(S, e, t, v - .25, b, o, { burn: true, size: 1.35, hole: .62, bits: 44 }); const f = Math.exp(-(v - .25) * 4); light(S, b, .6, 2.4 * f * k, c); S.o.push([b[0], b[1], .06 * sz, f, c]); shake(S, .018 * f * k); S.flash += .1 * f * k; if (v < .85) S.w.push([b[0], b[1], .03 + .6 * eo((v - .25) / .6), .02 * (1 - (v - .25) / .6), 1, .05]); } }
    g.globalAlpha = 1;
  },

  // Super punch. at = the fist (keyframed or followed), to = where it lands, t = the frame it lands. damage, size, burn: true for a wound
  punch(e, u, t, S) {
    const c = e.rgb, b = key(e.to, e.t), a = key(e.at, Math.min(t, e.t)), sz = e.size ?? 1, k = e.strength ?? 1, R = e.rnd; if (u < -.5 || u > (e.burn ? e.scar ?? 6 : 3)) return;
    const a0 = key(e.at, e.t - .4), th = Math.atan2(b[1] - a0[1], b[0] - a0[0]);
    if (u < .12) { const g = u < 0 ? ss(seg(u, -.5, -.05)) : 1 - u / .12; S.o.push([a[0], a[1], .04 * sz * g, g * .8, c]); light(S, a, .4, 1.3 * g * k, c);
      for (let i = 0; i < 26; i++) { const q = (R(i) + t * 3) % 1, o = (R(i + 30) - .5) * .09 * sz; part(S, a[0] - Math.cos(th) * q * .2 * sz - Math.sin(th) * o, a[1] - Math.sin(th) * q * .2 * sz + Math.cos(th) * o, .05 * sz, .0022, th, c, g * (1 - q) * 3, 0); } }
    if (u < 0) return; hurt(S, e, t, u, b, a0, { burn: !!e.burn, size: 1.25, bits: 34 }); shake(S, .02 * Math.exp(-u * 5) * k);
    if (u < .55) for (const [d, m] of [[0, 1], [.07, .7], [.14, .45]]) { const v = u - d; if (v > 0 && v < .4) S.w.push([b[0] + Math.cos(th) * v * .5, b[1] + Math.sin(th) * v * .5, .02 + .5 * m * eo(v / .4), .03 * m * (1 - v / .4) * k, 1, .04]); }   // air pushed out behind them
    for (let i = 0; i < 80; i++) { const l = .15 + .3 * R(i + 60); if (u > l) continue; const d = th + (R(i + 140) - .5) * .9, sp = (.8 + 2 * R(i + 220)) * sz, q = (1 - Math.exp(-u * 5)) / 5; part(S, b[0] + Math.cos(d) * sp * q, b[1] + Math.sin(d) * sp * q, .05 * (1 - u / l), .002, d, [lerp(c[0], 1, .5), lerp(c[1], 1, .5), lerp(c[2], 1, .5)], (1 - u / l) * 4, 0); }
  },

  // Shrink or grow (needs cut). at = the feet, to = the new size (0.3 small, 1.6 giant), dur (then back; default: stays), box: only the person inside it
  resize(e, u, t, S) {
    const c = e.rgb, at = key(e.at, t), big = e.to > 1, h = e.height ?? .6; for (const [j, v] of [u, e.dur == null ? -1 : u - e.dur].entries()) { if (v < 0 || v > 1.6) continue; const f = Math.exp(-v * 3.2), s = j ? lerp(e.to, 1, eo(seg(v, 0, .5))) : lerp(1, e.to, eo(seg(v, 0, .5))), m = [at[0], at[1] - h * s * .5];
      light(S, m, .6, 1.8 * f, c); if (v < .6) S.w.push([m[0], m[1], .04 + .45 * eo(v / .6), .016 * (1 - v / .6), 1, .05]); if (big !== !!j) shake(S, .02 * Math.exp(-Math.pow((v - .45) * 7, 2)));
      for (let i = 0; i < 90; i++) { const l = .4 + .8 * e.rnd(i + j * 300), q = v / l; if (q > 1) continue; const a = e.rnd(i + 100 + j * 300) * 6.283, r = h * (.15 + .55 * e.rnd(i + 200)) * ((big !== !!j) ? q : 1 - q); part(S, m[0] + Math.cos(a) * r * .7, m[1] + Math.sin(a) * r, .012, .0022, a, c, (1 - q) * 4, 0); } }
  },

  // Fly (needs cut). at = the feet, height (0.25), dur, box: only the person inside it
  fly(e, u, t, S) {
    const d = e.dur ?? 3, c = e.rgb, at = key(e.at, t), up_ = bodyAt(t, e).up, R = e.rnd; if (u < 0 || u > d + 1.2) return; for (const [v, p] of [[u, 1], [u - d, .7]]) { if (v < 0 || v > 1.4) continue; light(S, at, .4, 1.6 * Math.exp(-v * 5) * p, c); shake(S, .012 * Math.exp(-v * 6) * p); if (v < .5) S.w.push([at[0], at[1], .03 + .5 * eo(v / .5), .02 * (1 - v / .5) * p, .25, .05]);
      for (let i = 0; i < 40; i++) { const l = .7 + R(i) * .7, q = v / l; if (q > 1) continue; const a = R(i + 40) * 6.283, r = .34 * (1 - Math.exp(-v * 4)) * R(i + 80), s = .03 + .07 * Math.sqrt(q); part(S, at[0] + Math.cos(a) * r, at[1] + Math.sin(a) * r * .25 - .03 * q, s * 1.3, s, a, [.36, .33, .31], .4 * p * (1 - q) ** 1.5 * seg(q, 0, .08), 1, R(i + 120)); } }
    const k = env(u, d, .2, .3); if (up_ > .005) { for (let i = 0; i < 36; i++) { const q = (R(i + 200) + u * 1.6) % 1; part(S, at[0] + (R(i + 240) - .5) * .12, at[1] - up_ + q * Math.max(.06, up_ * .9), .02, .002, 1.57, c, k * (1 - q) * 2.6, 0); } light(S, [at[0], at[1] - up_], .25, .7 * k, c); }
  },

  // Invisible (needs cut): the place shows through them, bent like glass. dur, box: only the person inside it
  invisible(e, u, t, S) { const d = e.dur ?? 2.5; if (!e.at || u < 0 || u > d + .5) return; const p = key(e.at, t); for (const v of [u, u - d + .6]) if (v > 0 && v < .8) for (let i = 0; i < 50; i++) { const q = v / .8, y = e.rnd(i) - .5; part(S, p[0] + (e.rnd(i + 60) - .5) * .2, p[1] + y * .55 - q * .05, .005, .0022, 1.57, e.rgb, Math.sin(q * 3.14) * e.rnd(i + 120) * 4, 0); } },

  // Time stops. Everything outside "box" (the one who can still move) holds still for dur; at = where the wave starts. Needs a still camera
  freeze(e, u, t, S) {
    const d = e.dur ?? 2; if (u < 0 || u > d + .3) return; const p = key(e.at ?? [.5, .5], e.t), b = e.box ?? [0, 0, 0, 0]; S.fz = { e, k: 1 - ss(seg(u, d, d + .18)), p: [p[0] / ASP, p[1]], r: 2.4 * ss(seg(u, 0, .7)) + .001, b };
    if (u < .7) S.w.push([p[0], p[1], 2.4 * ss(u / .7), .03 * (1 - u / .7), 1, .06]); if (u > d) S.flash += .1 * (1 - (u - d) / .3);
    for (let i = 0; i < 90; i++) { const x = e.rnd(i) * ASP, y = e.rnd(i + 90), on = env(u, d + .2, .6, .2); part(S, x, y, .0035, .0035, .78, [.7, .9, 1], on * (.4 + .6 * Math.sin(t * 2 + i)) * 1.6, 0); }   // dust hanging in the air
  },

  // Camera shake alone. dur, strength
  shake(e, u, t, S) { const d = e.dur ?? .6; if (u >= 0 && u <= d) shake(S, .02 * (e.strength ?? 1) * (1 - u / d) ** 1.5); },
};
function bodyAt(t, only) {   // how the cut-out person is changed at t
  const o = { sc: 1, up: 0, gone: 0, at: [.5, .9], box: [0, 0, 1, 1], on: false };
  for (const e of only ? [only] : fx.filter(isBody)) { const u = t - e.t; if (u < 0 || (e.dur != null && u > e.dur + .6)) continue; const d = e.dur;
    if (e.type === 'resize') { const w = v => { const q = clamp(v / .5); return 1 - Math.exp(-6 * q) * Math.cos(q * 9) * (1 - q); }; o.sc *= Math.exp(Math.log(e.to) * (w(u) - (d == null || u < d ? 0 : w(u - d)))); }
    if (e.type === 'fly') o.up += (e.height ?? .25) * (ss(seg(u, 0, .8)) - ss(seg(u, d - .6, d))) + (u < d ? .012 * Math.sin(u * 3) * env(u, d, .8, .6) : 0);
    if (e.type === 'invisible') o.gone = Math.max(o.gone, ss(seg(u, 0, .6)) * (1 - ss(seg(u, d - .6, d))));
    if (e.at) { const p = key(e.at, t); if (e.type !== 'invisible') o.at = [p[0] / ASP, p[1]]; } if (e.box) o.box = e.box; o.on = true; }
  return o;
}
const COLOR = { punch: '#ffc24a', resize: '#ff5a3c', fly: '#8fd0ff', invisible: '#7fd8ff', freeze: '#7fc8ff', hit: '#ff8a2a', eyebeam: '#ff2a14', web: '#f4f6f8', ice: '#8fd8ff', aura: '#ffd23a', hex: '#ff1f4a', blast: '#4fb4ff', lightning: '#8f7bff', portal: '#35e0c8', slam: '#ff9a3d', disintegrate: '#ff7a2e', shake: '#ffffff', forcefield: '#3aa8ff', teleport: '#7a6bff', speed: '#ffc23a', hologram: '#3fd0ff', magic: '#ffa02e', flame: '#ff6a1e' };
const GRADE = {   // lift, gain, saturation, contrast
  none: [[0, 0, 0], [1, 1, 1], 1, 0], cinematic: [[-.012, .004, .022], [1.03, 1, .95], 1.04, .3], cold: [[0, .006, .03], [.94, .99, 1.07], .9, .2],
  warm: [[.016, .006, -.01], [1.06, 1.01, .92], 1.04, .15], night: [[-.01, 0, .035], [.48, .58, .82], .62, .1], bleak: [[.01, .01, .012], [.98, 1, 1], .45, .4],
};

const LOOK = { none: [[1, 1, 1], 1], dark: [[.22, .23, .27], .8], night: [[.1, .15, .32], .55], bw: [[1, 1, 1], 0], cold: [[.75, .92, 1.25], .75], warm: [[1.25, 1, .68], 1.05], bright: [[1.7, 1.7, 1.7], .9] };   // background only: gain, saturation

// ---------- one-time set-up ----------
const fx = list.effects || [];
for (const [i, e] of fx.entries()) {
  if (!FX[e.type]) throw new Error(`vfx.json: unknown effect "${e.type}" (known: ${Object.keys(FX).join(', ')})`);
  for (const [k, types] of [['t', Object.keys(FX)], ['from', ['blast', 'web', 'ice']], ['to', ['blast', 'eyebeam', 'web', 'ice']], ['at', ['lightning', 'portal', 'slam', 'forcefield', 'hologram', 'magic', 'flame', 'eyebeam', 'aura', 'hex', 'hit', 'punch', 'resize', 'fly']], ['to', ['punch', 'resize']], ['box', ['disintegrate', 'teleport']], ['to', ['teleport']], ['plate', ['disintegrate', 'teleport', 'speed']]])
    if (types.includes(e.type) && (e[k] ??= k === 'plate' ? list.plate : undefined) == null) throw new Error(`vfx.json: effect ${i + 1} (${e.type}) needs "${k}"`);
  if (e.type === 'resize' && !(e.to >= .1 && e.to <= 4)) throw new Error(`vfx.json: effect ${i + 1} (resize): "to" is the new size, 0.1 to 4`); if (['fly', 'invisible'].includes(e.type)) e.dur ??= e.type === 'fly' ? 3 : 2.5;
  e.seed ??= i + 1; e.color ??= e.type === 'portal' && e.sparks ? '#ff9a1f' : COLOR[e.type]; e.rgb = rgb(e.color);
  const tab = Float32Array.from({ length: 2048 }, mulberry(e.seed * 7919 + 5)); e.rnd = n => tab[n & 2047];
  e.bitsRgb = rgb(e.bits ?? '#5a5560'); { const r = mulberry(e.seed * 401); e.wound = []; for (let i = 0; i < 8; i++) { let a = (i + r() * .7) / 8 * 6.283, x = 0, y = 0; const ln = [[0, 0]]; for (let j = 0, n = 3 + Math.floor(r() * 5); j < n; j++) { a += (r() - .5) * 1.1; x += Math.cos(a) * .17; y += Math.sin(a) * .17; ln.push([x, y]); } e.wound.push(ln); } }   // cracks of a wound, in units of its radius
  if (e.damage != null && !(e.damage >= 0 && e.damage <= 3)) throw new Error(`vfx.json: effect ${i + 1} (${e.type}): "damage" is a number, 0 (none) to 3`);
  if (e.type === 'ice') { const r = mulberry(e.seed * 313); e.shards = Array.from({ length: 26 }, (_, i) => { const a = r() * 6.283, d = Math.sqrt(r()) * .11; return { i, x: Math.cos(a) * d * 1.3, y: Math.sin(a) * d, ang: (r() - .5) * .7 + Math.cos(a) * d * 8.5, len: (.04 + .2 * r() ** 1.6) * (1 - d * 3), w: .007 + .017 * r(), delay: d * 4 + r() * .15 }; }).sort((p, q) => p.y - q.y); }
  if (e.type === 'teleport') e.smokeRgb = rgb(e.smoke ?? '#4a4e68');
  if (e.type === 'magic') { const r = mulberry(e.seed * 61), G = [-1, 0, 1]; e.runes = Array.from({ length: 22 }, () => Array.from({ length: 3 + Math.floor(r() * 2) }, () => [0, 0, 0, 0].map((_, j) => G[Math.floor(r() * 3)] * (j % 2 ? 1 : .7)))); }   // made-up signs
  if (e.type === 'slam') {
    e.dustRgb = rgb(e.dust ?? '#a39a8c'); e.cracks = []; const r = mulberry(e.seed * 131);
    const grow = (x, y, a, L, w, delay, dep) => { const pts = [[x, y]]; const n = Math.ceil(L / .022); for (let k = 0; k < n; k++) { a += (r() - .5) * .95; x += Math.cos(a) * .022; y += Math.sin(a) * .022; pts.push([x, y]); if (dep && r() < .2) grow(x, y, a + (r() < .5 ? -1 : 1) * (.5 + r() * .5), L * (1 - k / n) * .55, w * .6, delay + k / n * .5, dep - 1); } e.cracks.push({ pts, w, delay }); };
    for (let k = 0; k < 11; k++) grow(0, 0, (k + r() * .7) / 11 * 6.283, .2 + r() * .3, .0046, 0, 2);
  }
}
if (fx.filter(e => e.type === 'disintegrate').length > 1) throw new Error('vfx.json: one disintegrate per clip');
if (fx.filter(e => e.type === 'teleport').length > 1) throw new Error('vfx.json: one teleport per clip (use "dur" to jump back)');
const D = fx.find(e => e.type === 'disintegrate'), TP = fx.find(e => e.type === 'teleport'), plates = [...new Set(fx.filter(e => e.plate != null).map(e => e.plate))];
if (plates.length > 1) throw new Error(`vfx.json: use the same "plate" for every effect of a clip (found ${plates.join(', ')})`);
const plate = plates.length ? await image(typeof plates[0] === 'number' ? frameSrc(plates[0]) : plates[0]) : null; if (plate) up(tPlate, plate);
// where the person is in a frame: middle and height of what differs from the plate (small picture, remembered per frame)
const sm = document.createElement('canvas'); sm.width = 160; sm.height = Math.max(8, Math.round(160 / ASP)); const gS = sm.getContext('2d', { willReadFrequently: true });
const small = im => { gS.drawImage(im, 0, 0, sm.width, sm.height); return gS.getImageData(0, 0, sm.width, sm.height).data; }, smPlate = plate && small(plate), seen = new Map();
async function where(t) {
  const s = frameSrc(t); if (seen.has(s)) return seen.get(s); const a = small(await image(s)), ys = []; let x = 0, y = 0, n = 0;
  for (let i = 0; i < a.length; i += 4) if (Math.hypot(a[i] - smPlate[i], a[i + 1] - smPlate[i + 1], a[i + 2] - smPlate[i + 2]) > 70) { const q = i / 4; x += q % sm.width; const r = Math.floor(q / sm.width); y += r; ys.push(r); n++; }
  const at = n < 12 ? null : [x / n / sm.width * ASP, y / n / sm.height, Math.max(.05, (ys[Math.floor(n * .97)] - ys[Math.floor(n * .03)]) / sm.height)]; seen.set(s, at); return at;
}
if (TP) {   // the person's own middle: the box usually holds their shadow too, so only its upper part counts
  const a = small(await image(frameSrc(TP.t))), b = TP.box, xs = []; for (let y = Math.floor(b[1] * sm.height); y < lerp(b[1], b[3], .6) * sm.height; y++) for (let x = Math.floor(b[0] * sm.width); x < b[2] * sm.width; x++) { const i = (y * sm.width + x) * 4; if (Math.hypot(a[i] - smPlate[i], a[i + 1] - smPlate[i + 1], a[i + 2] - smPlate[i + 2]) > 34) xs.push(x); }
  if (xs.length < 4) throw new Error(`teleport: no person found in the box at ${TP.t} s (frame and plate look the same there). Check "box", "t" and "plate"`);
  xs.sort((p, q) => p - q); TP.mid = (xs[xs.length >> 1] + .5) / sm.width * ASP;
}
if (D) {
  const src = await image(frameSrc(D.t));
  const rd = im => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, W, H); return g.getImageData(0, 0, W, H).data; };
  const A = rd(src), B = rd(plate), w = D.wind ?? [.35, -.22], n = 256, m = new Float32Array(n * n), [x0, y0, x1, y1] = D.box;
  const diff = i => Math.hypot(A[i] - B[i], A[i + 1] - B[i + 1], A[i + 2] - B[i + 2]) / 255, th = D.threshold ?? .13, r = mulberry(D.seed * 37);
  const N = (x, y) => { const a = Math.floor(y), f = ss(y - a), g = k => vnoise(x + k * 57.3); return lerp(g(a), g(a + 1), f); };
  // release order: the side the wind blows towards goes first, roughened by noise; stretched to fill 0..1 over the subject itself
  let lo = 9, hi = -9; const L = Math.hypot(w[0], w[1]) || 1;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const X = x / n, Y = y / n, v = -(X * w[0] + Y * w[1]) / L * .62 + N(X * 5 + 3, Y * 7) * .42 + N(X * 22, Y * 26 + 9) * .16; m[y * n + x] = v;
    const i = ((Math.floor(lerp(y0, y1, Y) * (H - 1)) * W) + Math.floor(lerp(x0, x1, X) * (W - 1))) * 4; if (diff(i) > th) { lo = Math.min(lo, v); hi = Math.max(hi, v); } }
  if (hi < lo) throw new Error(`disintegrate: no subject found in the box at ${D.t} s (frame and plate look the same there). Check "box", "t" and "plate"`);
  const im = new ImageData(n, n); for (let i = 0; i < n * n; i++) { m[i] = clamp((m[i] - lo) / (hi - lo)); im.data[i * 4] = m[i] * 255; im.data[i * 4 + 3] = 255; } up(tRel, im);
  D.cell = (D.grain ?? 1) * .0042; D.bits = []; const step = Math.max(2, Math.round(D.cell * 1.15 * H));
  for (let y = Math.round(y0 * H); y < y1 * H; y += step) for (let x = Math.round(x0 * W); x < x1 * W; x += step) { const i = (Math.min(H - 1, y) * W + Math.min(W - 1, x)) * 4; if (diff(i) < th) continue;
    const k = m[Math.min(n - 1, Math.floor((y / H - y0) / (y1 - y0) * n)) * n + Math.min(n - 1, Math.floor((x / W - x0) / (x1 - x0) * n))];
    D.bits.push({ x: x / H, y: y / H, r: k * .97 + .015, s: r(), k: r(), c: [A[i], A[i + 1], A[i + 2]].map(v => Math.pow(v / 255, 2.2)) }); }
  console.log(`disintegrate: ${D.bits.length} pieces`);
}
// the background: one entry, or a list of entries with from/to
const bgs = [list.background ?? []].flat(), clean = use && fx.some(isBody) && list.plate != null ? { plain: true, replace: 'plate', flat: await image(typeof list.plate === 'number' ? frameSrc(list.plate) : list.plate), fit: [1, 1, 0, 0], relight: 0, match: [1, 1, 1], from: -1e9, to: 1e9 } : null, cut = use ? await json('cut.json').catch(() => { throw new Error('the person is not cut out yet: node tools/vfx.mjs cut <project>'); }) : null;
const off = fx.find(e => ['teleport', 'disintegrate', 'speed', 'freeze', 'shake'].includes(e.type) && (e.behind || (use && e.type !== 'shake')));
if (off) throw new Error(`vfx.json: ${off.type} can't be used ${off.behind ? 'behind the person' : 'together with a background change or an effect behind the person. Do it in two rounds: render the background first, then take that film in as a new clip for ' + off.type}`);
const mean = im => { const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, 16, 16); const d = g.getImageData(0, 0, 16, 16).data; return [0, 1, 2].map(i => { let s = 0; for (let j = i; j < d.length; j += 4) s += Math.pow(d[j] / 255, 2.2); return s / 256 + .004; }); };
async function personLight(times) {   // the person's average colour over a few frames, null when nobody is in them
  const c = document.createElement('canvas'); c.width = 96; c.height = 54; const g = c.getContext('2d', { willReadFrequently: true }), px = async u => { g.drawImage(await image(u), 0, 0, 96, 54); return g.getImageData(0, 0, 96, 54).data; }, s = [0, 0, 0]; let n = 0;
  for (const t of times) { const k = frameSrc(t).match(/(\d+)\.jpg$/)[1], m = await px(`mask/${k}.png`), f = await px(`fg/${k}.jpg`); for (let j = 0; j < m.length; j += 4) if (m[j] > 200) { n++; for (let q = 0; q < 3; q++) s[q] += Math.pow(f[j + q] / 255, 2.2); } }
  return n > 40 ? s.map(v => v / n + .002) : null;
}
for (const [i, b] of bgs.entries()) {
  if (!LOOK[b.look ?? 'none']) throw new Error(`vfx.json: unknown background look "${b.look}" (known: ${Object.keys(LOOK).join(', ')})`);
  if (b.look == null && b.blur == null && b.replace == null) throw new Error('vfx.json: a background needs "replace", "blur" or "look"');
  b.relight = clamp(b.relight === true ? .7 : b.relight === false ? 0 : b.relight ?? (b.replace ? .7 : 0), 0, 1.5); if (!Number.isFinite(b.relight)) throw new Error('vfx.json: background "relight" is a number, 0 (off) to 1.5');
  if (b.sun && !(Array.isArray(b.sun.at) && b.sun.at.length === 2 && b.sun.at.every(Number.isFinite))) throw new Error('vfx.json: background "sun" needs "at": [across, down], where the light comes from (it may lie outside the frame, like [1.3, 0.1])');
  if (!b.replace) continue; let im, asp = 1;
  if (b.replace[0] === '#') { b.flat = im = document.createElement('canvas'); im.width = im.height = 4; const g = im.getContext('2d'); g.fillStyle = b.replace; g.fillRect(0, 0, 4, 4); }
  else { const m = await json(`bg/${i}/bg.json`); b.frames = m.frames; asp = m.w / m.h; b.src = t => `bg/${i}/${String(Math.floor(Math.max(0, t - (b.from ?? 0)) * FPS + 1e-3) % m.frames + 1).padStart(6, '0')}.jpg`; im = await image(b.src(b.from ?? 0)); }
  const q = asp / ASP, zoom = Math.max(1, b.zoom ?? 1), fx_ = (q > 1 ? 1 / q : 1) / zoom, fy = (q < 1 ? q : 1) / zoom, sh = b.shift ?? [0, 0]; b.fit = [fx_, fy, clamp(sh[0], -.5, .5) * (1 - fx_), clamp(sh[1], -.5, .5) * (1 - fy)];   // fills the frame, never stretched
  // relight the person a little: from the old surroundings' colour to the new one's (a green screen's own colour says nothing, so there only the new one counts)
  const nw = mean(im), old = cut.how === 'green' ? [.2, .2, .2] : mean(await image(frameSrc(b.from ?? 0))), am = b.match ?? .35 + .2 * Math.min(1, b.relight); b.match = nw.map((v, j) => clamp(Math.pow(v / old[j], am), .4 - .15 * Math.min(1, b.relight), 1.7));
  if (b.relight) {   // how bright the person is themself against the new place: someone filmed in good light is turned down for a dark one
    const own = await personLight([0, .25, .5, .75].map(q => (b.from ?? 0) + q * (Math.min(b.to ?? DUR, DUR) - (b.from ?? 0)))), Y = v => .25 * v[0] + .65 * v[1] + .1 * v[2];
    if (own) { const g = clamp(Math.pow((1.05 * Y(nw) + .006) / Y(own.map((v, j) => v * b.match[j])), .75 * Math.min(1, b.relight)), .38, 1.15); b.match = b.match.map(v => v * g); }
  }
}
const inside = fx.find(e => e.type === 'portal' && e.inside); let inAsp = 0;
if (inside) { const im = await image(inside.inside); up(tIn, im); inAsp = im.width / im.height; }
const grade = GRADE[list.grade ?? 'none']; if (!grade) throw new Error(`vfx.json: unknown grade "${list.grade}" (known: ${Object.keys(GRADE).join(', ')})`);

// ---------- frame ----------
let shown = '';
const newS = () => ( { w: [], port: [], l: [], o: [], b: [], p: [[], [], []], shake: 0, flash: 0, dis: null, fz: null, f: [], h: [], k: [], tp: null, ec: null, where: [] });
const arr = (P, n, a, f) => { if (a.length) gl[f](P.u(n), new Float32Array(a.flat())); };
async function collect(t, S, list) {   // run the effects of one layer, filling S and the two drawing canvases
  const sp = list.find(e => e.type === 'speed' && t >= e.t && t <= e.t + (e.dur ?? 2));
  if (sp) for (let i = 0; i < 6; i++) S.where.push(await where(Math.max(sp.t, t - (sp.trail ?? .4) * i / 5)));
  gL.globalCompositeOperation = 'source-over'; gL.globalAlpha = 1; gL.fillStyle = '#000'; gL.fillRect(0, 0, W, H); gL.globalCompositeOperation = 'lighter'; gD.clearRect(0, 0, W, H); gP.clearRect(0, 0, W, H);
  for (const e of list) FX[e.type](e, t - e.t, t, S);
  if (S.fz) up(tHold, await image(frameSrc(S.fz.e.t)));
  if (S.ec) for (const [i, x] of S.ec.times.entries()) up(tEch[i], await image(frameSrc(x)));
}
function draw(t, S, from, pre, em, target) {   // one layer of effects over "from", into "target"
  up(tLay, lay); up(tDark, dark); up(tPaint, paint); gl.viewport(0, 0, W, H); gl.bindFramebuffer(gl.FRAMEBUFFER, target); gl.disable(gl.BLEND); gl.bindVertexArray(vaoQ);
  let P = pBase; gl.useProgram(P.p); [['uF', from], ['uEm', em], ['uMk', tMk], ['uPlate', tPlate], ['uRel', tRel], ['uIn', tIn], ['uDark', tDark], ['uPaint', tPaint], ['uHold', tHold], ...tEch.map((x, i) => ['uE' + i, x])].forEach(([n, x], i) => bind(P, n, x, i));
  gl.uniform1f(P.u('uAsp'), ASP); gl.uniform1f(P.u('uT'), t); gl.uniform1f(P.u('uInAsp'), inAsp); gl.uniform1i(P.u('uPre'), pre);
  S.w = S.w.slice(0, 6); S.port = S.port.slice(0, 2); S.b = S.b.slice(0, 3); S.o = S.o.slice(0, 6);
  gl.uniform1i(P.u('nW'), S.w.length); arr(P, 'uW', S.w.map(a => a.slice(0, 4)), 'uniform4fv'); arr(P, 'uWs', S.w.map(a => a.slice(4)), 'uniform2fv');
  gl.uniform1i(P.u('nP'), S.port.length); arr(P, 'uP', S.port.map(a => a.slice(0, 4)), 'uniform4fv'); arr(P, 'uPc', S.port.map(a => [...a[4], a[5]]), 'uniform4fv');
  gl.uniform1i(P.u('nL'), S.l.length); arr(P, 'uL', S.l.map(a => a.slice(0, 4)), 'uniform4fv'); arr(P, 'uLc', S.l.map(a => a[4]), 'uniform3fv');
  gl.uniform1i(P.u('nF'), S.f.length); arr(P, 'uFd', S.f.map(a => a.slice(0, 4)), 'uniform4fv'); arr(P, 'uFc', S.f.map(a => [...a[4], a[5]]), 'uniform4fv'); gl.uniform1i(P.u('nH'), S.h.length); arr(P, 'uH', S.h, 'uniform4fv');
  gl.uniform1f(P.u('uTh'), (S.tp?.e ?? S.ec?.e)?.threshold ?? .13); gl.uniform1i(P.u('nT'), S.tp ? 1 : 0); gl.uniform1i(P.u('nE'), S.ec ? 5 : 0);
  gl.uniform1i(P.u('uMask'), TP?.cut ? 1 : 0); if (S.tp) { gl.uniform4f(P.u('uTb'), ...S.tp.box); gl.uniform4f(P.u('uTo'), ...S.tp.to); gl.uniform4f(P.u('uTa'), ...S.tp.a.slice(0, 3), TP.mid); gl.uniform4f(P.u('uTz'), ...S.tp.z); gl.uniform3f(P.u('uTc'), ...TP.rgb); }
  if (S.ec) gl.uniform4f(P.u('uEc'), ...S.ec.e.rgb, S.ec.k);
  gl.uniform4f(P.u('uFz'), S.fz?.k ?? 0, ...(S.fz?.p ?? [0, 0]), S.fz?.r ?? 1); gl.uniform4f(P.u('uFb'), ...(S.fz?.b ?? [0, 0, 0, 0]));
  gl.uniform1i(P.u('nD'), S.dis ? 1 : 0); if (S.dis) { gl.uniform4f(P.u('uBox'), ...S.dis.box); gl.uniform4f(P.u('uDis'), S.dis.prog, D.threshold ?? .13, 2.6 * (D.strength ?? 1), 0); gl.uniform3f(P.u('uDc'), ...D.rgb); }
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const drawP = a => { if (!a.length) return; gl.useProgram(pPart.p); gl.uniform1f(pPart.u('uAsp'), ASP); gl.bindVertexArray(vaoP); gl.bindBuffer(gl.ARRAY_BUFFER, pbuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(a), gl.DYNAMIC_DRAW); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, a.length / 11); };
  drawP(S.p[1]); drawP(S.p[2]);   // smoke, then solid pieces, then light on top
  P = pLight; gl.useProgram(P.p); gl.bindVertexArray(vaoQ); bind(P, 'uLay', tLay, 0); gl.uniform1f(P.u('uAsp'), ASP); gl.uniform1f(P.u('uT'), t);
  gl.uniform1i(P.u('nB'), S.b.length); arr(P, 'uB', S.b.map(a => a.slice(0, 4)), 'uniform4fv'); arr(P, 'uBp', S.b.map(a => a.slice(4, 8)), 'uniform4fv'); arr(P, 'uBc', S.b.map(a => a[8]), 'uniform3fv');
  gl.uniform1i(P.u('nO'), S.o.length); arr(P, 'uO', S.o.map(a => a.slice(0, 4)), 'uniform4fv'); arr(P, 'uOc', S.o.map(a => a[4]), 'uniform3fv'); gl.uniform1i(P.u('nK'), S.k.length); arr(P, 'uK', S.k.map(a => a.slice(0, 4)), 'uniform4fv'); arr(P, 'uKc', S.k.map(a => [...a[4], a[5]]), 'uniform4fv'); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  drawP(S.p[0]); gl.disable(gl.BLEND);
}
// the background without the person, changed as asked, then the effects behind them, then the person
async function backdrop(t, n, b, k, S) {
  const pad = String(n).padStart(6, '0'), [mk, fg] = await Promise.all([image(`mask/${pad}.png`), image(`fg/${pad}.jpg`)]); up(tMk, mk); gl.generateMipmap(gl.TEXTURE_2D); up(tFg, fg);
  const pass = (P, f) => { gl.disable(gl.BLEND); gl.bindVertexArray(vaoQ); gl.viewport(0, 0, W, H); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.useProgram(P.p); gl.uniform2f(P.u('uPx'), 1 / W, 1 / H); }, L = b ? LOOK[b.look ?? 'none'] : LOOK.none;
  if (b?.frames) { const s = b.src(t); if (s !== b.shown) { up(tBg, await image(s)); bgNow = b; b.shown = s; } } else if (b?.flat && bgNow !== b) { up(tBg, b.flat); }
  if (b) { for (const o of bgs) if (o !== b) o.shown = null; bgNow = b; }
  let P = pBgp; pass(P, fP); bind(P, 'uF', tF, 0); bind(P, 'uMk', tMk, 1); bind(P, 'uBg', tBg, 2); gl.uniform1f(P.u('uK'), b?.replace ? k : 0); gl.uniform4f(P.u('uFit'), ...(b?.fit ?? [1, 1, 0, 0])); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tP); gl.generateMipmap(gl.TEXTURE_2D);
  P = pBgm; pass(P, fB); bind(P, 'uP', tP, 0); bind(P, 'uMk', tMk, 1); gl.uniform1f(P.u('uBlur'), (b?.blur ?? 0) * k * .03 * H); gl.uniform1f(P.u('uSat'), lerp(1, L[1], k)); gl.uniform3f(P.u('uGn'), ...L[0].map(v => lerp(1, v, k)));
  gl.uniform4f(P.u('uShd'), b?.ground ?? 0, b?.ground ? (b.shadow ?? .55) * k : 0, b?.lean ?? .5, .22); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tB); gl.generateMipmap(gl.TEXTURE_2D);
  await collect(t, S, fx.filter(e => e.behind)); draw(t, S, tB, 1, tP, f1);
  P = pPer; pass(P, f1); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); bind(P, 'uFg', tFg, 0); bind(P, 'uMk', tMk, 1); bind(P, 'uBk', tB, 2); gl.uniform1f(P.u('uAsp'), ASP); gl.uniform1f(P.u('uWrap'), b?.replace && !b.plain ? .3 * k : 0);
  const bd = bodyAt(t); gl.uniform1f(P.u('uT'), t); gl.uniform3f(P.u('uBc'), bd.on ? bd.sc : 0, bd.up, 0); gl.uniform4f(P.u('uBd'), ...bd.at, 0, bd.gone); gl.uniform4f(P.u('uBb'), ...bd.box);
  gl.uniform1f(P.u('uRl'), (b?.relight ?? 0) * k); gl.uniform4f(P.u('uSun'), ...(b?.sun?.at ?? [0, 0]), (b?.sun ? b.sun.strength ?? 1 : 0) * k, 0); gl.uniform3f(P.u('uSunC'), ...rgb(b?.sun?.color ?? '#ffd9a8'));
  const pr = (b?.person ?? (['night', 'dark'].includes(b?.look) ? .5 : 0)) * k; gl.uniform3f(P.u('uMt'), ...[0, 1, 2].map(i => lerp(1, b?.match?.[i] ?? 1, k) * lerp(1, L[0][i], pr)));
  gl.uniform1i(P.u('nL'), S.l.length); arr(P, 'uL', S.l.map(a => a.slice(0, 4)), 'uniform4fv'); arr(P, 'uLc', S.l.map(a => a[4]), 'uniform3fv'); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.disable(gl.BLEND);
}
const raw = /[?&]raw/.test(location.search);
async function render(t) {
  const src = frameSrc(t), num = +src.match(/(\d+)\.jpg$/)[1]; if (src !== shown) { up(tF, await image(src)); shown = src; }
  const S = newS(), B = newS(), b = raw ? null : bgs.find(b => t >= (b.from ?? 0) && t < (b.to ?? 1e9)) ?? (bodyAt(t).on ? clean : null), fd = b?.fade ?? .4;
  const k = b ? Math.min(b.from == null || !fd ? 1 : ss(seg(t, b.from, b.from + fd)), b.to == null || !fd ? 1 : 1 - ss(seg(t, b.to - fd, b.to))) : 0;
  const layered = !raw && (k > 0 || fx.some(e => (e.behind || isBody(e)) && t > e.t - 1 && t < e.t + (e.dur ?? (isBody(e) ? 1e9 : 4)) + 3)); if (layered) await backdrop(t, num, b, k, B);
  if (!raw && TP?.cut) { up(tMk, await image(`mask/${String(num).padStart(6, '0')}.png`)); gl.generateMipmap(gl.TEXTURE_2D); }
  await collect(t, S, raw ? [] : fx.filter(e => !e.behind)); draw(t, S, layered ? tS1 : tF, layered ? 2 : 0, layered ? tE1 : tP, fS); S.shake += B.shake; S.flash += B.flash;
 gl.bindVertexArray(vaoQ); gl.useProgram(pBlur.p); let from = tE, fw = W, fh = H;
  for (const v of LV) { gl.viewport(0, 0, v.w, v.h); gl.bindFramebuffer(gl.FRAMEBUFFER, v.fa); bind(pBlur, 'uX', from, 0); gl.uniform2f(pBlur.u('uD'), 1.5 / fw, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, v.fb); bind(pBlur, 'uX', v.a, 0); gl.uniform2f(pBlur.u('uD'), 0, 1 / v.h); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); from = v.b; fw = v.w; fh = v.h; }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); const P = pFin; gl.useProgram(P.p); bind(P, 'uS', tS, 0); LV.forEach((v, i) => bind(P, 'b' + i, v.b, i + 1));
  const a = Math.min(S.shake, .05), n = k => (vnoise(t * 13 + k) - .5) * 2, n2 = k => (vnoise(t * 29 + k) - .5);
  gl.uniform4f(P.u('uSh'), a * (n(1) + n2(5)) / ASP, a * (n(20) + n2(25)), a * .5 * n(40), 1 + a * 3.2); gl.uniform1f(P.u('uCA'), Math.min(.012, a * .3));
  gl.uniform1f(P.u('uAsp'), ASP); gl.uniform1f(P.u('uGlow'), list.glow ?? 1); gl.uniform1f(P.u('uFrame'), Math.round(t * FPS) % 997); gl.uniform1f(P.u('uGrain'), list.grain ?? 0); gl.uniform1f(P.u('uVig'), list.vignette ?? 0); gl.uniform1f(P.u('uBars'), list.bars ?? 0); gl.uniform1f(P.u('uFlash'), Math.min(S.flash, .5));
  gl.uniform3f(P.u('uLift'), ...grade[0]); gl.uniform3f(P.u('uGain'), ...grade[1]); gl.uniform2f(P.u('uSC'), grade[2], grade[3]); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  const err = gl.getError(); if (err && err !== gl.CONTEXT_LOST_WEBGL) throw new Error('WebGL error ' + err);
}
window.DUR = DUR; window.render = render; window.EV = fx.map(e => ({ t: e.t, type: e.type }));
await render(0); window.READY = true;
