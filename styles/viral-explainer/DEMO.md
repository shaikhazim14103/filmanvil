# Viral Explainer — our demo

One example among many. Don't reuse its story, arc, shots, props or timings.

Demo: *Signal Cut* (29.5 s) · `viral-explainer.mp4` · source in [`demo/`](demo/)

## Story & structure

**Logline:** the internet is a few hundred fragile wires on the sea floor, and cutting one can take a country offline.

A four-beat feed loop, not a documentary arc:

1. **Hook (0–5 s)** — a bare thesis over the dark cable map: "CUT ONE CABLE / AND A COUNTRY GOES DARK." Push-in begins; one hotspot already pulses.
2. **The network (5–10 s)** — the scale claim: "99% of the world's data runs under the sea," the cable arcs reading as the whole globe's nervous system.
3. **The cut + receipts (10–21 s)** — "a few hundred cables hold the internet up," then the REUTERS receipt (Red Sea, Mar 2024); the main hotspot flares; "an anchor drags… millions lose signal," then the AP receipt (Tonga, Jan 2022). Hotspots multiply (ripple-out).
4. **Button (21–27 s)** — bare-thesis beat, bed drops: "THERE IS NO CLOUD / ONLY SOMEONE ELSE'S WIRE." Then the sign-off card (27–29.5 s).

Why it fits the style: it is a single punchy claim backed by two real receipts, carried by kinetic captions over a dark evidence map — the native shape of §8's hot-word box, receipt drop, flare and ripple-out. Native moves spent: hook = bare-thesis beat; §3 = receipt drop ×2 + the flare; §3→4 = ripple-out; button = bare-thesis beat again.

## Shots

| # | Time | Shot | "Camera" | Native move / note |
|---|---|---|---|---|
| 1 | 0.0–5.0 | Dark cable map, hook captions | slow push-in from 1.02× | bare-thesis beat; whoosh on first caption |
| 2 | 5.0–10.0 | Map holds, scale caption | push-in continues | "99%" stat, no card |
| 3 | 9.2–14.6 | REUTERS receipt over held map | hold | receipt drop; thump at 9.2 s |
| 4 | 11.6–15.0 | "hold the internet up" caption | push-in | hot word "UP" boxed |
| 5 | 15.0–20.6 | Main hotspot flares; AP receipt | hold + pulse | the flare + receipt drop; thump at 16.0 s |
| 6 | 16.4–21 | "millions lose signal" caption | push-in | hot word "LOSE" boxed |
| 7 | 21–27 | Hotspots multiply; button captions | push-in; bed drops | ripple-out → bare-thesis; ding at 21 s |
| 8 | 27–29.5 | Sign-off card | cut to black veil | end card (library demo only) |

## Score structure

A dark, minor synth pulse (placeholder `music/score.py`): four-chord i–VI–III–VII loop, **108 bpm**, root MIDI 45 (A2), with a trimmed sub (the gate's 20–120 Hz band check sits at −2.0 dB after the trim). It states tension and ducks ≈10 dB under the voice; it has no melody over the words. Foley: a whoosh on the opening caption (0.4 s), two low thumps on the cut/reveal (9.2 s, 16.0 s, f≈80 Hz), one ding on the button (21 s). Voice: Kokoro `am_onyx`, speed 1.04, high-passed and lightly compressed, sitting ~12 dB over the bed during speech. Mastered to −14.1 LUFS / −1.5 dBTP by `mux.sh`.

## Palette & props

Ground `#06090e`; relief `#10161d`→`#1b232c`; accent (hotspots, hot-word box, credit slab, logo) `#ff3b30`; highlight (receipt swipe) `#ffd21e`; ink `#f4f6f8`; cable arcs `rgba(120,215,235,.55)`. Props: four procedural landmasses + five cable arcs (fictional, no real route), three hotspots (one "break" with fracture ticks), two receipt cards (REUTERS/Red Sea, AP/Tonga — real reporting, plain source tabs, no outlet logos), the "SIGNAL / THE SIGNAL DESK" fictional channel marks. Type: Barlow Condensed Black (captions/marks), Barlow (card body).

## End card

A near-black veil, the "● SIGNAL" logo lockup centred, a hairline rule, and the sign-off **LemoLab × Claude Opus 5.5** (27–29.5 s). This sign-off belongs to this library's demo only; a user's film carries no LemoLab credit and no copy of this card.

## Build notes

File map of `demo/`: `index.html` + `main.js` (page contract, 1080×1920), `film.js` (the whole picture + all type, self-contained Canvas 2D), `timeline.json` (timing: vo/titles/sfx/shots, bilingual `sub`, `size`), `tools/kit.py` (lines/cues/check), `tools/fonts.sh` (OFL fonts), `fonts/fonts.css`, `music/score.py` (placeholder score), `mix.py` (voice+score+foley→mix), `build.sh`, `CREDITS`, `FACTS.md`.

Build order (one command): `sh demo/build.sh` runs prep → lines → voice → asr → score → events → check → mix → subs → video → mux → stills → gate, each logged to `demo/logs/`. Partial: `sh demo/build.sh mix` from the mix on (voice/score kept). Outputs `viral-explainer.mp4` / `.srt` / `poster.jpg` in the style folder and `demo/stills/styleframe.jpg`. Render: 708 frames @ 24 fps, ~20 s on 3 workers. Gate: all mechanical checks pass (readcheck, loudness −14 LUFS, true-peak, voice/music balance + masking, blackdetect); exit 2 = visual rubric is a manual self-check.

Pitfalls tied to this demo's props: the captions are hand-timed to the voice (see `film.js` `caps[]`); if you re-voice, re-check the reveal timings. The two receipts must stay matched to `FACTS.md`; never swap in an unsourced headline.
