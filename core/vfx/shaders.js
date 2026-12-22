// Shaders for core/vfx/vfx.js. Positions are in "p space": x 0..aspect, y 0..1, y down. Colour is linear; values above 1 are light.
// Every scene shader writes two targets: the picture, and the light emitted by effects alone. Only the second one blooms, so white footage never glows.
export const VS = `#version 300 es
in vec2 q; out vec2 uv; void main(){ uv = vec2(q.x, 1. - q.y); gl_Position = vec4(q * 2. - 1., 0., 1.); }`;

const NOISE = `
float h1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(h1(i), h1(i+vec2(1,0)), f.x), mix(h1(i+vec2(0,1)), h1(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a * vn(p); p = mat2(1.6,1.2,-1.2,1.6) * p; a *= .5; } return s; }`;

// Footage + everything that changes it: shockwaves, portal, disintegration, cracks, light falling on the scene
export const BASE = `#version 300 es
precision highp float; in vec2 uv; layout(location=0) out vec4 oC; layout(location=1) out vec4 oE;
uniform sampler2D uF, uPlate, uRel, uIn, uDark, uEm, uPaint, uHold; uniform int uPre; uniform vec4 uFz, uFb;   // uPre: uF is an already drawn layer (linear light, upside down), uEm the light in it
 uniform float uAsp, uT, uInAsp;
uniform int nW; uniform vec4 uW[6]; uniform vec2 uWs[6];
uniform int nP; uniform vec4 uP[2]; uniform vec4 uPc[2];
uniform int nD; uniform vec4 uBox; uniform vec4 uDis; uniform vec3 uDc;
uniform int nL; uniform vec4 uL[12]; uniform vec3 uLc[12];
uniform int nF; uniform vec4 uFd[2]; uniform vec4 uFc[2]; uniform int nH; uniform vec4 uH[8];             // force fields (x, y, radius, opening; colour, ground) and hits on them (x, y, age, field)
uniform sampler2D uMk; uniform int uMask; uniform int nT; uniform vec4 uTb, uTo, uTa, uTz; uniform vec3 uTc;                                          // teleport: box; offset, scale, gone; the two copies (squeeze, white, alpha)
uniform int nE; uniform sampler2D uE0, uE1, uE2, uE3, uE4; uniform vec4 uEc; uniform float uTh;              // speed: past frames
${NOISE}
vec3 lin(vec3 c){ return pow(c, vec3(2.2)); }
vec2 toUv(vec2 p){ return clamp(vec2(p.x / uAsp, p.y), .001, .999); }
vec3 space(vec2 q, float r, vec3 tint){                       // what a portal shows when no picture is given
  vec2 w = q * 3. + vec2(uT * .05, 0.); float n = fbm(w + fbm(w * 1.7 + uT * .08)), m = fbm(w * .8 + 9.);
  vec3 c = mix(vec3(.004,.005,.02), tint * .5, smoothstep(.35, .85, n)) + vec3(.5,.18,.6) * pow(m, 4.) * 1.4;
  for (int i = 0; i < 3; i++) { vec2 g = q * (16. + float(i) * 13.) - vec2(uT * .12 * float(i+1), 0.); vec2 id = floor(g), f = fract(g) - .5;
    float s = h1(id + float(i) * 17.); if (s > .86) c += vec3(1.1,1.15,1.3) * smoothstep(.14, .0, length(f - (vec2(h1(id+3.), h1(id+7.)) - .5) * .6)) * (s - .8) * 6.; }
  return c; }
float subj(vec3 f, vec3 pl){ return smoothstep(uTh, uTh + .1, length(f - pl)); }
void copy(inout vec3 c, inout vec3 em, vec2 p, vec2 off, float sc, vec4 k){                                // the person, cut out by comparing with the empty plate, drawn somewhere else
  if (k.z <= 0.) return; vec2 A = vec2(uTa.w, uTb.w), s = A + (p - A - off) / (sc * vec2(k.x, 1. + (1. - k.x) * .35));
  vec2 b = (s - uTb.xy) / (uTb.zw - uTb.xy); if (b.x < 0. || b.x > 1. || b.y < 0. || b.y > 1.) return;
  vec3 f = texture(uF, toUv(s)).rgb; float m = (uMask > 0 ? texture(uMk, toUv(s)).r : subj(f, texture(uPlate, toUv(s)).rgb)) * k.z * smoothstep(0., .03, min(min(b.x, 1.-b.x), min(b.y, 1.-b.y)));
  k.y *= 1. - smoothstep(.2, .3, abs(s.x - uTa.w) / (uTb.w - uTb.y)) * smoothstep(.6, .75, b.y);                // the shadow on the ground doesn't light up
  c = mix(c, mix(lin(f), uTc * .6, k.y), m); em += (uTc * 1.6 + .5) * k.y * m; }
vec3 echo(sampler2D s, vec2 p, float a){ vec3 f = texture(s, toUv(p)).rgb; return uEc.rgb * (.12 + 1.5 * dot(lin(f), vec3(.3,.5,.2))) * subj(f, texture(uPlate, toUv(p)).rgb) * a; }
float hexEdge(vec2 p){ vec2 s = vec2(1., 1.7320508); vec4 hc = floor(vec4(p, p - vec2(.5, 1.)) / s.xyxy) + .5; vec4 h = vec4(p - hc.xy * s, p - (hc.zw + .5) * s);
  vec2 g = abs(dot(h.xy, h.xy) < dot(h.zw, h.zw) ? h.xy : h.zw); return .5 - max(dot(g, s * .5), g.x); }
void main(){
  vec2 p = vec2(uv.x * uAsp, uv.y); vec3 em = vec3(0.);
  for (int i = 0; i < nF; i++) { vec2 d = p - uFd[i].xy; float r = length(d) / uFd[i].z; if (r < 1. && (uFc[i].a <= 0. || p.y < uFc[i].a)) p -= d * .09 * pow(r, 5.) * uFd[i].w; }   // glass-like edge
  for (int i = 0; i < nW; i++) { vec2 d = (p - uW[i].xy) / vec2(1., uWs[i].x); float r = length(d) + 1e-5, k = (r - uW[i].z) / uWs[i].y;
    p -= d / r * vec2(1., uWs[i].x) * uW[i].w * exp(-k*k); }
  for (int i = 0; i < nP; i++) { vec2 d = p - uP[i].xy; float r = length(d) + 1e-5, R = uP[i].z;   // space bends around the rim
    if (R > .001) p += vec2(-d.y, d.x) / r * .035 * R / .2 * exp(-pow((r - R * 1.05) / (R * .28 + .001), 2.)); }
  vec2 tu = toUv(p); vec3 f, c, e0 = vec3(0.);
  if (uPre > 0) { tu.y = 1. - tu.y; c = texture(uF, tu).rgb; f = pow(clamp(c, 0., 1.), vec3(1. / 2.2)); if (uPre > 1) e0 = texture(uEm, tu).rgb; } else { f = texture(uF, tu).rgb; c = lin(f); }
  if (uFz.x > 0.) { vec2 q = vec2(uv.x, uv.y); float in_ = 0., sf = 0.; if (uFb.z > uFb.x) { vec4 e = vec4(uFb.x <= 0. ? 1. : q.x - uFb.x, uFb.z >= 1. ? 1. : uFb.z - q.x, uFb.y <= 0. ? 1. : q.y - uFb.y, uFb.w >= 1. ? 1. : uFb.w - q.y); float m = min(min(e.x, e.y), min(e.z, e.w)); in_ = smoothstep(0., .03, m); sf = smoothstep(-.12, .12, m); }   // time stands still outside the box
    vec3 g = lin(texture(uHold, tu).rgb); float r = length((q - uFz.yz) * vec2(uAsp, 1.)) / max(uFz.w, 1e-3), k = uFz.x * (1. - in_), tk = uFz.x * (1. - sf), fr = 1. - smoothstep(.9, 1., r); c = mix(c, g, k); c = mix(c, mix(vec3(dot(c, vec3(.3,.6,.1))), c, .25) * vec3(.72, .92, 1.22), tk * fr * .9); em += vec3(.25,.6,1.) * uFz.x * exp(-pow((r - 1.) * 14., 2.)) * .8; }
  if (nD > 0) { vec2 b = (p - uBox.xy) / (uBox.zw - uBox.xy);
    if (b.x > 0. && b.x < 1. && b.y > 0. && b.y < 1.) {
      float e = min(min(b.x, 1.-b.x), min(b.y, 1.-b.y)), in_ = smoothstep(0., .04, e);
      float rel = texture(uRel, b).r * .97 + .015, gone = smoothstep(rel - .012, rel + .004, uDis.x);
      vec3 pl = texture(uPlate, toUv(p)).rgb; float m = smoothstep(uDis.y, uDis.y + .1, length(f - pl));
      float edge = smoothstep(rel - .075, rel - .006, uDis.x) * (1. - gone);
      em += uDc * edge * edge * m * in_ * uDis.z * (.35 + 1.3 * vn(p * 190. + uT * 9.));
      c = mix(c * (1. - .55 * edge * m * in_), lin(pl), gone * in_); } }
  if (nT > 0) { vec2 b = (p - uTb.xy) / (uTb.zw - uTb.xy); float e = min(min(b.x, 1.-b.x), min(b.y, 1.-b.y));
    c = mix(c, lin(texture(uPlate, toUv(p)).rgb), smoothstep(0., .04, e) * uTo.w);
    copy(c, em, p, vec2(0.), 1., uTa); copy(c, em, p, uTo.xy, uTo.z, uTz); }
  if (nE > 0) { vec3 g = echo(uE0, p, 1.) + echo(uE1, p, .75) + echo(uE2, p, .52) + echo(uE3, p, .34) + echo(uE4, p, .2);
    em += g * uEc.a * (1. - .9 * subj(f, texture(uPlate, toUv(p)).rgb)); }
  c *= 1. - texture(uDark, toUv(p)).a;
  vec4 pt = texture(uPaint, toUv(p)); c = mix(c, lin(pt.rgb), pt.a);   // solid things: webs, ice
  vec3 lit = vec3(0.);
  for (int i = 0; i < nL; i++) { float d = length(p - uL[i].xy) / uL[i].z; lit += uLc[i] * uL[i].w / (1. + d*d*4.) * exp(-d*.9); }
  c += (c + .006) * lit;
  for (int i = 0; i < nP; i++) { vec2 d = vec2(uv.x * uAsp, uv.y) - uP[i].xy; float R = uP[i].z; if (R < .002) continue;
    float a = atan(d.y, d.x), r = length(d), sp = uP[i].w; vec2 ca = vec2(cos(a), sin(a));
    float wob = (fbm(ca * 2.6 + vec2(uT * .9, -uT * .7)) - .5) * .13 * R, e = (r + wob - R) / R;
    vec2 q = d / R;
    vec3 in3;
    if (uInAsp > 0.) { vec2 u = q * .5; u.x /= uInAsp > 1. ? uInAsp : 1.; u.y *= uInAsp < 1. ? uInAsp : 1.; in3 = lin(texture(uIn, u * .94 + .5).rgb); }
    else in3 = space(q * .5 * (1. + .25 * r / R) + 3., r, uPc[i].rgb);
    float hole = smoothstep(.012, -.012, e);
    in3 *= 1. - .55 * smoothstep(-.5, 0., e);
    c = mix(c, in3, hole);
    // rim: flowing strands that chase each other round the edge
    vec2 sw = vec2(cos(a + sp), sin(a + sp)), s2 = vec2(cos(a - sp * .6), sin(a - sp * .6));
    float s = fbm(sw * 3.2 + e * 5.) , z = fbm(s2 * 5.5 - e * 9. + 4.);
    float rim = exp(-abs(e) * 34.) * (1.2 + 2.6 * s) + exp(-abs(e + .05 * (s - .5) * 4.) * 70.) * 3. * z + exp(-abs(e) * 8.) * .5 * smoothstep(.4, .75, z);
    vec3 col = mix(uPc[i].rgb, vec3(1.), clamp(exp(-abs(e) * 80.) * .75, 0., 1.));
    em += col * rim * uPc[i].a; }
  for (int i = 0; i < nF; i++) { vec2 d = (vec2(uv.x * uAsp, uv.y) - uFd[i].xy) / uFd[i].z; float r = length(d), op = uFd[i].w, g = uFc[i].a;
    if (r > 1.12) continue; float z = sqrt(max(0., 1. - r*r)), vis = 1., rimG = 0.;
    if (g > 0.) { float gy = (g - uFd[i].y) / uFd[i].z, k = sqrt(max(0., 1. - gy*gy)), low = gy + .16 * sqrt(max(0., k*k - d.x*d.x)); vis = smoothstep(.012, -.012, d.y - low); rimG = exp(-abs(d.y - low) * 60.) * step(abs(d.x), k); }
    float h = .5 - d.y * .5, cut = op * 1.25, rev = smoothstep(cut, cut - .06, h), band = exp(-abs(h - cut + .03) * 30.) * step(op, .999);   // grows up from the ground
    float e = hexEdge(d / (z + .55) * 7.), line = smoothstep(.07, .01, e), fr = pow(1. - z, 2.6), pat = .5 + .5 * sin(h * 22. - uT * 3.), edge = exp(-abs(r - .985) * 55.);
    float I = line * (.05 + .13 * pat * pat + .3 * fr) + fr * .5 * step(r, 1.) + edge * 1.5 + .012, w = 0.; vec3 n = vec3(d, z);
    for (int j = 0; j < nH; j++) { if (int(uH[j].w) != i) continue; vec2 q = (uH[j].xy - uFd[i].xy) / uFd[i].z; q *= min(1., .93 / (length(q) + 1e-4)); vec3 hn = vec3(q, sqrt(1. - dot(q, q)));
      float a = uH[j].z, s = distance(n, hn), ring = exp(-pow((s - a * 1.7) * 6.5, 2.)) * exp(-a * 2.1); w += ring * (.35 + 3.2 * line) + exp(-s*s*9.) * exp(-a * 5.) * (1.2 + 3. * line); }
    em += (uFc[i].rgb * (I + w + band * (.6 + 1.6 * line)) + vec3(1.) * (w * line * .35 + edge * .12)) * rev * vis * step(r, 1.1) + uFc[i].rgb * rimG * 1.3 * min(1., op * 3.); }
  oC = vec4(c + em, 1.); oE = vec4(em + e0, 1.); }`;

