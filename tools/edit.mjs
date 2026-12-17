// Cut clips into one video: transitions, word-by-word captions, cuts on the beat, music that makes room for speech.
//   node tools/edit.mjs new <project> <clip> [<clip> …] [--size 1920x1080] [--fps 30] [--music file]   writes a starter edit.json
//   node tools/edit.mjs words <project> [--lang hi] [--model small] [--download]                       times every spoken word, for captions
//   node tools/edit.mjs look <project> [<t> …] [--plain]      stills on one sheet, <project>/look.jpg (no times: the middle of every join)
//   node tools/edit.mjs render <project> [--workers 2] [--blur 8] [--out film.mp4]
// The clips are only read, never changed. edit.json is explained in core/edit/README.md.
import fs from 'fs'; import path from 'path'; import crypto from 'crypto'; import { spawnSync } from 'child_process'; import { fileURLToPath } from 'url';
import { T, DIR, LOOKS } from '../core/edit/transitions.js';
const LIB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), args = process.argv.slice(2);
const die = (m, c = 1) => { console.error(m); process.exit(c); };
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args.splice(i, 2)[1] : d; }, flag = k => { const i = args.indexOf(k); return i >= 0 ? !!args.splice(i, 1) : false; };
const USAGE = 'usage: node tools/edit.mjs new <project> <clip> [<clip> …] [--size 1920x1080] [--fps 30] [--music file] | words <project> [--lang hi] [--model small] [--download] | look <project> [<t> …] [--plain] | render <project> [--workers 2] [--blur 8] [--out film.mp4]';
const PY = [path.join(LIB, process.platform === 'win32' ? '.venv/Scripts/python.exe' : '.venv/bin/python')].find(p => fs.existsSync(p)) || (process.platform === 'win32' ? 'python' : 'python3');
let LOG = null;
function run(cmd, a, what, ok = [0]) {
  const r = spawnSync(cmd, a, { cwd: LIB, encoding: 'utf8', maxBuffer: 1 << 28 }), out = (r.stdout || '') + (r.stderr || ''); if (LOG) fs.appendFileSync(LOG, `\n== ${what}\n${out}`);
  if (!ok.includes(r.status)) die(`${what} failed:\n${r.error ? r.error.message : out.trim().split('\n').slice(-15).join('\n')}`); return { out, code: r.status };
}
const ff = (a, what) => run('ffmpeg', ['-y', '-loglevel', 'error', ...a], what), read = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const sizeArg = opt('--size'), fpsArg = opt('--fps'), musicArg = opt('--music'), lang = opt('--lang'), model = opt('--model', 'small'), download = flag('--download'), plain = flag('--plain'), workers = opt('--workers', '2'), blur = opt('--blur'), outName = opt('--out', 'film.mp4');
const [cmd, dir, ...rest] = args; if (!cmd || !dir) die(USAGE, 2); const P = path.resolve(dir); const bad = args.find(a => a.startsWith('--')); if (bad) die(`unknown option ${bad}\n${USAGE}`, 2);

const probe = f => {
  const J = JSON.parse(run('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', f], `reading ${path.basename(f)}`).out), v = J.streams.find(s => s.codec_type === 'video' && !s.disposition?.attached_pic), a = J.streams.find(s => s.codec_type === 'audio');
  const turn = Math.abs(v?.side_data_list?.find(d => d.rotation != null)?.rotation ?? 0) % 180 === 90, [x, y] = (v?.avg_frame_rate ?? '0/1').split('/').map(Number), still = !!v && /^(png|mjpeg|webp|bmp|tiff|gif)$/.test(v.codec_name) && !(+J.format.duration > .1);
  return { video: !!v, audio: !!a, still, w: turn ? v.height : v?.width, h: turn ? v.width : v?.height, fps: x / y || 30, dur: still ? Infinity : +(v?.duration ?? J.format.duration) };
};
const find = f => [path.resolve(P, f), path.resolve(f)].find(p => fs.existsSync(p)) || die(`file not found: ${f}`);
const key = (...v) => crypto.createHash('sha1').update(v.join('|')).digest('hex').slice(0, 12), idOf = f => [f, fs.statSync(f).size, fs.statSync(f).mtimeMs];
const isNum = (v, a, b) => Number.isFinite(v) && v >= a && v <= b, need = (c, m) => { if (!c) die(`edit.json: ${m}`, 2); };

