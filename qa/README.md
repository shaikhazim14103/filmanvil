# Quality gate

What's new in this fork (see `NOTICE.md`): a delivery gate that turns upstream's narrative
"watch it once and judge" review (`TECHNIQUE.md` §8 / `DIRECTOR.md` §11) into explicit,
re-checkable criteria, run from the library root ($LIB) against a finished project:

```sh
node qa/scripts/gate.mjs <project> [--interval 1.5] [--final <name>.mp4] [--size WxH]   # --size 1080x1920 for vertical films
```

It runs the mechanical checks upstream already has (`readcheck.mjs`, `events.mjs`, ffmpeg
`blackdetect`) plus the new `qa/scripts/audio_metrics.py` (loudness/balance, and a voice/music
spectral-masking check upstream doesn't have — see `AUDIO_RUBRIC.md` §3), generates contact
sheets with the existing `still.mjs` + `core/render/sheet.py`, and writes `<project>/qa/report.md`.

**The one step a script can't do:** scoring `VISUAL_RUBRIC.md`'s framing/camera/readability
items needs a human or agent to actually look at the frames. The first `gate.mjs` run leaves
those as `TODO` lines in `qa/report.md` — view the generated `qa/contact-sheet*.jpg` and fill
them in (`PASS` or `FAIL @<t> — <reason>`, one per rubric item), then re-run `gate.mjs`: it
refreshes the mechanical section and leaves your filled-in answers alone.

## Exit codes
- `0` — every mechanical check and every visual rubric item passes. Safe to deliver.
- `1` — something failed (mechanical or visual). Fix it, per the one-fix-round budget in
  `VISUAL_RUBRIC.md`/`AUDIO_RUBRIC.md`, then re-run.
- `2` — mechanical checks pass, but the visual rubric still has unscored `TODO` items.

## For the masking check (`AUDIO_RUBRIC.md` §3) to run at all
Your project's mix script needs to export the voice and music stems separately, in addition to
the final mix, e.g. in a `mix.py` modeled on `styles/watercolor/demo/mix.py`:

```python
sf.write('voice.wav', vo2.astype(np.float32), SR, subtype='FLOAT')
sf.write('music.wav', mus.astype(np.float32), SR, subtype='FLOAT')
sf.write(OUTWAV or 'mix.wav', mix.astype(np.float32), SR, subtype='FLOAT')
```

Without `voice.wav`/`music.wav` in the project folder, `gate.mjs` still runs (loudness is
checked against the final file) but reports the balance and masking items as `SKIP`, not `PASS`
— don't read a `SKIP` as a pass.

## Where this plugs into the workflow
`AGENTS.md` stage 6 and `DIRECTOR.md` §11 call this gate before delivery. `qa/VISUAL_RUBRIC.md`
and `qa/AUDIO_RUBRIC.md` are the actual checklists; `qa/FLAGSHIP_STYLES.md` lists the styles
these rubrics have been run against and checked for false positives/negatives so far.