// Background 1: the scene without the person (premultiplied, with a hole where they stand), or the new picture
export const BGP = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D uF, uMk, uBg; uniform float uK; uniform vec4 uFit; uniform vec2 uPx;
void main(){ float a = 0.; for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) a = max(a, texture(uMk, uv + vec2(i, j) * uPx * 3.).r);
  float w = 1. - smoothstep(.02, .3, a); vec2 b = (uv - .5) * uFit.xy + .5 + uFit.zw; o = mix(vec4(pow(texture(uF, uv).rgb, vec3(2.2)) * w, w), vec4(pow(texture(uBg, b).rgb, vec3(2.2)), 1.), uK); }`;
// Background 2: fill the hole from its surroundings, blur, look, the person's shadow
export const BGM = `#version 300 es
precision highp float; in vec2 uv; layout(location=0) out vec4 oC; layout(location=1) out vec4 oE; uniform sampler2D uP, uMk; uniform vec2 uPx; uniform float uBlur, uSat; uniform vec3 uGn; uniform vec4 uShd;
vec4 fill(vec2 v){ vec4 s = vec4(0.); for (int l = 0; l < 10; l++) s += (1. - s.a) * textureLod(uP, v, float(l)); return s / max(s.a, 1e-4); }
void main(){ vec2 v = vec2(uv.x, 1. - uv.y); vec3 c = fill(v).rgb;
  if (uBlur > .5) { vec4 s = vec4(0.); float lod = log2(max(1., uBlur * .2));
    for (int i = 0; i < 56; i++) { float k = float(i) + .5, r = sqrt(k / 56.), a = k * 2.39996; vec4 x = textureLod(uP, v + vec2(cos(a), sin(a)) * r * uBlur * uPx, lod); float l = dot(x.rgb, vec3(.2,.7,.1)); s += x * (1. + 5. * l * l); }
    float h = s.a / 56.; c = mix(c, s.rgb / max(s.a, 1e-4), smoothstep(.02, .25, h) * min(1., uBlur * .5)); }
  c = mix(vec3(dot(c, vec3(.2126,.7152,.0722))), c, uSat) * uGn;
  if (uShd.y > 0.) { float h = (uShd.x - uv.y) / uShd.w, m;                                             // the person's outline laid down on the ground, softer with distance
    if (h > 0.) m = textureLod(uMk, vec2(uv.x - h * uShd.z * uPx.x / uPx.y, uShd.x - h), 2.5 + h * 5.).r * exp(-h * 1.1) * step(h, uShd.x); else m = textureLod(uMk, vec2(uv.x, uShd.x - .012), 4.).r * exp(h * uShd.w * 70.);
    c *= 1. - uShd.y * m; }
  oC = vec4(c, 1.); oE = vec4(0., 0., 0., 1.); }`;
// The person, laid over the background and the effects behind them; lit by both
export const PERSON = `#version 300 es
precision highp float; in vec2 uv; layout(location=0) out vec4 oC; layout(location=1) out vec4 oE; uniform sampler2D uFg, uMk, uBk; uniform vec3 uMt; uniform float uAsp, uWrap; uniform int nL; uniform vec4 uL[12]; uniform vec3 uLc[12]; uniform float uRl; uniform vec4 uSun; uniform vec3 uSunC; uniform vec4 uBd, uBb; uniform vec3 uBc; uniform float uT; vec2 U;   // uBd: the person moved (up) and scaled about the feet (xy), unseen (w); uBb: only the one in this box
float lum(vec2 v){ return sqrt(dot(textureLod(uFg, v, 0.).rgb, vec3(.3,.59,.11))); }
// The person's shape is guessed from their outline (round at the edges, flat in the middle) and from light and dark in the picture (folds, faces).
// Each point then takes its light from the part of the new background it faces, compared with the background's own average.
vec3 relight(vec3 c, float rim){ vec2 S = vec2(textureSize(uMk, 0)), g = vec2(0.), A = vec2(uAsp, 1.); float R[3] = float[3](.014, .04, .095), w[3] = float[3](.25, .35, .4);
  for (int j = 0; j < 3; j++) for (int i = 0; i < 14; i++) { float an = (float(i) + float(j) * .33) * .448799; vec2 d = vec2(cos(an), sin(an)); g += d * textureLod(uMk, U + d * R[j] / A, log2(max(1., R[j] * S.y * .5))).r * w[j]; }
  vec2 n = -g * .2244, e = vec2(.005, 0.); vec2 f = vec2(lum(U + e.xy / A) - lum(U - e.xy / A), lum(U + e.yx) - lum(U - e.yx)); n -= clamp(f * .9, -.3, .3); n /= max(1., length(n) * 1.05);
  vec2 B = vec2(textureSize(uBk, 0)), q = vec2(uv.x, 1. - uv.y), o = vec2(n.x, -n.y) / A; vec3 E = vec3(0.); float l = log2(B.y * .14);
  for (int i = 0; i < 9; i++) { vec2 k = vec2(i % 3 - 1, i / 3 - 1) * .07 / A; E += textureLod(uBk, q + o * .2 + k, l).rgb * .5 + textureLod(uBk, q + o * .5 + k * 1.6, l + .7).rgb * .5; } E /= 9.;
  vec3 M = textureLod(uBk, vec2(.5), 12.).rgb, Y = vec3(.25,.65,.1); float t = smoothstep(.1, .75, length(n)); E = mix(mix(M, E, .4) * .85, E, t);      // what faces the camera gets the place's general light
  float y = dot(E, Y) + .004, v = clamp(pow(y / (dot(M, Y) + .004), 1.15), .35, 2.6); vec3 r = v * mix(vec3(1.), clamp((E + .004) / y, .0, 3.), .25 + .3 * t);            // brightness and tint apart: tint is the light's own colour
  c *= mix(vec3(1.), r, uRl);
  c += E * rim * smoothstep(.25, .9, length(n)) * uRl * .6;
  if (uSun.z > 0.) { vec2 d = uSun.xy * A - uv * A; float L = max(0., dot(n, d / max(length(d), 1e-4)) + .25 * sqrt(max(0., 1. - dot(n, n)))); c = c * (1. - .35 * min(uSun.z, 1.)) + (c * 2.2 + .12 * rim * L) * uSunC * L * uSun.z; }
  return c; }
