# Effects on video clips

Put effects on a recorded clip, or on a finished film. The original file is only read, never changed.

```sh
node tools/vfx.mjs new <clip> films/<name> [--from s] [--to s] [--max 1920]   # take the clip in
node tools/vfx.mjs look films/<name> 1 2.5 4 --raw                            # position grid: yellow every 0.1, red at 0.5
node tools/vfx.mjs look films/<name> 1 2.5 4                                  # the same times with effects → look.jpg
node tools/vfx.mjs render films/<name> [--workers 2]                          # → films/<name>/<clip>-vfx.mp4
```

Work in this order: take the clip in, read the positions off the grid, write `vfx.json`, look at the key moments, render. Change only `vfx.json`; don't write new effect code for a film.

## vfx.json

```json
{
 "grade": "cinematic", "vignette": 0.25,
 "effects": [
  { "type": "blast", "t": 2.4, "from": [0.47, 0.49], "to": [0.83, 0.56], "dur": 1.2 },
  { "type": "slam", "t": 8.1, "at": [0.39, 0.73], "size": 0.8 }
 ]
}
```

Positions are fractions of the frame, `[across, down]`. To follow something that moves, give keyframes instead: `[[2.4, 0.47, 0.49], [3.6, 0.52, 0.48]]` (time, across, down). Times are seconds. Sizes are fractions of the frame height.

| type | needs | optional (default) |
|---|---|---|
| `blast`: energy beam from a hand | `t` (it fires), `from`, `to` | `dur` (1.2), `charge` seconds before `t` (0.7), `size` (1) |
| `lightning`: strike, then arcs on the body | `t`, `at` (middle of the body) | `size` body height (0.5), `dur` (2), `from`, `strike` (true) |
| `portal`: ring of light onto another place | `t`, `at` | `size` radius (0.28), `dur` (4), `inside`: a picture in the project folder (deep space) |
| `slam`: shockwave, cracks, dust | `t`, `at` (the point on the ground) | `size` (1), `dur` cracks stay (3), `flat` how flat the ground looks (0.26), `dust` colour |
| `disintegrate`: turns to drifting pieces | `t`, `box` [left, top, right, bottom], `plate` | `dur` (2.5), `wind` ([0.35, -0.22]), `grain` piece size (1), `threshold` (0.13) |
| `forcefield`: see-through energy shield | `t`, `at` | `size` radius (0.3), `dur` (4), `ground` height where it meets the floor (makes it a dome), `hits` [[time, x, y], …] on its surface |
| `teleport`: gone here, appears there | `t`, `box`, `to` (where the feet land), `plate` | `gap` seconds away (0.25), `scale` size there (1), `dur` then they jump back (they stay), `smoke` colour |
| `speed`: afterimages and lightning behind a runner | `t`, `plate` | `dur` (2), `trail` seconds (0.4) |
| `hologram`: floating screen | `t`, `at` | `size` height (0.3), `dur` (4), `title`, `lines` (up to 4), `tilt` −1…1 (0.25) |
| `magic`: magic circle | `t`, `at` | `size` radius (0.25), `flat` 1 facing the camera, 0.26 on the ground (1), `dur` (3) |
| `flame`: fire on a hand or the ground | `t`, `at` (its foot) | `size` height (0.2), `width`, `dur` (3), `smoke: false` |
| `shake`: camera shake alone | `t` | `dur` (0.6) |

Every effect also takes `color` ("#rrggbb"), `strength` (1), `seed`, `volume` (1) and `sound: false`.
Whole clip: `plate` (instead of repeating it on each effect), `grade` (`none`, `cinematic`, `cold`, `warm`, `night`, `bleak`), `glow` (1), `vignette` (0), `grain` (0), `bars` (e.g. 2.39), `sound` (1; 0 = only the clip's own sound).

## Filming for it

- Use a tripod. Effects stay where you put them; a moving camera needs keyframes.
- `disintegrate`, `teleport` and `speed` need the same view without the person: film a few empty seconds in the same take. `plate` is that time in the clip, or a picture file. The box should include the person's shadow. Keep the light constant, with nothing else moving behind them. One `disintegrate`, one `teleport` and one `plate` per clip.
- `disintegrate`: stand still from `t` on. `teleport`: stay inside the box; you can move in it. `speed`: run across the picture.
- To block a shot with a force field, end a `blast` on its edge and add a hit 0.1 s after the blast's `t`.

## Limits

- Effects are drawn over the picture, so they can't pass behind a person.
- At most 6 shockwaves, 3 beams, 2 portals, 2 force fields and 4 flames on screen at once; all portals share one `inside` picture.
- `teleport` copies the person with their shadow; clothes the same colour as the background can come out with holes (lower `threshold`).
- HDR phone video isn't converted, so its colours may look flat: record in SDR.
- Frames are kept as JPEGs in the project folder; trim long clips with `--from` / `--to`.
- `lightning` and quick repeats flash brightly: lower `strength` for viewers sensitive to flashes.

New effect: add `FX.<name>` in `vfx.js` (a pure function of time) and a sound of the same name in `mix.py`.
