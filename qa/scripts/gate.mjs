// Quality gate orchestrator: node qa/scripts/gate.mjs <project> [--interval 1.5] [--final <name>.mp4] [--size WxH]
// Run from the library root ($LIB), same as every other core/render tool.
//
// What it does automatically (DIRECTOR.md §11 / TECHNIQUE.md §8, made into hard checks):
//   - readcheck.mjs (subtitle/title hold times)
//   - events.mjs (refreshes <project>/events.json; used for DUR and a rough camera-event count)
//   - ffmpeg blackdetect on the final .mp4
//   - qa/scripts/audio_metrics.py (loudness, voice/music balance, the new masking check)
//   - a batch of contact-sheet stills (still.mjs + core/render/sheet.py)
//
// What it does NOT do (by design - this needs a human/agent actually looking at frames):
//   - score qa/VISUAL_RUBRIC.md's items against the contact sheets
// First run writes <project>/qa/report.md with the mechanical results filled in and the visual
// rubric as TODOs. Fill those in (view <project>/qa/contact-sheet-*.jpg), then re-run: the
// mechanical block refreshes, your filled-in visual answers are left alone.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const take = (k, d) => { const i = args.indexOf(k); if (i < 0) return d; const v = args[i + 1]; args.splice(i, 2); return v; };
const interval = Number(take('--interval', '1.5'));
const finalArg = take('--final', null);
const size = take('--size', null);           // e.g. 1080x1920 for vertical films; default = the tools' 1920x1080
const sizeArgs = size ? ['--size', size] : [];
const project = args[0];
if (!project) { console.error('usage: node qa/scripts/gate.mjs <project> [--interval 1.5] [--final <name>.mp4] [--size WxH]'); process.exit(2); }
if (!fs.existsSync(path.join(project, 'index.html'))) { console.error(`${project}/index.html not found - run from the library root with the project's path`); process.exit(2); }

const qaDir = path.join(project, 'qa');
fs.mkdirSync(qaDir, { recursive: true });

