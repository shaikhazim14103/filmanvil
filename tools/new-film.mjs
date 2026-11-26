// Start a film project from a style's starter kit:   node tools/new-film.mjs <style> <project-dir> [--force]
// <style>: folder (impasto), or gallery name in English or Chinese ("Impasto Oil Painting", "油画厚涂").
// Copies the shared skeleton (tools/kit/skeleton: page contract, timeline.json, mix, placeholder score, one-command build.sh)
// and, when the style has a kit (tools/kit/styles/<slug>/kit.json), its engine files, fonts and a starter film.js.
// Run it after TREATMENT.md is written: it copies the style's engine, never the demo's story.
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';

const LIB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2), force = args.includes('--force');
const [styleArg, dirArg] = args.filter(a => !a.startsWith('--'));
const die = (m, c = 1) => { console.error(m); process.exit(c); };
if (!styleArg || !dirArg) die('usage: node tools/new-film.mjs <style> <project-dir> [--force]', 2);

// —— find the style ——
const STY = path.join(LIB, 'styles');
const all = fs.readdirSync(STY).filter(s => !s.startsWith('_') && fs.existsSync(path.join(STY, s, 'style.json')))
  .map(s => JSON.parse(fs.readFileSync(path.join(STY, s, 'style.json'), 'utf8')));
const key = styleArg.trim().toLowerCase();
const style = all.find(s => s.slug === key) || all.find(s => s.en.toLowerCase() === key || s.cn === styleArg.trim())
  || (() => { const m = all.filter(s => s.slug.includes(key) || s.en.toLowerCase().includes(key) || s.cn.includes(styleArg.trim())); return m.length === 1 ? m[0] : null; })();
if (!style) {
  const near = all.filter(s => s.slug.includes(key.slice(0, 4)) || s.en.toLowerCase().includes(key.split(' ')[0])).slice(0, 5);
  die(`no style matches "${styleArg}".` + (near.length ? ' Closest: ' + near.map(s => `${s.slug} (${s.en})`).join(', ') : ' See styles/README.md.'));
}
const slug = style.slug, DEMO = path.join(STY, slug, 'demo');

// —— target ——
const P = path.resolve(dirArg), NAME = path.basename(P);
if (fs.existsSync(P) && fs.readdirSync(P).length && !force) die(`${P} exists and is not empty (--force adds the kit files over it)`);
fs.mkdirSync(P, { recursive: true });
const libPosix = LIB.split(path.sep).join('/');
const KIT = path.join(LIB, 'tools', 'kit', 'styles', slug);
const kit = fs.existsSync(path.join(KIT, 'kit.json')) ? JSON.parse(fs.readFileSync(path.join(KIT, 'kit.json'), 'utf8')) : null;
const fill = s => s.replaceAll('__LIB__', libPosix).replaceAll('__NAME__', NAME).replaceAll('__STYLE__', style.en).replaceAll('__GRAIN__', String(kit?.grain ?? 2));
const TEXT = /\.(html|js|mjs|json|py|sh|css|md|txt)$/i;
const copied = [];
function put(src, rel, transform) {
  const dst = path.join(P, rel); fs.mkdirSync(path.dirname(dst), { recursive: true });
  if (TEXT.test(src)) { let s = fs.readFileSync(src, 'utf8'); s = fill(s); if (transform) s = transform(s); fs.writeFileSync(dst, s); }
  else fs.copyFileSync(src, dst);
  copied.push(rel.split(path.sep).join('/'));
}
function walk(dir, base = dir) { return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(dir, e.name), base) : [path.relative(base, path.join(dir, e.name))]); }

// 1. skeleton
const SK = path.join(LIB, 'tools', 'kit', 'skeleton');
for (const rel of walk(SK)) put(path.join(SK, rel), rel);

