// Put effects on a video clip.
//   node tools/vfx.mjs new <clip> <project> [--from s] [--to s] [--max 1920]   take the clip in (frames + sound); writes a starter vfx.json
//   node tools/vfx.mjs look <project> <t> [<t> …]                             stills at those times on one sheet: <project>/look.jpg (--raw: without effects, with a position grid)
//   node tools/vfx.mjs cut <project> [--how ai|green|empty] [--key "#00b140"] [--plate 0.5]   cut the person out, to change the background or put effects behind them
//   node tools/vfx.mjs track <project> <name> <x> <y> <t> [--from s] [--to s] [--box .12]   follow a hand or a chest; use it in vfx.json as "@name"
//   node tools/vfx.mjs render <project> [--workers 2] [--out name.mp4]          sound + picture → <project>/<name>.mp4
// The original clip is only read, never changed. The effects list is explained in core/vfx/README.md.
import fs from 'fs'; import path from 'path'; import { spawnSync } from 'child_process'; import { fileURLToPath } from 'url';
const LIB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), args = process.argv.slice(2);
const die = (m, c = 1) => { console.error(m); process.exit(c); };
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args.splice(i, 2)[1] : d; }, flag = k => { const i = args.indexOf(k); return i >= 0 ? !!args.splice(i, 1) : false; };
const USAGE = 'usage: node tools/vfx.mjs new <clip> <project> [--from s] [--to s] [--max 1920] | look <project> <t>… [--raw] | cut <project> [--how ai|green|empty] [--key "#rrggbb"] [--plate s|picture] [--fast] [--low .14] [--high .6] | track <project> <name> <x> <y> <t> [--from s] [--to s] [--box .12] | render <project> [--workers 2] [--out name.mp4]';
const PY = (process.platform === 'win32' ? ['.venv/Scripts/python.exe'] : ['.venv/bin/python']).map(p => path.join(LIB, p)).find(p => fs.existsSync(p)) || (process.platform === 'win32' ? 'python' : 'python3');
let LOG = null;
function run(cmd, a, what) {
  const r = spawnSync(cmd, a, { cwd: LIB, encoding: 'utf8', maxBuffer: 1 << 28 }); const out = (r.stdout || '') + (r.stderr || '');
  if (LOG) fs.appendFileSync(LOG, `\n== ${what}\n${out}`);
  if (r.status !== 0) die(`${what} failed:\n${r.error ? r.error.message : out.trim().split('\n').slice(-15).join('\n')}`);
  return out;
}
const num = (v, n) => { if (v == null) return null; if (!Number.isFinite(+v) || +v < 0) die(`${n} must be a number of seconds`, 2); return +v; };
const from = num(opt('--from'), '--from'), to = num(opt('--to'), '--to'), max = +opt('--max', 1920), workers = opt('--workers', '2'), outName = opt('--out'), raw = flag('--raw'), how = opt('--how', 'ai'), key = opt('--key'), plate = opt('--plate'), low = opt('--low'), high = opt('--high'), fast = flag('--fast'), box = opt('--box');
const [cmd, ...rest] = args;
function backgrounds(P, cfg, clip) {   // new background pictures and videos → bg/<n>/ as frames at the clip's rate; kept until the file or its settings change
  const list = [cfg.background ?? []].flat(); if ((list.length || (cfg.effects ?? []).some(e => e.behind || ['resize', 'fly', 'invisible'].includes(e.type))) && !fs.existsSync(path.join(P, 'cut.json'))) die(`the person has to be cut out first: node tools/vfx.mjs cut ${P}`);
  list.forEach((b, i) => {
    if (!b.replace || b.replace[0] === '#') return; const f = [path.resolve(P, b.replace), path.resolve(b.replace)].find(p => fs.existsSync(p)) || die(`background not found: ${b.replace}`);
    const still = /\.(jpe?g|png|webp|bmp|tiff?)$/i.test(f), d = path.join(P, 'bg', String(i)), len = Math.min(b.to ?? 1e9, clip.frames / clip.fps) - (b.from ?? 0), id = [f, fs.statSync(f).mtimeMs, b.start ?? 0, len, clip.w, clip.h].join('|');
    try { if (JSON.parse(fs.readFileSync(path.join(d, 'bg.json'), 'utf8')).id === id) return; } catch {}
    fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d, { recursive: true }); const m = Math.round(Math.max(clip.w, clip.h) * 1.5), sc = `scale=w='min(iw,${m})':h=-2:flags=lanczos:out_color_matrix=bt601:out_range=full,format=yuvj420p`;
    run('ffmpeg', ['-y', '-loglevel', 'error', ...(still ? [] : ['-ss', String(b.start ?? 0), '-t', String(len)]), '-i', f, '-map', '0:v:0', '-vf', still ? sc : `fps=${clip.fps},${sc}`, ...(still ? ['-frames:v', '1'] : []), '-q:v', '2', path.join(d, '%06d.jpg')], 'taking the background');
    const n = fs.readdirSync(d).length; if (!n) die(`no picture came out of ${f}`); const s = JSON.parse(run('ffprobe', ['-v', 'error', '-show_streams', '-of', 'json', path.join(d, '000001.jpg')], 'reading the background')).streams[0];
    fs.writeFileSync(path.join(d, 'bg.json'), JSON.stringify({ id, frames: n, w: s.width, h: s.height }));
  });
}

