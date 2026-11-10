# Visual Quality Rubric

This rubric replaces "watch it once and judge" (upstream's `TECHNIQUE.md` §8 step 4) with an
explicit, per-item checklist, scored against contact sheets by the agent's own vision reading of
the rendered stills. It is derived from `DIRECTOR.md` §8 (camera), §9 (performance) and §10
(failure list) — those sections stay the source of truth; this file makes them checkable.

Generate contact sheets the same way TECHNIQUE.md §8 already does — nothing new to build here:

```sh
node core/render/still.mjs <project> 1.5 40 --range 0:<DUR>:1.5   # one still every 1.5s
python3 core/render/sheet.py <project>/out/stills "<project>/qa/contact-sheet.jpg"
```

Then look at the tiled sheet(s) and fill out `qa/report.md` with one line per item below:
`PASS` or `FAIL @<timestamp> — <reason>`.

## A. Framing (per shot)
- [ ] A1 — Key subject fills at least 1/3 of frame height at its widest point in the shot.
- [ ] A2 — Subject is not touching/clipped by the frame edge, except where the shot list calls
      for an intentional crop.
- [ ] A3 — No shot has the subject centered dead-on for more than 2 consecutive beats unless
      the style's `STYLE.md` calls for frontal symmetry.

## B. Contrast & readability
- [ ] B1 — Subject-vs-background luminance or hue contrast is visibly distinct in every sampled
      still (no same-tone-on-same-tone — DIRECTOR §10's "red on red" failure).
- [ ] B2 — Burned-in subtitles never overlap the key subject's bounding region.
- [ ] B3 — Title/text cards hold long enough to read: ≥ (chars ÷ 15 + 1.5s) for English,
      ≥ (chars ÷ 4.5 + 1.5s) for Chinese (DIRECTOR §7) — cross-check against `readcheck.mjs`,
      don't just eyeball it.

## C. Camera grammar
- [ ] C1 — At least 4 distinct camera moves/framings appear across the film (count from the cue
      map / `window.EV` events via `core/render/events.mjs`, not guesswork).
- [ ] C2 — Exactly one signature/standout shot is identifiable.
- [ ] C3 — No scene-to-scene transition is a bare default fade/cut where the style's own
      vocabulary (wipe, match-cut, whip, graphic transition, etc.) was available.
- [ ] C4 — No blank, duplicate, or black transition frame appears in the contact sheet
      (cross-check against ffmpeg `blackdetect`/`freezedetect`, don't rely on eyeballing alone).

## D. Motion & performance
- [ ] D1 — Key actions show anticipation → action → follow-through, not a snap change.
- [ ] D2 — Any `if`-branched pose change is blended/eased across at least 0.2s, never an
      instant switch inside the branch (DIRECTOR §9).
- [ ] D3 — Any effect that should track a moving subject (highlight, spotlight, particle trail)
      visibly follows it across the sampled stills — check the frames right after a camera move,
      where tracking bugs usually show up first (the "one world→screen function" rule, TECHNIQUE §2).

## E. Structural difference from the style demo
- [ ] E1 — At least 4 of these 6 differ from the style's own `DEMO.md` film: overall structure,
      opening image, signature shot, camera path, score shape, ending image (DIRECTOR §11).

## Scoring
Any single FAIL triggers exactly one fix round (DIRECTOR §11's budget), then one re-check of the
failed items only. A second FAIL on the same item after the fix round is logged in `qa/report.md`
as an accepted limitation with a one-line reason — it does not block delivery indefinitely.
