# Flagship validation run

All 12 styles in `qa/FLAGSHIP_STYLES.md` have been built from their own library reference demo
and run through `qa/scripts/gate.mjs` end to end: mechanical checks, the new audio metrics
(`audio_metrics.py`), contact sheets, and a full manual score of `qa/VISUAL_RUBRIC.md` from
those contact sheets. Full detail lives in each style's own `styles/<slug>/demo/qa/report.md`;
this is the roll-up across all 12.

## Results at a glance

| Style | Category | 2.1 gap (target 6-14dB) | 2.2 low-end (target -4..-2dB) | 3.1/3.2 masking (threshold 10%) | Visual rubric | Notable |
|---|---|---|---|---|---|---|
| visual-investigation | Edit & Documentary | PASS 10.8dB | PASS -2.6dB | **FAIL 16%** | all PASS/N/A | first masking catch |
| satellite-briefing | Evidence Films | PASS 11.7dB | FAIL -0.8dB | **FAIL 11%** | all PASS/N/A | bass-heavy score, explained |
| watercolor | Hand-drawn & Painting | PASS 13.8dB | PASS -2.7dB | **FAIL 12%** | all PASS/N/A | - |
| ink-wash | Hand-drawn & Painting | FAIL 19.0dB | PASS -3.1dB | **FAIL 22%** | can't fully score D1/D2 from stills | - |
| ukiyoe | East Asian Traditions | FAIL 16.7dB | PASS -2.5dB | **FAIL 11%** | can't fully score D1/D2 from stills | wide gap AND masking both fail |
| woodcut | Print & Printmaking | FAIL 19.9dB | FAIL -5.5dB | PASS 6% | can't fully score D1/D2 from stills | only masking PASS of the 12 |
| art-deco | Graphic & Type | PASS 9.5dB | FAIL -7.7dB | **FAIL 29%** | can't fully score D1/D2 from stills | - |
| dark-keynote | Information & Keynote | FAIL 21.5dB | FAIL -8.7dB | **FAIL 15%** | D1/D2/D3 N/A (no character rig) | most metrics failing at once |
| cel-anime-80s | Cartoon & Anime | PASS 10.9dB | FAIL -4.7dB | **FAIL 36%** | can't fully score D1/D2 from stills | worst masking of all 12, despite an ideal gap |
| microgame | Games | FAIL 16.5dB | PASS -4.3dB | **FAIL 21%** | can't fully score D1/D2 from stills | - |
| silent-film | Cinema & Eras | N/A (no voice track) | N/A | N/A | all PASS/N/A | validates the graceful-SKIP path for a voice-less style |
| brick-toy | Materials & 3D | PASS 12.2dB | PASS -3.2dB | **FAIL 23%** | **FAIL C4 @t39.0** (render glitch) | real render bug + masking catch |

## The headline finding: the masking check earns its place

**10 of the 11 styles with a voice track fail the new 1-4kHz masking check** (`AUDIO_RUBRIC.md`
§3) — and in every one of those 10, the pre-existing RMS gap check (2.1) either passes outright
(visual-investigation, satellite-briefing, watercolor, art-deco, cel-anime-80s, brick-toy — 6
cases) or fails in the *opposite* direction, i.e. the gap is wider than the target, not
narrower (ink-wash, ukiyoe, woodcut, dark-keynote, microgame). Nowhere does a narrow/insufficient
RMS gap coincide with the masking fail — meaning 2.1 alone would never have pointed at these.

The sharpest single data point is **cel-anime-80s**: a textbook 10.9dB gap, squarely inside the
"ideal" range, yet the worst masking of any style (36% of dialogue frames within 6dB in the
vocal-presence band). An overall loudness ratio says nothing about whether the voice and music
occupy the same part of the spectrum at the same moment — that's exactly the gap this check was
built to close, and the data backs that up across a real, varied 12-style sample, not a cherry-picked one.

**woodcut is the one style that passes** — and it does so with the widest RMS gap of the whole
set (19.9dB), which independently supports the idea that enough RMS separation does eventually
prevent spectral masking too; it's a correlation, just a loose and unreliable one across the
other 10 styles.

None of these are bugs in our tooling — every flagged mix is lemo-opuscar's own unmodified
reference demo (styles/ content isn't ours to rewrite per `AGENTS.md`), so these are real,
previously-invisible findings about the upstream library's own audio design, surfaced for the
first time by a check lemo-opuscar doesn't have.

## Second finding: the visual rubric caught a real render bug mechanical checks can't see

**brick-toy, C4**: a solid, hard-edged black rectangular artifact renders over the rocket's
exhaust at t=39.0s during the ignition beat (confirmed reproducible across two independent
render passes). `ffmpeg blackdetect` — the existing mechanical blank-frame check — measures
darkness across the *whole* frame at a 98% threshold, and this artifact covers only ~15% of the
frame, so it passes blackdetect clean. Only the structured contact-sheet rubric caught it. This
is the project's thesis in miniature: upstream's "watch it once and judge" review would likely
catch this too on a good day, but a mechanical check alone would not, and an itemized rubric
makes the catch repeatable and specific (exact timestamp, exact item) rather than dependent on
someone noticing.

## Other things this run confirmed

- **The graceful-SKIP path works.** silent-film has no narration track at all (a deliberate
  choice for a true 1920s silent film — the score carries every beat). `audio_metrics.py`
  correctly reports `SKIP` rather than a false `PASS` or a crash when `voice.wav`/`music.wav`
  aren't present — a real exercise of that path, not a hypothetical one.
- **readcheck.mjs's SKIP contract is sound.** 9 of the 12 styles have no `window.TEXTS`, so
  readcheck SKIPs (not a pass) and B3 (title/card hold time) is scored visually instead in every
  one of those reports — consistent, never silently treated as a pass.
- **D1/D2 (anticipation/follow-through, pose easing) are the rubric's honest limit.** Contact
  sheets sampled every 1.5s cannot reliably judge sub-second animation timing; every report says
  so explicitly rather than guessing PASS. Where a style has no character rig at all
  (visual-investigation, satellite-briefing, watercolor, dark-keynote), D1-D3 are correctly N/A
  instead.
- **Two bug classes turned up in the Windows/Node tooling along the way** (not in any style's
  content): raw Windows paths passed to dynamic `import()` throwing
  `ERR_UNSUPPORTED_ESM_URL_SCHEME` (fixed in 4 tool scripts with `pathToFileURL()`), and Python's
  `-I` isolated mode silently ignoring `PYTHONUTF8`/`PYTHONIOENCODING` (worked around with `-X
  utf8` on manual invocations; see the open item below for the real source-level fix still
  needed).

## Open items

- The `-X utf8` fix for `fonts.py`/`plates.py` (satellite-briefing) was applied as a manual
  invocation flag, not as a change to `build.sh`'s own `"$PY" -I ...` calls. Anyone running
  `build.sh` normally today still hits the crash. Needs a source-level fix.
- brick-toy's C4 render artifact is unverified against real GPU hardware — this environment
  renders WebGL in software (SwiftShader) throughout, so it's possible (not confirmed) this is a
  software-rendering-only artifact rather than something every user would hit.
- `qa/report.md` for every style lives under `styles/*/demo/qa/`, which the existing
  `.gitignore` excludes (demo project-folder output generally isn't tracked). None of the
  detailed scoring in this document's table is committed anywhere except this roll-up unless
  that's explicitly changed.
