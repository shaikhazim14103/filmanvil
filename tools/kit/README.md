# Starter kits

`node tools/new-film.mjs <style> <project>` builds a film project from two layers:

1. **`skeleton/`**: shared by every style. `index.html` + `main.js` (the page contract: `READY`, `render`, `DUR`, `EV`, `TEXTS`, default subtitles), `film.js` (placeholder picture), `timeline.json` (the single source of timing: voice lines, titles, sound events, shots), `mix.py` (voice + score + foley → `voice.wav`, `music.wav`, `mix.wav`), `music/score.py` (placeholder pad), `tools/kit.py` (lines, cues, checks) and `build.sh` (every step to the gate, logged). `__LIB__`, `__NAME__`, `__STYLE__`, `__GRAIN__` in text files are filled in on copy.
2. **`styles/<slug>/`**: optional, one per style.
   - `kit.json`:
     - `engine`: files under `styles/<slug>/demo/` to copy. Relative imports they reach are copied too; imports climbing to `core/` or `node_modules/` become absolute (`/core/lib.js`).
     - `exclude`: the demo's story files. The tool stops if an engine file imports one, so no story leaks into a kit.
     - `fonts` (default true): copies `demo/fonts/*` and `demo/tools/fonts.sh`.
     - `extra`: other demo files to copy as they are.
     - `grain`: mux grain for `build.sh`.
     - `notes`: added to the project's `KIT.md`.
   - `starter/`: files that replace the skeleton's, usually `film.js`, sometimes `timeline.json` or `index.html` (watercolor loads its classic-script engine there). A `starter/tools/fonts.sh` replaces the demo's when the demo fetches its fonts another way; a `starter/tools/prep.sh` runs in the build's `prep` step with `P` (project) and `PY` (Python) set, for one-time assets such as watercolor's `paper.jpg`.

## Adding a kit for a style

1. Read the style's STYLE.md §10 and list its engine files: the reusable drawing code, not the scenes, story, timeline or props of the demo.
2. Write `kit.json` and run `node tools/new-film.mjs <slug> films/kit-test-<slug>`. The tool reports an engine file that imports story code; split or skip that file.
3. Write `starter/film.js`: the smallest film that uses the engine's main calls and follows STYLE.md, with a subject unlike the demo's (a starter is a technique sample, never a story to keep). Return `texts(t)` for every title, and draw subtitles in the style or keep the default.
4. Check it: `node core/render/still.mjs films/kit-test-<slug> 1 4 8`, look at the frames on one contact sheet, then `sh films/kit-test-<slug>/build.sh` must reach the gate with no mechanical failure.
5. Add the slug to the list in `core/README.md` ("Start a film").