if (cmd === 'new') {
  const [clip, dir] = rest; if (!clip || !dir) die(USAGE, 2);
  if (!fs.existsSync(clip)) die(`clip not found: ${clip}`);
  if (from != null && to != null && to <= from) die('--to must be later than --from', 2);
  if (!(max >= 320 && max <= 3840)) die('--max must be between 320 and 3840', 2);
  const P = path.resolve(dir), V = path.resolve(clip); if (fs.existsSync(P) && fs.readdirSync(P).length) die(`${P} exists and is not empty`);
  const info = JSON.parse(run('ffprobe', ['-v', 'error', '-show_streams', '-of', 'json', V], 'reading the clip')).streams;
  const v = info.find(s => s.codec_type === 'video'), a = info.find(s => s.codec_type === 'audio'); if (!v) die('this file has no picture');
  const fr = [v.avg_frame_rate, v.r_frame_rate].find(r => r && !/^0|\/0$/.test(r)) || '24/1', [fa, fb] = fr.split('/').map(Number); let fps = fa / fb, rate = fr;
  if (fps > 60.5) { fps = 60; rate = '60/1'; }
  fs.mkdirSync(path.join(P, 'frames'), { recursive: true }); fs.mkdirSync(path.join(P, 'logs')); LOG = path.join(P, 'logs', 'new.log');
  const cut = [...(from != null ? ['-ss', String(from)] : []), ...(to != null ? ['-t', String(to - (from || 0))] : [])];
  const sc = `fps=${rate},scale=w='2*trunc(iw*min(1,${max}/max(iw,ih))/2)':h='2*trunc(ih*min(1,${max}/max(iw,ih))/2)':flags=lanczos:out_color_matrix=bt601:out_range=full,format=yuvj420p`;
  run('ffmpeg', ['-y', '-loglevel', 'error', ...cut, '-i', V, '-map', '0:v:0', '-vf', sc, '-q:v', '2', path.join(P, 'frames', '%06d.jpg')], 'taking the frames');
  if (a) run('ffmpeg', ['-y', '-loglevel', 'error', ...cut, '-i', V, '-map', '0:a:0', '-ar', '48000', '-ac', '2', '-c:a', 'pcm_f32le', path.join(P, 'source.wav')], 'taking the sound');
  const frames = fs.readdirSync(path.join(P, 'frames')).length; if (!frames) die('no frames came out of the clip');
  const f1 = JSON.parse(run('ffprobe', ['-v', 'error', '-show_streams', '-of', 'json', path.join(P, 'frames', '000001.jpg')], 'reading a frame')).streams[0];
  fs.writeFileSync(path.join(P, 'clip.json'), JSON.stringify({ source: V, w: f1.width, h: f1.height, fps, frames }, null, 1));
  fs.writeFileSync(path.join(P, 'index.html'), '<!doctype html><html><head><meta charset="utf-8"><title>vfx</title><style>html,body{margin:0;background:#000;overflow:hidden}</style></head>\n<body><canvas id="c"></canvas><script type="module" src="/core/vfx/vfx.js"></script></body></html>\n');
  fs.writeFileSync(path.join(P, 'vfx.json'), JSON.stringify({ grade: 'none', effects: [] }, null, 1) + '\n');
  console.log(`${P}\n  ${f1.width}x${f1.height}, ${fps.toFixed(2)} fps, ${(frames / fps).toFixed(2)} s, sound: ${a ? 'yes' : 'none'}\n  next: write the effects in vfx.json, then look at a few times: node tools/vfx.mjs look ${dir} 1 2 3`);
} else if (cmd === 'cut') {
  const P = path.resolve(rest[0] || die(USAGE, 2)); if (!fs.existsSync(path.join(P, 'clip.json'))) die(`${rest[0]} is not a vfx project`); if (!['ai', 'green', 'empty'].includes(how)) die(USAGE, 2);
  LOG = path.join(P, 'logs', 'cut.log'); fs.writeFileSync(LOG, '');
  console.log(run(PY, ['-X', 'utf8', 'core/vfx/cut.py', P, '--how', how, ...(key ? ['--key', key] : []), ...(plate ? ['--plate', plate] : []), ...(low ? ['--low', low] : []), ...(high ? ['--high', high] : []), ...(fast ? ['--fast'] : [])], 'cutting out').trim().split('\n').filter(l => !/^\d+\/\d+ /.test(l)).join('\n'));
} else if (cmd === 'track') {
  const [dir, name, x, y, t] = rest, P = path.resolve(dir || die(USAGE, 2)); if (![x, y, t].every(v => v != null && Number.isFinite(+v)) || !/^[\w-]+$/.test(name)) die(USAGE, 2); if (!fs.existsSync(path.join(P, 'clip.json'))) die(`${dir} is not a vfx project`);
  console.log(run(PY, ['-X', 'utf8', 'core/vfx/track.py', P, name, x, y, t, ...(from != null ? ['--from', String(from)] : []), ...(to != null ? ['--to', String(to)] : []), ...(box ? ['--box', box] : [])], 'tracking').trim());
} else if (cmd === 'look' || cmd === 'render') {
  const [dir, ...times] = rest; if (!dir) die(USAGE, 2); const P = path.resolve(dir), C = path.join(P, 'clip.json'); if (!fs.existsSync(C)) die(`${dir} is not a vfx project (start one with: node tools/vfx.mjs new <clip> ${dir})`);
  const { w, h, fps, source } = JSON.parse(fs.readFileSync(C, 'utf8')), size = ['--size', `${w}x${h}`];
  let cfg; try { cfg = JSON.parse(fs.readFileSync(path.join(P, 'vfx.json'), 'utf8')); } catch (e) { die(`vfx.json is not valid: ${e.message}`); }
  LOG = path.join(P, 'logs', cmd + '.log'); fs.writeFileSync(LOG, ''); backgrounds(P, cfg, JSON.parse(fs.readFileSync(C, 'utf8')));
  if (cmd === 'look') {
    if (!times.length) die(USAGE, 2); const st = path.join(P, 'stills'); fs.rmSync(st, { recursive: true, force: true });
    run('node', ['core/render/still.mjs', P, ...times, ...size, '--out', st, ...(raw ? ['--q', 'raw'] : [])], 'stills');
    let pics = times.map(t => path.join(st, `t_${t}.jpg`));
    if (raw) pics = pics.map(p => { const o = p.replace('.jpg', '_grid.jpg'); run('ffmpeg', ['-y', '-loglevel', 'error', '-i', p, '-vf', 'drawgrid=w=iw/10:h=ih/10:t=1:c=yellow@0.55,drawgrid=w=iw/2:h=ih/2:t=3:c=red@0.6', o], 'grid'); return o; });
    run(PY, ['core/render/sheet.py', path.join(P, 'look.jpg'), ...pics, '--cols', String(Math.min(pics.length, w > h ? 3 : 5)), '--w', w > h ? '480' : '300'], 'sheet');
    console.log(path.join(P, 'look.jpg'));
  } else {
    const name = outName || path.basename(source).replace(/\.[^.]+$/, '') + '-vfx.mp4', out = path.join(P, name); if (path.resolve(source) === out) die('--out would overwrite the original clip');
    console.log(run(PY, ['core/vfx/mix.py', P], 'sound').trim());
    console.log(run('node', ['core/render/video.mjs', P, '--fps', String(fps), '--workers', workers, ...size, '--out', path.join(P, 'out', 'video.mp4')], 'picture').trim().split('\n').pop());
    run('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(P, 'out', 'video.mp4'), '-i', path.join(P, 'mix.wav'), '-map', '0:v', '-map', '1:a', '-vf', 'scale=in_color_matrix=bt601:in_range=full:out_color_matrix=bt709:out_range=tv,format=yuv420p',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-c:a', 'aac', '-b:a', '256k', '-shortest', '-movflags', '+faststart', out], 'joining sound and picture');
    console.log(`film: ${out}`);
  }
} else die(USAGE, 2);