const STYLES = ['pop', 'karaoke', 'box', 'slam', 'glow', 'type', 'clean'], MOVES = ['none', 'in', 'out', 'left', 'right', 'up', 'down', 'punch'], FITS = ['fill', 'blur', 'fit'];
function check(E) {
  const m = /^(\d+)x(\d+)$/.exec(E.size ?? ''); need(m && m[1] % 2 === 0 && m[2] % 2 === 0, '"size" must look like "1920x1080", with even numbers'); need(isNum(E.fps, 10, 60), '"fps" must be 10 to 60'); need(Array.isArray(E.shots) && E.shots.length, '"shots" is empty');
  need(!E.color || /^#[0-9a-f]{6}$/i.test(E.color), '"color" must look like "#ffd23f"');
  E.shots.forEach((s, i) => { const n = `shot ${i + 1}`; need(s.clip, `${n} has no "clip"`); need((s.from ?? 0) >= 0 && (s.to == null || s.to > (s.from ?? 0)), `${n}: "to" must be later than "from"`); need(s.speed == null || isNum(s.speed, .25, 8), `${n}: "speed" must be 0.25 to 8`);
    need(!s.fit || FITS.includes(s.fit), `${n}: "fit" is one of ${FITS.join(', ')}`); need(!s.move || MOVES.includes(s.move), `${n}: "move" is one of ${MOVES.join(', ')}`); need(s.amount == null || isNum(s.amount, 0, 1), `${n}: "amount" must be 0 to 1`);
    need(!s.look || LOOKS.includes(s.look), `${n}: "look" is one of ${LOOKS.join(', ')}`); need(s.shake == null || isNum(s.shake, 0, 3), `${n}: "shake" must be 0 to 3`); need(s.bars == null || s.bars === 0 || isNum(s.bars, .4, 4), `${n}: "bars" is a shape such as 2.39, or 0`);
    if (s.flash != null) { s.flash = [s.flash].flat(); need(s.flash.every(x => isNum(x, 0, 1e5)), `${n}: "flash" is a time in the shot, or a list of them`); }
    if (s.camera) { s.camera = [s.camera].flat().map(c => ({ t: 0, dur: 0, ...c })).sort((a, b) => a.t - b.t); s.camera.forEach((c, k) => { const m = `${n}, camera ${k + 1}`; need(isNum(c.t, 0, 1e5) && isNum(c.dur, 0, 60), `${m}: "t" and "dur" are seconds`); need(c.zoom == null || isNum(c.zoom, 1, 8), `${m}: "zoom" must be 1 to 8`); need(!c.at || (c.at.length === 2 && c.at.every(v => isNum(v, 0, 1))), `${m}: "at" is [across, down], 0 to 1`); const p = s.camera[k - 1]; need(!p || c.t >= p.t + p.dur - 1e-6, `${m} starts before the move before it has ended`); }); }
    if (s.ramp) { need(s.speed == null, `${n}: use "speed" or "ramp", not both`); need(Array.isArray(s.ramp) && s.ramp.length && s.ramp.every((r, k) => Array.isArray(r) && isNum(r[0], 0, 1e5) && isNum(r[1], .1, 8) && (!k || r[0] > s.ramp[k - 1][0])), `${n}: "ramp" is a list of [seconds, speed] in order, speeds 0.1 to 8`); }
    const j = s.next = typeof s.next === 'string' ? { with: s.next } : { with: 'cut', ...s.next }; need(j.with === 'cut' || T[j.with], `${n}: no transition "${j.with}"; there are cut, ${Object.keys(T).join(', ')}`); need(!j.dir || DIR[j.dir], `${n}: "dir" is left, right, up or down`); need(!j.color || /^#[0-9a-f]{6}$/i.test(j.color), `${n}: "color" must look like "#ffd23f"`);
    j.dur = j.with === 'cut' ? 0 : j.dur ?? T[j.with].dur; need(j.with === 'cut' || isNum(j.dur, .1, 3), `${n}: the transition's "dur" must be 0.1 to 3`); });
  need(E.bars == null || isNum(E.bars, .4, 4), '"bars" is a shape such as 2.39');
  const c = E.captions; if (c) { c.style ??= 'pop'; c.place ??= 'bottom'; need(STYLES.includes(c.style), `captions "style" is one of ${STYLES.join(', ')}`); need(Array.isArray(c.place) || ['top', 'middle', 'bottom'].includes(c.place), 'captions "place" is top, middle, bottom or [x, y]'); }
  (E.titles ?? []).forEach((t, i) => need(t.text && isNum(t.t, 0, 1e5) && isNum(t.dur, .3, 1e4), `title ${i + 1} needs "text", "t" and "dur"`));
  return [+m[1], +m[2]];
}

// ---- words → groups on screen ----
const srt = f => fs.readFileSync(f, 'utf8').replace(/\r/g, '').split(/\n\s*\n/).map(b => b.match(/(\d+):(\d+):(\d+)[,.](\d+)\s*-->\s*(\d+):(\d+):(\d+)[,.](\d+)[^\n]*\n([\s\S]+)/)).filter(Boolean).map(m => { const s = i => +m[i] * 3600 + +m[i + 1] * 60 + +m[i + 2] + +m[i + 3] / 1000; return { t0: s(1), t1: s(5), text: m[9].replace(/<[^>]+>/g, '').replace(/\n/g, ' ').trim() }; });
const spread = l => { const w = /[぀-ヿ㐀-鿿]/.test(l.text) && !/\s/.test(l.text) ? l.text.match(/.{1,3}/gu) : l.text.trim().split(/\s+/), n = w.map(x => [...x].length + 1.5), sum = n.reduce((a, b) => a + b, 0); let t = l.t0; return w.map((text, i) => { const d = (l.t1 - l.t0) * n[i] / sum, o = { text, t0: t, t1: t + d }; t += d; return o; }); };
function group(words, max, dur) {   // a new group after a sentence, after a pause, or when full
  const G = []; let g = [];
  words.forEach((w, i) => { g.push(w); const n = words[i + 1]; if (!n || g.length >= max || /[.!?।…。！？]["'”’)]*$/.test(w.text) || n.t0 - w.t1 > .45 || (g.length >= Math.max(2, max - 1) && /[,;:،，]$/.test(w.text)) || n.line !== w.line) { G.push(g); g = []; } });
  return G.map((g, i) => { const t0 = Math.max(0, g[0].t0 - .04), nx = G[i + 1]; return { t0, t1: Math.min(dur, nx ? Math.max(t0 + .05, nx[0].t0 - .04) : 1e9, Math.max(g.at(-1).t1 + .35, t0 + .7)), words: g }; });
}
const wordsFile = f => path.join(P, 'words', key(...idOf(f)) + '.json');

// ---- a shot whose speed changes is made into a clip of its own first; everything after that treats it as an ordinary clip ----
function ramped(s, f, v, fps) {
  const from = s.from ?? 0, len = Math.min(s.to ?? Infinity, v.dur) - from, R = s.ramp, step = .04, pieces = []; need(len > 0 && Number.isFinite(len), `"ramp" needs a video with a part between "from" and "to"`);
  const at = x => { let y = R[0][1]; for (let i = 1; i < R.length; i++) { const k = Math.max(0, Math.min(1, (x - R[i][0] + .12) / .24)), e = k * k * (3 - 2 * k); y = Math.exp(Math.log(y) * (1 - e) + Math.log(R[i][1]) * e); } return y; };
  for (let a = 0; a < len - 1e-6; a += step) { const d = Math.min(step, len - a), sp = +at(a + d / 2).toFixed(4), l = pieces.at(-1); if (l && l[2] === sp) l[1] += d; else pieces.push([a, d, sp]); }
  const d = path.join(P, 'ramps'), base = path.join(d, key(...idOf(f), from, len, fps, JSON.stringify(R))), out = base + '.mp4', dur = pieces.reduce((x, p) => x + p[1] / p[2], 0); if (fs.existsSync(out)) return out;
  fs.mkdirSync(d, { recursive: true }); const js = base + '.json', vf = base + '.txt'; fs.writeFileSync(js, JSON.stringify(pieces)); fs.writeFileSync(vf, `setpts='(${pieces.map(([a, l, sp]) => `clip((PTS-STARTPTS)*TB-${a.toFixed(4)},0,${l.toFixed(4)})*${(1 / sp).toFixed(5)}`).join('+')})/TB',fps=${fps}`);
  if (v.audio) { ff(['-ss', String(from), '-t', String(len), '-i', f, '-map', '0:a:0', '-ar', '48000', '-ac', '2', '-c:a', 'pcm_f32le', base + '.a.wav'], 'sound of a speed change'); run(PY, ['-X', 'utf8', 'core/edit/ramp.py', base + '.a.wav', base + '.b.wav', js], 'sound of a speed change'); }
  ff(['-ss', String(from), '-t', String(len), '-i', f, ...(v.audio ? ['-i', base + '.b.wav', '-map', '1:a'] : []), '-map', '0:v:0', '-/filter:v', vf, '-t', String(dur), '-c:v', 'libx264', '-crf', '12', '-preset', 'fast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '256k', base + '.tmp.mp4'], 'a speed change');
  for (const x of ['.a.wav', '.b.wav', '.json', '.txt']) fs.rmSync(base + x, { force: true }); fs.renameSync(base + '.tmp.mp4', out); return out;
}

// ---- edit.json → plan.json, with the frames and sound each shot needs (kept until a shot's own settings change) ----
function plan() {
  let E; try { E = read(path.join(P, 'edit.json')); } catch (e) { die(e.code === 'ENOENT' ? `${dir} has no edit.json (start with: node tools/edit.mjs new ${dir} <clips>)` : `edit.json is not valid: ${e.message}`); }
  const [W, H] = check(E), fps = E.fps, color = E.color ?? '#ffd23f', notes = [];
  const shots = E.shots.map((s, i) => { let f = find(s.clip), v = probe(f); if (!v.video) die(`${s.clip} has no picture`); if (s.ramp) { f = ramped(s, f, v, fps); v = probe(f); s = { ...s, from: 0, to: undefined }; E.shots[i].next = s.next; } const sp = s.speed ?? 1, from = s.from ?? 0; need(from < v.dur, `shot ${i + 1} starts at ${from} s but ${path.basename(f)} is ${v.dur.toFixed(2)} s long`); if (v.still && s.to == null) s.to = from + 3;
    if (s.to > v.dur + .05) notes.push(`shot ${i + 1}: ${path.basename(f)} ends at ${v.dur.toFixed(2)} s, so the shot stops there`); const to = Math.min(s.to ?? Infinity, v.dur); return { ...s, f, v, sp, from, dur: (to - from) / sp, room: v.still ? Infinity : (v.dur - from) / sp, move: s.move ?? 'none', fit: s.fit ?? 'fill' }; });
  // music, and cuts moved to its beat: each cut goes to the nearest beat its clip can reach
  let beats = []; const M = E.music && { volume: 1, ...(typeof E.music === 'string' ? { file: E.music } : E.music) };
  if (M) { const f = find(M.file), st = M.start ?? 0, B = path.join(P, 'beats-' + key(...idOf(f), st) + '.json'); M.f = f; if (!fs.existsSync(B)) run(PY, ['-X', 'utf8', 'core/edit/beats.py', f, B, String(st)], 'finding the beat'); const b = read(B); beats = b.beats; notes.push(b.steady ? `music: ${b.bpm} beats a minute` : 'music: no steady beat found, so cuts stay where you put them'); }
  const need2 = M?.cuts === 'beat' && beats.length > 3; let t = 0, snapped = 0;
  shots.forEach((s, i) => {
    const last = i === shots.length - 1, j = s.next, pj = i ? shots[i - 1].next.dur : 0; if (last) s.next = null;
    if (need2 && !last) { const mid = t + s.dur - j.dur / 2, min = t + pj + j.dur / 2 + .25, max = t + s.room - j.dur / 2, c = beats.filter(b => b >= min && b <= max).sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid))[0]; if (c != null && Math.abs(c - mid) < 1.2) { s.dur = c + j.dur / 2 - t; snapped++; } }
    s.dur = Math.max(1, Math.round(s.dur * fps)) / fps; const short = pj + (last ? 0 : j.dur); if (s.dur < short + .05) die(`edit.json: shot ${i + 1} lasts ${s.dur.toFixed(2)} s, but its transitions need ${short.toFixed(2)} s: make the shot longer or the transitions shorter`, 2);
    s.start = Math.round(t * fps) / fps; if (!last) { j.dur = Math.round(j.dur * fps) / fps; t = s.start + s.dur - j.dur; }
  });
  if (need2) notes.push(`${snapped} of ${shots.length - 1} cuts moved to the beat`);
  const dur = shots.at(-1).start + shots.at(-1).dur, used = new Set();
  for (const s of shots) {
    const z = (1 + (s.move !== 'none' ? s.amount ?? .12 : 0)) * Math.max(1, ...(s.camera ?? []).map(c => c.zoom ?? 1)) * (1 + .07 * (s.shake ?? 0)), k = s.fit === 'fill' ? Math.max(W / s.v.w, H / s.v.h) : Math.min(W / s.v.w, H / s.v.h), sc = Math.min(1, k * z), w = Math.max(2, Math.round(s.v.w * sc)), h = Math.max(2, Math.round(s.v.h * sc));
    s.id = key(...idOf(s.f), s.from, s.dur.toFixed(4), s.sp, fps, w, h); used.add(s.id); const d = path.join(P, 'shots', s.id), done = path.join(d, 'shot.json'); s.dir = `shots/${s.id}`;
    if (!fs.existsSync(done)) {
      fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d, { recursive: true }); const len = s.dur * s.sp, n = Math.round(s.dur * fps);
      ff([...(s.v.still ? [] : ['-ss', String(s.from), '-t', String(len + .2)]), '-i', s.f, '-map', '0:v:0', '-vf', `${s.v.still ? '' : `setpts=(PTS-STARTPTS)/${s.sp},fps=${fps},`}scale=${w}:${h}:flags=lanczos:out_color_matrix=bt601:out_range=full,format=yuvj420p`, '-frames:v', s.v.still ? '1' : String(n), '-q:v', '2', path.join(d, '%06d.jpg')], `frames of ${path.basename(s.f)}`);
      const frames = fs.readdirSync(d).length; if (!frames) die(`no picture came out of ${s.f} at ${s.from} s`); let wav = false;
      if (s.v.audio) { const tempo = []; let r = s.sp; while (r > 2) { tempo.push('atempo=2'); r /= 2; } while (r < .5) { tempo.push('atempo=0.5'); r /= .5; } if (r !== 1) tempo.push(`atempo=${r}`); ff(['-ss', String(s.from), '-t', String(len), '-i', s.f, '-map', '0:a:0', ...(tempo.length ? ['-af', tempo.join(',')] : []), '-ar', '48000', '-ac', '2', '-c:a', 'pcm_f32le', path.join(d, 'sound.wav')], `sound of ${path.basename(s.f)}`); wav = true; }
      fs.writeFileSync(done, JSON.stringify({ frames, wav, w, h }));
    }
    const i = read(done); Object.assign(s, { frames: i.frames, w: i.w, h: i.h, wav: i.wav ? `${s.dir}/sound.wav` : null });
  }
  const C = path.join(P, 'shots'); for (const d of fs.readdirSync(C)) if (!used.has(d)) fs.rmSync(path.join(C, d), { recursive: true, force: true });
  if (M) ff(['-ss', String(M.start ?? 0), '-t', String(dur), '-i', M.f, '-map', '0:a:0', '-ar', '48000', '-ac', '2', '-c:a', 'pcm_f32le', path.join(P, 'music.wav')], 'the music');
  // captions: typed lines, an .srt, or the words heard in each clip carried to wherever the cut puts them
  let groups = []; const c = E.captions;
  if (c) {
    let w; const lines = c.lines ?? (c.srt ? srt(find(c.srt)) : null);
    if (lines) { lines.forEach((l, i) => need(l.text && l.t1 > l.t0, `caption line ${i + 1} needs "text", "t0" and a later "t1"`)); w = lines.flatMap((l, line) => spread(l).map(x => ({ ...x, line }))); }
    else {
      const miss = [...new Set(shots.filter(s => s.v.audio && (s.volume ?? 1) > 0 && !fs.existsSync(wordsFile(s.f))).map(s => path.basename(s.f)))]; if (miss.length) die(`captions need the words first: node tools/edit.mjs words ${dir}\n(not heard yet: ${miss.join(', ')}). Or type them in edit.json as "lines", or give an .srt.`);
      w = shots.flatMap((s, i) => { if (!s.v.audio || !(s.volume ?? 1)) return []; const a = i ? shots[i - 1].next.dur / 2 : 0, b = s.next ? s.next.dur / 2 : 0; return read(wordsFile(s.f)).words.map(([text, x, y]) => ({ text, t0: s.start + (x - s.from) / s.sp, t1: s.start + (y - s.from) / s.sp })).filter(x => { const m = (x.t0 + x.t1) / 2; return m >= s.start + a && m < s.start + s.dur - b; }); }).sort((a, b) => a.t0 - b.t0);
    }
    groups = group(w.filter(x => x.t0 < dur), c.words ?? { pop: 3, slam: 1e9, box: 4, glow: 4, karaoke: 6, type: 7, clean: 9 }[c.style], dur); if (c.style === 'slam') groups = groups.flatMap(g => g.words.map((x, i, a) => ({ t0: x.t0, t1: a[i + 1]?.t0 ?? g.t1, words: [x] })));
  }
  const keep = ({ start, dur, dir, frames, w, h, wav, volume, fit, move, amount, focus, camera, shake, flash, look, bars, next }) => ({ start, dur, dir, frames, w, h, wav, volume, fit, move, amount, focus, camera, shake, flash, look, bars, next });
  const out = { w: W, h: H, fps, dur, color, bars: E.bars, shots: shots.map(keep), beats: beats.filter(b => b < dur), captions: c ? { style: c.style, place: c.place, color: c.color, size: c.size, font: c.font, upper: c.upper } : null, groups, titles: E.titles ?? [], music: M ? { volume: M.volume, duck: M.duck } : null };
  fs.writeFileSync(path.join(P, 'plan.json'), JSON.stringify(out)); const ts = t => `${String(Math.floor(t / 3600)).padStart(2, '0')}:${String(Math.floor(t / 60) % 60).padStart(2, '0')}:${String(Math.floor(t) % 60).padStart(2, '0')},${String(Math.floor(t * 1000 + .5) % 1000).padStart(3, '0')}`;
  if (groups.length) fs.writeFileSync(path.join(P, 'captions.srt'), groups.map((g, i) => `${i + 1}\n${ts(g.t0)} --> ${ts(g.t1)}\n${g.words.map(w => w.text).join(' ')}\n`).join('\n')); return { ...out, notes };
}

if (cmd === 'new') {
  if (!rest.length) die(USAGE, 2); if (fs.existsSync(P) && fs.readdirSync(P).length) die(`${P} exists and is not empty`); const clips = rest.map(f => fs.existsSync(f) ? path.resolve(f) : die(`clip not found: ${f}`)), info = clips.map(f => { const v = probe(f); if (!v.video) die(`${f} has no picture`); return v; }); if (musicArg && !fs.existsSync(musicArg)) die(`music not found: ${musicArg}`);
  const tall = info[0].h > info[0].w, size = sizeArg ?? (tall ? '1080x1920' : '1920x1080'), fps = fpsArg ? +fpsArg : Math.min(60, Math.round(info.find(v => !v.still)?.fps ?? 30));
  const E = { size, fps, color: '#ffd23f', shots: clips.map((f, i) => ({ clip: f, from: 0, to: info[i].still ? 3 : +info[i].dur.toFixed(2), fit: info[i].h > info[i].w === (+size.split('x')[1] > +size.split('x')[0]) ? 'fill' : 'blur', ...(i < clips.length - 1 ? { next: 'dissolve' } : {}) })), ...(musicArg ? { music: { file: path.resolve(musicArg), volume: 1, cuts: 'beat' } } : {}) };
  check(structuredClone(E)); fs.mkdirSync(path.join(P, 'logs'), { recursive: true }); fs.writeFileSync(path.join(P, 'edit.json'), JSON.stringify(E, null, 1) + '\n');
  fs.writeFileSync(path.join(P, 'index.html'), '<!doctype html><html><head><meta charset="utf-8"><title>edit</title><link rel="stylesheet" href="/core/fonts/fonts.css"><style>html,body{margin:0;background:#000;overflow:hidden}canvas{position:absolute;left:0;top:0}</style></head>\n<body><canvas id="c"></canvas><canvas id="t"></canvas><script type="module" src="/core/edit/edit.js"></script></body></html>\n');
  console.log(`${P}\n  ${size}, ${fps} fps, ${clips.length} shots\n  next: set the shots and transitions in edit.json, then: node tools/edit.mjs look ${dir}`); process.exit(0);
}
if (!fs.existsSync(path.join(P, 'edit.json'))) die(`${dir} has no edit.json (start with: node tools/edit.mjs new ${dir} <clips>)`);
fs.mkdirSync(path.join(P, 'logs'), { recursive: true }); LOG = path.join(P, 'logs', cmd + '.log'); fs.writeFileSync(LOG, '');
if (cmd === 'words') {
  let E; try { E = read(path.join(P, 'edit.json')); check(E); } catch (e) { die(`edit.json is not valid: ${e.message}`); } const files = [...new Set(E.shots.filter(s => (s.volume ?? 1) > 0).map(s => { const f = find(s.clip); return s.ramp ? ramped(s, f, probe(f), E.fps) : f; }))].filter(f => probe(f).audio); if (!files.length) die('none of the clips has sound'); fs.mkdirSync(path.join(P, 'words'), { recursive: true });
  for (const f of files) {
    const wav = path.join(P, 'words', 'in.wav'); ff(['-i', f, '-map', '0:a:0', '-ac', '1', '-ar', '16000', wav], `sound of ${path.basename(f)}`);
    const r = run(PY, ['-X', 'utf8', 'core/edit/words.py', wav, wordsFile(f), '--model', model, ...(lang ? ['--lang', lang] : []), ...(download ? [] : ['--offline'])], `listening to ${path.basename(f)}`, [0, 3]); fs.rmSync(wav, { force: true });
    if (r.code === 3) die(download ? `the speech model "${model}" could not be downloaded (see ${LOG})` : `the speech model "${model}" is not on this computer yet. It is a one-time download from huggingface.co (small: about 460 MB, base: about 140 MB); after that it works offline.\nTo allow it: node tools/edit.mjs words ${dir} --model ${model}${lang ? ' --lang ' + lang : ''} --download`);
    console.log(`${path.basename(f)}: ${r.out.trim().split('\n').pop()}  (${path.relative(process.cwd(), wordsFile(f))})`);
  }
  console.log('read the words and fix any that were heard wrong in those files; then set "captions" in edit.json');
} else if (cmd === 'look' || cmd === 'render') {
  const pl = plan(), size = ['--size', `${pl.w}x${pl.h}`]; pl.notes.forEach(n => console.log(n)); if (cmd === 'look') {
    const times = rest.length ? rest : pl.shots.length > 1 ? pl.shots.slice(1).map((s, i) => (s.start + pl.shots[i].next.dur * .45).toFixed(2)) : ['0', (pl.dur / 2).toFixed(2)]; if (times.some(t => !Number.isFinite(+t))) die(USAGE, 2);
    const st = path.join(P, 'stills'); fs.rmSync(st, { recursive: true, force: true }); run('node', ['core/render/still.mjs', P, ...times, ...size, '--out', st, ...(plain ? ['--q', 'plain'] : [])], 'stills');
    run(PY, ['core/render/sheet.py', path.join(P, 'look.jpg'), ...times.map(t => path.join(st, `t_${t}.jpg`)), '--cols', String(Math.min(times.length, pl.w > pl.h ? 4 : 6)), '--w', pl.w > pl.h ? '400' : '240'], 'sheet'); console.log(`${pl.dur.toFixed(2)} s, ${pl.shots.length} shots; joins at ${pl.shots.slice(1).map(s => s.start.toFixed(2)).join(', ') || 'none'}\n${path.join(P, 'look.jpg')}`);
  } else {
    const out = path.join(P, outName); if (pl.shots.length && read(path.join(P, 'edit.json')).shots.some(s => find(s.clip) === out)) die('--out would overwrite one of your clips'); console.log(run(PY, ['-X', 'utf8', 'core/edit/sound.py', P], 'sound').out.trim().split('\n').pop());
    const shoot = ['core/render/video.mjs', P, '--fps', String(pl.fps), '--workers', workers, ...size, ...(blur ? ['--blur', blur] : []), '--out', path.join(P, 'out', 'video.mp4')]; let r;
    for (let k = 0; k < 3; k++) { r = run('node', shoot, 'picture', k < 2 ? [0, 1] : [0]); if (r.code === 0) break; if (!/context .*was lost/.test(r.out)) die(`picture failed:\n${r.out.trim().split('\n').slice(-15).join('\n')}`); console.log('the graphics card dropped the picture partway; rendering again'); }
    console.log(r.out.trim().split('\n').pop());
    const L = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', path.join(P, 'mix.wav'), '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'], { encoding: 'utf8' }).stderr.match(/\{[^{}]*"input_i"[^{}]*\}/), m = L && JSON.parse(L[0]), quiet = !m || !(+m.input_i > -60);
    const af = quiet ? 'anull' : `loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true,aresample=48000`;
    ff(['-i', path.join(P, 'out', 'video.mp4'), '-i', path.join(P, 'mix.wav'), '-map', '0:v', '-map', '1:a', '-vf', 'scale=in_color_matrix=bt601:in_range=full:out_color_matrix=bt709:out_range=tv,format=yuv420p', '-af', af, '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-c:a', 'aac', '-b:a', '256k', '-shortest', '-movflags', '+faststart', out], 'joining sound and picture'); console.log(`film: ${out}`);
  }
} else die(USAGE, 2);