// 2. style kit: engine files (with every relative import they reach inside demo/), fonts, starter
const engine = [];
if (kit) {
  // imports that climb to the library (../../../core/lib.js) become absolute (/core/lib.js): the render server serves the library root
  const absLib = s => s.replace(/(['"])(?:\.\.\/)+(core|node_modules)\//g, '$1/$2/');
  const seen = new Set(), queue = [...(kit.engine || [])];
  while (queue.length) {
    const rel = path.normalize(queue.shift()); if (seen.has(rel)) continue; seen.add(rel);
    const src = path.join(DEMO, rel);
    if (!src.startsWith(DEMO + path.sep) || !fs.existsSync(src)) die(`kit.json for ${slug}: ${rel} is not a file in styles/${slug}/demo/`);
    if (/\.(m?js)$/.test(rel)) {
      const code = fs.readFileSync(src, 'utf8');
      for (const m of code.matchAll(/(?:from\s*|import\s*\(?\s*)['"](\.{1,2}\/[^'"]+)['"]/g)) {
        const dep = path.normalize(path.join(path.dirname(rel), m[1]));
        if (dep.startsWith('..')) { if (!/^(\.\.[\\/])+(core|node_modules)[\\/]/.test(dep)) die(`${rel} imports ${m[1]}, outside the demo: add it to the kit by hand`); continue; }
        if ((kit.exclude || []).includes(dep.split(path.sep).join('/'))) die(`${rel} imports ${m[1]}, which kit.json excludes (story code): fix the kit`);
        queue.push(dep);
      }
      put(src, rel, absLib);
    } else put(src, rel);
    engine.push(rel.split(path.sep).join('/'));
  }
  // fonts: the demo's fonts.css, font files already fetched, licences, and the fetch script
  const FD = path.join(DEMO, 'fonts');
  if (kit.fonts !== false && fs.existsSync(FD)) for (const f of fs.readdirSync(FD)) if (fs.statSync(path.join(FD, f)).isFile()) put(path.join(FD, f), path.join('fonts', f));
  if (kit.fonts !== false && fs.existsSync(path.join(DEMO, 'tools', 'fonts.sh'))) put(path.join(DEMO, 'tools', 'fonts.sh'), path.join('tools', 'fonts.sh'));
  for (const rel of kit.extra || []) put(path.join(DEMO, rel), rel);
  // starter files (film.js, timeline.json…) override the skeleton's
  const ST = path.join(KIT, 'starter');
  if (fs.existsSync(ST)) for (const rel of walk(ST)) put(path.join(ST, rel), rel);
}

// 3. KIT.md: the project's map
const styleMd = fs.readFileSync(path.join(STY, slug, 'STYLE.md'), 'utf8');
const sec10 = (styleMd.match(/^## 10\.[^\n]*\n([\s\S]*?)(?=^## 11\.|\n---|$(?![\s\S]))/m) || [, ''])[1].trim();
const rel = p => path.relative(P, p).split(path.sep).join('/');
fs.writeFileSync(path.join(P, 'KIT.md'), `# ${NAME}: ${style.en} (${style.cn})

Started from the ${kit ? 'starter kit' : 'shared skeleton (this style has no kit yet)'} by \`node tools/new-film.mjs ${slug} …\`.
The style's rules: \`${rel(path.join(STY, slug, 'STYLE.md'))}\` (read it all). This file is only the map.

## Where things go
| File | What you change there |
|---|---|
| \`timeline.json\` | **all timing**: \`dur\`, \`fps\`, \`voice\` (engine \`kokoro\` or \`edge\`, voice, speed, lang, asr), \`vo\` lines (\`id\`, \`t\`, \`text\`, optional \`sub\`, \`say\`, \`asr\`), \`titles\`, \`sfx\` events, \`shots\`, \`music\` (bpm, root) |
| \`film.js\` | the picture: \`setup()\` once, \`draw(t)\` per frame, \`texts(t)\` for readcheck, optional \`subtitles: false\` / \`subFont\` |
| \`main.js\`, \`index.html\` | the page contract; rarely touched |
| \`mix.py\` | foley by event type (\`FOLEY\`), levels, ducking; writes voice.wav, music.wav, mix.wav |
| \`music/score.py\` | placeholder pad: replace it with a score that follows STYLE.md §7 |
${engine.length ? engine.map(e => `| \`${e}\` | style engine, copied from the demo: use it, change it if the film needs to |`).join('\n') + '\n' : ''}
## Commands (from anywhere)
\`\`\`sh
sh ${rel(path.join(P, 'build.sh'))}                 # everything: fonts → voice → check → score → mix → subtitles → render → mux → gate
sh ${rel(path.join(P, 'build.sh'))} mix             # from one step to the end (steps: fonts lines voice asr score events check mix subs video mux gate)
sh ${rel(path.join(P, 'build.sh'))} voice mix       # a range of steps
\`\`\`
Logs are in \`logs/<step>.log\`; only the last line of each step is printed. Stills while working, from the library root:
\`node core/render/still.mjs <project> --range 0:${'<dur>'}:1 --out <project>/stills\` then \`.venv/bin/python core/render/sheet.py <project>/stills/sheet.jpg <project>/stills/*.jpg --w 320\`.
The film is \`${NAME}.mp4\` and \`${NAME}.srt\` in this folder; the gate report is \`qa/report.md\`.

## Engine (STYLE.md §10)
${sec10 || '(see STYLE.md)'}
${kit?.notes ? '\n## Kit notes\n' + kit.notes + '\n' : ''}`);

console.log(`${style.en} (${slug}) → ${P}`);
console.log(`  ${copied.length} files${kit ? `, engine: ${engine.join(', ') || 'none'}` : ''}`);
if (!kit) console.log(`  no starter kit for ${slug} yet: skeleton only. Copy the engine files STYLE.md §10 names into the project yourself (after the treatment).`);
console.log(`  next: edit timeline.json and film.js, then: sh ${path.relative(process.cwd(), path.join(P, 'build.sh')).split(path.sep).join('/')}`);
