# Effects on video clips

Put effects on a recorded clip, or on a finished film. The original file is only read, never changed.

```sh
node tools/vfx.mjs new <clip> films/<name> [--from s] [--to s] [--max 1920]   # take the clip in
node tools/vfx.mjs look films/<name> 1 2.5 4 --raw                            # position grid: yellow every 0.1, red at 0.5
node tools/vfx.mjs look films/<name> 1 2.5 4                                  # the same times with effects → look.jpg
node tools/vfx.mjs cut films/<name> [--how ai|green|empty]                     # only to change the background or put effects behind the person → check cut.jpg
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
| `portal`: ring of light onto another place | `t`, `at` | `size` radius (0.28), `dur` (4), `inside`: a picture in the project folder (deep space), `sparks: true` for a ring of flying sparks (orange) |
| `slam`: shockwave, cracks, dust | `t`, `at` (the point on the ground) | `size` (1), `dur` cracks stay (3), `flat` how flat the ground looks (0.26), `dust` colour |
| `disintegrate`: turns to drifting pieces | `t`, `box` [left, top, right, bottom], `plate` | `dur` (2.5), `wind` ([0.35, -0.22]), `grain` piece size (1), `threshold` (0.13) |
| `forcefield`: see-through energy shield | `t`, `at` | `size` radius (0.3), `dur` (4), `ground` height where it meets the floor (makes it a dome), `hits` [[time, x, y], …] on its surface |
| `teleport`: gone here, appears there | `t`, `box`, `to` (where the feet land), `plate` | `gap` seconds away (0.25), `scale` size there (1), `dur` then they jump back (they stay), `smoke` colour, `cut: true` uses the outline from the `cut` step (better for dark clothes) |
| `speed`: afterimages and lightning behind a runner | `t`, `plate` | `dur` (2), `trail` seconds (0.4) |
| `hologram`: floating screen | `t`, `at` | `size` height (0.3), `dur` (4), `title`, `lines` (up to 4), `tilt` −1…1 (0.25) |
| `magic`: magic circle | `t`, `at` | `size` radius (0.25), `flat` 1 facing the camera, 0.26 on the ground (1), `dur` (3) |
| `flame`: fire on a hand or the ground | `t`, `at` (its foot) | `size` height (0.2), `width`, `dur` (3), `smoke: false` |
| `eyebeam`: heat vision from the eyes, burns what it hits | `t`, `at` (between the eyes), `to` (keyframe it to sweep) | `dur` (2), `gap` between the eyes (0.02), `size` (1) |
| `web`: a web line shot from the wrist, sticks with a splat | `t`, `from`, `to` (keyframe it to stay on something moving) | `dur` the line stays (2.5), `size` of the splat (1) |
| `ice`: freezing beam, then ice crystals grow at the target | `t`, `from`, `to` (on the ground) | `beam` seconds (1), `dur` the ice stays (3), `shatter` seconds after `t` when it bursts, `size` (1), `flat` (0.35) |
| `aura`: power-up flames rising around the body | `t`, `at` (middle of the body) | `size` body height (0.55), `dur` (3). Best `behind: true` (after `cut`): the light then rims the person |
| `hex`: red chaos magic swirling round the hands, can be thrown | `t`, `at` (a hand) | `at2` (the other hand), `to` and `throw` (seconds after `t`) to throw it, `dur` (3), `size` (1) |
| `hit`: a punch, kick or throw lands | `t` (the frame it lands), `at` | `from` (where it came from), `size` (1), `burn: false` for a clean blow without a wound |
| `punch`: a charged fist that lands with a burst of air | `t` (the frame it lands), `at` (the fist), `to` | `size` (1), `burn: true` for a wound |
| `resize`: shrink or grow, with a little bounce | `t`, `at` (the feet), `to` the new size, 0.1 to 4 | `dur` then back (stays), `box`, `height` of the body (0.6) |
| `fly`: lifts off, hovers, lands | `t`, `at` (the feet) | `height` (0.25), `dur` (3), `box` |
| `invisible`: the place shows through them, bent like glass | `t` | `dur` (2.5), `box`, `at` (the body) for a shimmer |
| `freeze`: time stops for everything outside `box` | `t` | `box` around the one who still moves, `dur` (2), `at` where the wave starts |
| `shake`: camera shake alone | `t` | `dur` (0.6) |

`resize`, `fly` and `invisible` change the person themself: run `cut` first. Give a `plate` too, so the place behind them is the real one (without it the gap is filled from around them). With two people in the picture, `box` [left, top, right, bottom] picks one; they must not overlap. `freeze` needs a still camera, and nobody may cross the edge of the box. It can't share a pass with a background change or `behind`.

**Following a hand or a body.** Positions don't have to be typed in one by one:

```sh
node tools/vfx.mjs track films/<name> hand 0.42 0.51 1.2      # name, where it is (across, down), at which second
```

Then write `"at": "@hand"`, or `"@hand+0.02,-0.1"` for a point a little to the side. Good pairs: `from`/`at` on the hand, `to` and `body` on the target's chest. It follows forwards and backwards from that second and stops where it loses the point. Check `track.jpg`. Choose a spot with an edge or a pattern (a logo, a watch, a collar), not plain cloth. If it slips, start from another second, use `--from`/`--to` for a shorter stretch, or a bigger `--box` (0.12).

**Damage.** `blast`, `eyebeam`, `web`, `ice`, a thrown `hex` and `hit` hurt whoever they reach: a flash, a ring, sparks and pieces knocked off on the frame they land, then (all but `web` and `ice`) a torn, glowing hole with flames and smoke. They take:

- `damage` 0 (none) to 3 (1), `scar` seconds the wound stays (6), `fire: false` for a wound without flames, `bits` colour of the pieces, `ground` height where they land (0.9)
- `body`: a followed point on the target (`"@chest"`), or keyframes like `[[2, 0.62, 0.4], [2.5, 0.68, 0.42], …]`, from the hit until the wound is gone. The wound then stays on them as they stagger. Without it, it stays where it landed.

**In time with the action.** The effects can't make the target react: film the target taking the hit. Step through the clip (`look` at times 1/30 s apart) and find the frame where the arm is fully out: that is `t`. The target should start to recoil when the attack lands, this long after `t`: `eyebeam` 0.07 s, `blast` 0.1, `web` 0.12, `ice` 0.1, `hex` `throw` + 0.25, `hit` 0. If the actor reacts late or early, move `t`. Keyframe `from`/`at` so the power stays on a hand that moves.

Every effect also takes `color` ("#rrggbb"), `strength` (1), `seed`, `volume` (1) and `sound: false`.
Whole clip: `plate` (instead of repeating it on each effect), `grade` (`none`, `cinematic`, `cold`, `warm`, `night`, `bleak`), `glow` (1), `vignette` (0), `grain` (0), `bars` (e.g. 2.39), `sound` (1; 0 = only the clip's own sound).

## Background

First cut the person out, and check the edges in `cut.jpg` (the person over magenta):

| `--how` | Needs | Good to know |
|---|---|---|
| `ai` (default) | any clip of a person; once: `sh tools/fetch.sh cutout` (15 MB model, GPL-3.0, kept out of git) | two careful sweeps, about 0.7 s a frame on a 6-core PC (`--fast`: 0.2 s, rougher). Parts missing: lower `--high` (0.6). Haze left around the person: raise `--low` (0.14). Hair, fingers and fast movement are the weak spots; people only. Keep the clip's real size in mind: enlarging a small clip 2× before `new` gives sharper effects |
| `green` | an evenly lit green or blue screen | the sharpest edges; `--key "#rrggbb"` when the colour isn't found; nothing green (or blue) on the person |
| `empty` | a tripod and `--plate` (a time in the clip without the person, or a picture) | some of the person's old shadow can stay |

Then in `vfx.json`:

```json
"background": { "replace": "D:/pictures/desert.jpg", "ground": 0.73 }
```

| Key | What it does |
|---|---|
| `replace` | a picture, a video (a Framecraft film too; it loops when it is shorter; its sound isn't used) or a colour "#rrggbb" |
| `blur` | 0 to 1 |
| `look` | background only: `dark`, `night`, `bw`, `cold`, `warm`, `bright` |
| `ground` | the height of the person's feet: lays their shadow on the new ground. `shadow` strength (0.55), `lean` to the side (0.5) |
| `relight` | lights the person with the new place: each side of the body takes the brightness and colour of the part of the background it faces, and the whole person gets darker in a dark place. On by itself with `replace` (0.7); 0 = off, up to 1.5. For `look` or `blur` it is off unless you set it |
| `sun` | one more light that isn't in the picture: `{ "at": [1.3, 0.1], "color": "#ffb060", "strength": 1 }`. `at` is where it comes from and may lie outside the frame |
| `match` | how far the person's colours as a whole move towards the new background (0.35; 0.49 with the usual `relight`) |
| `person` | how much of `look` the person takes too (0.5 for `night` and `dark`, else 0) |
| `zoom`, `shift` | crop of the new picture: 1 = fills the frame, [-0.5…0.5, -0.5…0.5] |
| `start` | where a background video begins, seconds |
| `from`, `to`, `fade` | only between these times, with a fade (0.4 s; 0 = a cut) |

`background` can be a list of these with different `from`/`to`, to jump from place to place.

`"behind": true` on an effect puts it behind the person (not for `teleport`, `disintegrate`, `speed`, `shake`). Those three also can't share a clip with a background change: render the background first, then take that film in as a new clip.

The new background doesn't follow a moving camera, so use a tripod. Pick one whose light comes from the same side as on the person: `relight` adds the new light, but it can't take away hard shadows already on a face. It guesses the body's shape from the outline, so it works best with soft, even light in the clip.

## Filming for it

- Use a tripod. Effects stay where you put them; a moving camera needs keyframes.
- `disintegrate`, `teleport` and `speed` need the same view without the person: film a few empty seconds in the same take. `plate` is that time in the clip, or a picture file. The box should include the person's shadow. Keep the light constant, with nothing else moving behind them. One `disintegrate`, one `teleport` and one `plate` per clip.
- `disintegrate`: stand still from `t` on. `teleport`: stay inside the box; you can move in it. `speed`: run across the picture.
- To block a shot with a force field, end a `blast` on its edge and add a hit 0.1 s after the blast's `t`.

## Limits

- Effects are drawn over the person unless they have `"behind": true`.
- At most 6 shockwaves, 3 beams, 2 portals, 2 force fields and 4 flames on screen at once; all portals share one `inside` picture.
- `teleport` copies the person with their shadow; clothes the same colour as the background can come out with holes (lower `threshold`).
- HDR phone video isn't converted, so its colours may look flat: record in SDR.
- Frames are kept as JPEGs in the project folder; trim long clips with `--from` / `--to`.
- `lightning` and quick repeats flash brightly: lower `strength` for viewers sensitive to flashes.

New effect: add `FX.<name>` in `vfx.js` (a pure function of time) and a sound of the same name in `mix.py`.