float inB(vec2 u){ return step(uBb.x, u.x) * step(u.x, uBb.z) * step(uBb.y, u.y) * step(u.y, uBb.w); }
void main(){ U = uv; float a = texture(uMk, uv).r, gone = 0.; if (uBc.x > 0.) { vec2 s = uBd.xy + (uv - uBd.xy + vec2(0., uBc.y)) / uBc.x; float at = s.x > 0. && s.x < 1. && s.y > 0. && s.y < 1. ? texture(uMk, s).r * inB(s) : 0., an = a * (1. - inB(uv)); if (at >= an) { U = s; a = at; gone = uBd.w; } else a = an; }
  vec3 c = pow(texture(uFg, U).rgb, vec3(2.2)) * uMt; vec2 p = vec2(uv.x * uAsp, uv.y); float rim = 1. - smoothstep(.35, 1., textureLod(uMk, U, 3.5).r); vec3 lit = vec3(0.); if (uRl > 0. || uSun.z > 0.) c = relight(c, rim);
  for (int i = 0; i < nL; i++) { float d = length(p - uL[i].xy) / uL[i].z; lit += uLc[i] * uL[i].w / (1. + d*d*4.) * exp(-d*.9); }                                    // light from behind catches the outline most
  c += (c + .01) * lit * (.22 + 1.1 * rim); c += textureLod(uBk, vec2(uv.x, 1. - uv.y), 5.).rgb * rim * uWrap;
  vec3 e = vec3(0.); if (gone > 0.) { vec2 px = vec2(6.) / vec2(textureSize(uMk, 0)), g = vec2(textureLod(uMk, U + vec2(px.x * 2., 0.), 3.).r - textureLod(uMk, U - vec2(px.x * 2., 0.), 3.).r, textureLod(uMk, U + vec2(0., px.y * 2.), 3.).r - textureLod(uMk, U - vec2(0., px.y * 2.), 3.).r);
    float w = sin(U.y * 60. + uT * 5.) * .5 + sin(U.x * 41. - uT * 4.) * .5, k = smoothstep(0., 1., gone * 1.7 - .7 * (.5 + .5 * sin(U.y * 23. + U.x * 31.)) * (1. - gone)); vec2 q = vec2(uv.x, 1. - uv.y) + vec2(-g.x, g.y) * .05 + w * .0025;   // the place seen through them, bent like glass
    vec3 gl = textureLod(uBk, q, .5).rgb * 1.04 + vec3(.55,.8,1.) * rim * .09; c = mix(c, gl, k); e = vec3(.3,.7,1.) * (rim * .25 + .15) * 4. * k * (1. - k); }
  oC = vec4(c * a, a); oE = vec4(e * a, a); }`;

// Beams and the 2D light layer (lightning, glowing cracks), added on top
export const LIGHT = `#version 300 es
precision highp float; in vec2 uv; layout(location=0) out vec4 oC; layout(location=1) out vec4 oE;
uniform sampler2D uLay; uniform float uAsp, uT; uniform int nB; uniform vec4 uB[3]; uniform vec4 uBp[3]; uniform vec3 uBc[3]; uniform int nO; uniform vec4 uO[6]; uniform vec3 uOc[6]; uniform int nK; uniform vec4 uK[4]; uniform vec4 uKc[4];
${NOISE}
void main(){
  vec2 p = vec2(uv.x * uAsp, uv.y); float cov = 0.; vec3 e = pow(texture(uLay, uv).rgb, vec3(1.6)) * 5.;
  for (int i = 0; i < nB; i++) { vec2 a = uB[i].xy, b = uB[i].zw, d = b - a; float L = length(d) + 1e-5; d /= L; vec2 n = vec2(-d.y, d.x), q = p - a;
    float x = dot(q, d), y = dot(q, n), w = uBp[i].x, head = uBp[i].y * L, I = uBp[i].z, sd = uBp[i].w;
    if (x < -w * 3. || x > head + w * 3.) continue;
    float cap = max(0., max(-x, x - head)), taper = mix(.55, 1., smoothstep(0., w * 5., x));
    y += (vn(vec2(x * 9. - uT * 34., sd)) - .5) * w * .5;
    float r = length(vec2(y, cap)) / (w * taper), fl = fbm(vec2(x * 7. - uT * 26., y / w * .8 + sd));
    float core = exp(-r * r * 9.) * 5., body = exp(-r * r * 1.6) * (.45 + 1.9 * fl * fl), halo = exp(-r * 1.15) * .16;
    float h1_ = sin(x * 34. - uT * 60. + sd), h2_ = sin(x * 34. - uT * 60. + sd + 3.14159);
    float st = exp(-pow((y / w - h1_ * .95) * 6., 2.)) + exp(-pow((y / w - h2_ * .95) * 6., 2.));
    e += (mix(uBc[i], vec3(1.), .82) * core + uBc[i] * (body * 2.2 + halo + st * 1.1 * step(0., x) * step(x, head))) * I; }
  for (int i = 0; i < nK; i++) { vec2 q = (p - uK[i].xy) / uK[i].zw; float y = -q.y, sd = uK[i].x * 3. + float(i) * 11.; if (y < -.2 || y > 1.5 || abs(q.x) > 1.6) continue;   // fire
    float x = q.x + (fbm(vec2(y * 1.7 - uT * 2.3, sd)) - .48) * 1.3 * max(0., y), wd = .5 * sqrt(clamp((y + .14) * 5., 0., 1.)) * pow(clamp(1.15 - y, 0., 1.), .75) + .001;
    float n = fbm(vec2(q.x * 2.6 + sd, y * 2.1 - uT * 3.1)), n2 = fbm(vec2(q.x * 6. - sd, y * 4. - uT * 5.));
    float fl = clamp((1. - abs(x) / wd) * 1.2 + (n - .5) * (1. + 2.4 * y) + (n2 - .5) * .7 - y * .35, 0., 1.4); fl *= smoothstep(-.16, .02, y);
    vec3 body = pow(uKc[i].rgb, vec3(.72)), hot = pow(uKc[i].rgb + .002, vec3(.3)); cov = max(cov, smoothstep(.05, .6, fl) * .9 * min(1., uKc[i].a));   // fire covers what is behind it, so it keeps its colour on a bright sky
    e += (body * (fl * .5 + fl * fl) + hot * pow(fl, 3.) * .8) * uKc[i].a; }
  for (int i = 0; i < nO; i++) { vec2 d = p - uO[i].xy; float r = length(d) / uO[i].z, a = atan(d.y, d.x);
    float ray = pow(vn(vec2(a * 4.5 + uO[i].x * 40., uT * 9.)), 3.) * exp(-r * .9);
    e += (vec3(1.) * exp(-r*r*7.) * 4. + uOc[i] * (exp(-r*r*1.3) * 1.5 + exp(-r * 1.4) * .25 + ray * 1.3)) * uO[i].w; }
  oC = vec4(e, cov); oE = vec4(e, cov); }`;

// Particles, instanced quads. kind 0 light streak, 1 smoke puff, 2 solid chip. Premultiplied: light has alpha 0 (adds), matter covers.
export const PVS = `#version 300 es
in vec2 q; in vec4 a0; in vec4 a1; in vec4 a2; uniform float uAsp; out vec2 k; flat out vec4 col; flat out vec2 ks; flat out float ang;
void main(){ k = q * 2. - 1.; col = a1; ks = a2.yz; ang = a2.x; float c = cos(a2.x), s = sin(a2.x); vec2 o = k * a0.zw; vec2 p = a0.xy + vec2(o.x*c - o.y*s, o.x*s + o.y*c);
  gl_Position = vec4(p.x / uAsp * 2. - 1., 1. - p.y * 2., 0., 1.); }`;
export const PFS = `#version 300 es
precision highp float; in vec2 k; flat in vec4 col; flat in vec2 ks; flat in float ang; layout(location=0) out vec4 oC; layout(location=1) out vec4 oE;
${NOISE}
void main(){
  if (ks.x < .5) { float r = length(k); float f = max(0., 1. - r); f = f*f*(1. + 3.*exp(-dot(k,k)*8.)); vec3 c = col.rgb * col.a * f; oC = vec4(c, 0.); oE = vec4(c, 0.); }
  else if (ks.x < 1.5) { float r = length(k), n = fbm(k * 1.9 + ks.y * 37.), m = fbm(k * 4.2 + ks.y * 11.);
    float a = smoothstep(1., .15, r + (n - .5) * 1.1) * col.a * (.55 + .7 * m); a = clamp(a, 0., 1.);
    float c = cos(ang), s = sin(ang); float up = -(k.x * s + k.y * c);                                  // lit from above
    oC = vec4(col.rgb * (.62 + .4 * up + .5 * (n - .45)) * a, a); oE = vec4(0., 0., 0., a); }
  else { float e = max(abs(k.x), abs(k.y)), a = smoothstep(1., .75, e) * col.a; oC = vec4(col.rgb * a, a); oE = vec4(0., 0., 0., a); } }`;

export const BLUR = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D uX; uniform vec2 uD;
void main(){ vec2 v = vec2(uv.x, 1. - uv.y); vec3 c = texture(uX, v).rgb * .2270;
  c += (texture(uX, v + uD * 1.3846).rgb + texture(uX, v - uD * 1.3846).rgb) * .3162; c += (texture(uX, v + uD * 3.2308).rgb + texture(uX, v - uD * 3.2308).rgb) * .0703; o = vec4(c, 1.); }`;