function run(cmd, cmdArgs, label) {
  try {
    const out = execFileSync(cmd, cmdArgs, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    return { ok: true, status: 0, out, label };
  } catch (e) {
    // e.stderr is '' (falsy but real) whenever the command printed nothing to stderr - don't let
    // that fall through to e.message (which is just "Command failed: <cmd> <args>") and pollute
    // the one real signal we have, e.stdout.
    const stderr = typeof e.stderr === 'string' ? e.stderr : (e.message || '');
    return { ok: false, status: typeof e.status === 'number' ? e.status : null, out: (e.stdout || '') + stderr, label };
  }
}

// Prefer the project's own venv Python (matches every other tool's convention). `.venv/bin/python`
// on Windows is a `sh` shim (see setup.sh's win_shim) that Node can't spawn directly - it ENOENTs
// every time - so try the real Windows exe first there; fall back to a bare python3/python last.
function runPython(pyArgs, label) {
  const candidates = ['.venv/Scripts/python.exe', '.venv/bin/python', 'python3', 'python'];
  let last = null;
  for (const c of candidates) {
    if (c.startsWith('.venv/') && !fs.existsSync(c)) continue;
    const r = run(c, pyArgs, label);
    // A script that ran and printed its own PASS/FAIL/SKIP report found this interpreter fine -
    // its exit code may still be non-zero on purpose (e.g. audio_metrics.py exits 1 on a real
    // rubric FAIL). Only keep trying other candidates on an actual launch failure.
    if (r.ok || /^(#|FAIL|PASS|SKIP)/m.test(r.out)) return r;
    last = r;
  }
  return last || { ok: false, status: null, out: 'no usable python interpreter found', label };
}

const lines = [];
const fail = (s) => lines.push(`FAIL  ${s}`);
const pass = (s) => lines.push(`PASS  ${s}`);
const skip = (s) => lines.push(`SKIP  ${s}`);

// 1. readcheck (exit 0 = pass, 1 = a real fail, 2 = the page has no window.TEXTS - not applicable, not a pass)
{
  const r = run('node', ['core/render/readcheck.mjs', project, ...sizeArgs], 'readcheck');
  if (r.ok) pass('readcheck.mjs - every on-screen text held long enough to read');
  else if (r.status === 2) skip(`readcheck.mjs - ${r.out.trim().split('\n').slice(-2).join(' / ')}`);
  else fail(`readcheck.mjs - ${r.out.trim().split('\n').slice(-3).join(' / ')}`);
}

// 2. events (also gives us DUR for the contact sheet range)
let dur = null, evCount = null;
{
  const eventsPath = path.join(project, 'events.json');
  const r = run('node', ['core/render/events.mjs', project, ...sizeArgs], 'events');
  if (r.ok && fs.existsSync(eventsPath)) {
    try {
      const data = JSON.parse(fs.readFileSync(eventsPath, 'utf8'));
      dur = data.dur; evCount = (data.ev || []).length;
      pass(`events.mjs - DUR=${dur}s, ${evCount} timed events (manually cross-check camera-move count, rubric C1)`);
    } catch { fail('events.mjs - events.json could not be parsed'); }
  } else fail(`events.mjs - ${r.out.trim().split('\n').slice(-3).join(' / ')}`);
}

// 3. final film + blackdetect
const finalPath = finalArg
  ? path.join(project, finalArg)
  : (fs.readdirSync(project).filter(f => f.endsWith('.mp4')).map(f => path.join(project, f))[0] || null);
if (finalPath && fs.existsSync(finalPath)) {
  const r = run('ffmpeg', ['-hide_banner', '-nostats', '-i', finalPath, '-vf', 'blackdetect=d=0.1:pic_th=0.98', '-an', '-f', 'null', '-'], 'blackdetect');
  const hits = (r.out.match(/black_start/g) || []).length;
  if (hits === 0) pass('ffmpeg blackdetect - no blank frames found');
  else fail(`ffmpeg blackdetect - ${hits} black segment(s) found (unless an intentional silence/blackout, DIRECTOR §6)`);
} else {
  skip(`blackdetect - no final .mp4 found in ${project} (pass --final <name>.mp4 if it's not autodetected)`);
}

// 4. audio metrics (new: loudness + balance + masking check)
{
  const pyArgs = ['qa/scripts/audio_metrics.py', project];
  // audio_metrics.py resolves --final as os.path.join(project, final), so pass it relative to
  // project (not just the basename - the final file may live above the project folder, as it
  // does for an existing style's demo/ layout).
  if (finalPath) pyArgs.push('--final', path.relative(project, finalPath));
  const r = runPython(pyArgs, 'audio_metrics');
  const got = r.out.trim().split('\n').some(l => /^(FAIL|PASS|SKIP)/.test(l));
  if (!got) {
    // the script never got to print its own report lines (couldn't launch, crashed before argparse, etc.)
    fail(`audio_metrics.py - ${r.out.trim().split('\n').slice(-3).join(' / ') || 'produced no output'}`);
  } else {
    for (const l of r.out.trim().split('\n')) {
      if (!l) continue;
      if (/^FAIL/.test(l)) fail(l.replace(/^FAIL\s*/, ''));
      else if (/^SKIP/.test(l)) skip(l.replace(/^SKIP\s*/, ''));
      else if (/^PASS/.test(l)) pass(l.replace(/^PASS\s*/, ''));
      else lines.push(l); // the "# Audio QA report for ..." header line
    }
  }
}

// 5. contact sheet (for the vision rubric step)
let sheetFiles = [];
if (dur) {
  const stillsDir = path.join(qaDir, 'stills');
  fs.mkdirSync(stillsDir, { recursive: true });
  const r = run('node', ['core/render/still.mjs', project, '--range', `0:${dur.toFixed(2)}:${interval}`, '--out', stillsDir, ...sizeArgs], 'still');
  if (r.ok) {
    // sort by the numeric timestamp in the filename (t_3.00.jpg must come before t_28.50.jpg) -
    // a plain string sort gets this wrong and scrambles the contact sheet's time order
    const stills = fs.readdirSync(stillsDir).filter(f => f.endsWith('.jpg'))
      .sort((a, b) => parseFloat(a.replace(/[^0-9.]/g, '')) - parseFloat(b.replace(/[^0-9.]/g, '')))
      .map(f => path.join(stillsDir, f));
    const chunkSize = 24;
    for (let i = 0; i < stills.length; i += chunkSize) {
      const chunk = stills.slice(i, i + chunkSize);
      const out = path.join(qaDir, stills.length > chunkSize ? `contact-sheet-${i / chunkSize + 1}.jpg` : 'contact-sheet.jpg');
      const sr = runPython(['core/render/sheet.py', out, ...chunk, '--cols', '6'], 'sheet');
      if (sr.ok) sheetFiles.push(out);
      else fail(`core/render/sheet.py - ${sr.out.trim().split('\n').slice(-2).join(' / ')}`);
    }
    if (sheetFiles.length) pass(`contact sheet(s) generated: ${sheetFiles.map(f => path.relative(project, f)).join(', ')}`);
    else if (!stills.length) fail('still.mjs captured no frames (0 stills written)');
  } else {
    fail(`still.mjs - ${r.out.trim().split('\n').slice(-3).join(' / ')}`);
  }
} else {
  skip('contact sheet - no DUR available (events.mjs failed above)');
}

// --- compose qa/report.md: replace only the mechanical block, leave any hand-filled visual block alone ---
const reportPath = path.join(qaDir, 'report.md');
const mechStart = '<!-- qa:mechanical:start -->', mechEnd = '<!-- qa:mechanical:end -->';
const mechanicalBlock = [mechStart, `_generated ${new Date().toISOString()}_`, '', ...lines, mechEnd].join('\n');

const visualTemplate = fs.readFileSync(path.join('qa', 'VISUAL_RUBRIC.md'), 'utf8')
  .split('\n').filter(l => /^- \[ \]/.test(l))
  .map(l => l.replace(/^- \[ \] /, '') + ' -> TODO: view the contact sheet(s) above and score PASS or FAIL @<t> - <reason>')
  .join('\n');

let report;
if (fs.existsSync(reportPath)) {
  const existing = fs.readFileSync(reportPath, 'utf8');
  if (existing.includes(mechStart) && existing.includes(mechEnd)) {
    report = existing.replace(new RegExp(`${mechStart}[\\s\\S]*?${mechEnd}`), mechanicalBlock);
  } else {
    report = `# QA report\n\n${mechanicalBlock}\n\n## Visual rubric (qa/VISUAL_RUBRIC.md)\n\n${visualTemplate}\n`;
  }
} else {
  report = `# QA report\n\n${mechanicalBlock}\n\n## Visual rubric (qa/VISUAL_RUBRIC.md)\n\n${visualTemplate}\n`;
}
fs.writeFileSync(reportPath, report);

const mechFails = lines.filter(l => l.startsWith('FAIL')).length;
const visualUnscored = /TODO:/.test(report);
console.log(lines.join('\n'));
console.log(`\nWrote ${reportPath}`);
if (mechFails) { console.log(`${mechFails} mechanical check(s) FAILED - fix before delivery.`); process.exit(1); }
if (visualUnscored) {
  console.log('Mechanical checks pass. Visual rubric still has TODO items: view the contact sheet(s) and fill qa/report.md before delivery.');
  process.exit(2);
}
if (/^FAIL/m.test(report)) { console.log('A visual rubric item is marked FAIL - fix and re-run before delivery.'); process.exit(1); }
console.log('All checks pass.');