// Bloom + camera shake + grade + grain. With no effect on screen and no grade the footage passes through unchanged.
export const FINAL = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D uS, b0, b1, b2, b3, b4; uniform float uAsp, uGlow, uFrame, uGrain, uVig, uBars, uFlash, uCA; uniform vec4 uSh; uniform vec3 uLift, uGain; uniform vec2 uSC;
float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
void main(){
  vec2 q = uv - .5; q.x *= uAsp; float c = cos(uSh.z), s = sin(uSh.z); q = mat2(c, s, -s, c) * q / uSh.w; q.x /= uAsp; q += .5 + uSh.xy; vec2 v = clamp(vec2(q.x, 1. - q.y), .001, .999);
  vec3 x = texture(uS, v).rgb; if (uCA > 0.) { vec2 d = (v - .5) * uCA; x.r = texture(uS, v + d).r; x.b = texture(uS, v - d).b; }
  x += (texture(b0, v).rgb * .35 + texture(b1, v).rgb * .28 + texture(b2, v).rgb * .24 + texture(b3, v).rgb * .2 + texture(b4, v).rgb * .16) * uGlow;
  x = x * (1. + uFlash * 5.) + uFlash * .06;   // a flash is mostly exposure, so shadows stay dark
  float m = max(x.r, max(x.g, x.b)); if (m > 1.) x = mix(x / m, vec3(1.), 1. - exp(-(m - 1.) * .45));      // too bright → towards white, hue kept
  vec3 g = pow(max(x, 0.), vec3(1. / 2.2)); float l = dot(g, vec3(.2126,.7152,.0722));
  g = g * uGain + uLift * (1. - l); g = mix(vec3(l), g, uSC.x); g = mix(g, g*g*(3. - 2.*g), uSC.y);
  vec2 w = uv - .5; g *= 1. - uVig * smoothstep(.3, .85, length(w * vec2(1.15, 1.)));
  g += (h(floor(uv * vec2(1920., 1080.)) + uFrame * 7.13) - .5) * uGrain;
  if (uBars > 0. && abs(w.y) > .5 * uAsp / uBars) g = vec3(0.);
  o = vec4(g, 1.); }`;
