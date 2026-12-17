# Clip editor

Cut recorded clips, photos and finished films into one video: 18 transitions, camera moves inside a shot, speed ramps, looks, 7 word-by-word caption styles, cuts on the music's beat, and music that makes room for speech. Everything runs on this computer. The clips are only read, never changed.

```sh
node tools/edit.mjs new films/<name> a.mp4 b.mp4 photo.jpg [--size 1080x1920] [--fps 30] [--music song.mp3]   # writes a starter edit.json
node tools/edit.mjs words films/<name> [--lang hi] [--model small]    # only for captions from speech: times every spoken word
node tools/edit.mjs look films/<name> [1 2.5 4] [--plain]             # stills → look.jpg; no times = the middle of every join
node tools/edit.mjs render films/<name> [--blur 8] [--out film.mp4]   # → films/<name>/film.mp4, −14 LUFS
```

Work in this order: `new`, set the shots, `words` (and correct what was misheard), `look`, `render`. Change only `edit.json`; don't write new code for an edit. For effects on one clip (a blast, a portal, a new background) make it with [`core/vfx/`](../vfx/README.md) first, then use the result here as a clip.

## edit.json

```json
{
 "size": "1920x1080", "fps": 30, "color": "#ffd23f",
 "shots": [
  { "clip": "D:/clips/a.mp4", "from": 2, "to": 5.5, "move": "in", "next": "whip" },
  { "clip": "D:/clips/b.mp4", "from": 0, "to": 3, "speed": 0.5, "next": { "with": "burn", "dur": 1 } },
  { "clip": "D:/clips/photo.jpg", "to": 3, "fit": "blur", "move": "left" }
 ],
 "captions": { "style": "pop" },
 "titles": [{ "t": 0.3, "dur": 2, "text": "Day one" }],
 "music": { "file": "D:/music/song.mp3", "start": 12, "cuts": "beat" }
}
```

**Shots.** `clip` is the only thing a shot must have.

| Field | Meaning (default) |
|---|---|
| `from`, `to` | seconds in the clip (all of it; a photo stays 3 s) |
| `speed` | 0.25 to 8 (1). The sound keeps its pitch |
| `fit` | `fill` crops to the frame; `blur` shows the whole picture over a soft copy of itself (for an upright clip in a wide video, and the other way round); `fit` leaves black (`fill`) |
| `focus` | what stays in view when cropped, `[across, down]` ([0.5, 0.5]) |
| `move` | a slow `in`, `out`, `left`, `right`, `up`, `down`, or a `punch` on every beat (none); `amount` (0.12) |
| `camera` | close-ups, snap zooms, reveals and follows inside the shot (below) |
| `shake` | a handheld camera: 0.3 to 0.6 feels natural, up to 3 (0) |
| `flash` | a photo camera's flash with its click, at these seconds of the shot: `[1.2]` |
| `ramp` | changing speed instead of `speed`: `[[0, 1], [0.8, 0.3], [1.4, 1.6]]` = from 0.8 s into the part used, slow motion; from 1.4 s, fast. 0.1 to 8; the sound's pitch follows |
| `look` | `red` (black on red, for a title sequence), `bw`, `warm`, `cold`, `night`, `film` |
| `bars` | black cinema bars, e.g. 2.39; next to `shots` it sets them for the whole video |
| `volume` | the clip's own sound (1; 0 = silent, and not used for captions) |
| `next` | the join to the following shot: a name, or `{ "with", "dur", "dir", "color", "sound" }` (`cut`) |

**Camera.** A list of moves: at second `t` of the shot, the view goes to the point `at` ([across, down] in the clip) and `zoom` (1 to 8) within `dur` seconds. `dur` 0 is a cut. Fast moves get motion blur, and moves of 0.5 s or less get a whoosh (`"sound": 0` silences it).

| Move | `camera` |
|---|---|
| close-up | `[{ "at": [0.6, 0.3], "zoom": 3 }]` |
| snap zoom | `[{ "t": 0.6, "at": [0.6, 0.3], "zoom": 2.2, "dur": 0.2 }]` |
| reveal, shoes to face | `[{ "at": [0.5, 0.85], "zoom": 3 }, { "t": 0.4, "at": [0.5, 0.3], "dur": 0.9 }]` |
| slow push to the eyes | `[{ "at": [0.5, 0.3], "zoom": 3 }, { "t": 0.1, "zoom": 3.6, "dur": 2 }]` |

A close-up enlarges the clip: from 4K, zoom 2 stays sharp in a 1920x1080 video; from a 1080p clip, keep it under about 1.5 or film a real close-up. After adding or changing a `ramp` on a shot with speech, run `words` again.

**Joins.** A join overlaps the two shots, so each shot must be longer than its joins. `dir` (`left`, `right`, `up`, `down`) is the way the picture travels; `sound: 0` silences a join.

| Feel | Names |
|---|---|
| calm | `dissolve`, `push`, `wipe`, `leak` |
| fast | `whip`, `zoom`, `spin`, `flash` |
| digital | `glitch`, `split`, `pixels`, `tiles` |
| story, magic | `burn`, `warp`, `iris`, `ripple` |
| film | `dip` (through black), `pass` (someone walks past the camera) |

Use plain cuts for most joins and one or two kinds of transition for the moments that matter. A different effect on every cut looks cheap.

**Captions.** `style`: `pop` (one to three big words, the spoken one coloured), `karaoke` (colour sweeps through the words), `box` (a pill moves from word to word), `slam` (one huge word at a time), `glow`, `type` (typed out), `clean` (plain subtitles). Also `place` (`bottom`, `middle`, `top`, or `[x, y]`), `color`, `size` (1), `words` per group, `font`, `upper`. In an upright video `bottom` stays above the lowest third, where the apps put their own buttons. The words come from:

- the speech in the clips: run `words` first. Each clip is heard once, and the words move with it when you re-cut. Read the files it names and fix misheard words there. The model is fetched only with `--download` (small: about 460 MB, once). Hindi and other languages: `--lang hi`; a bigger `--model` hears them better;
- `"lines": [{ "t0": 1, "t1": 3, "text": "…" }]`, times in the finished video;
- `"srt": "file.srt"`.

Every look and render also writes `captions.srt` for uploading.

**Titles.** `t`, `dur`, `text`; optional `at` [x, y], `size`, `color`, `font`.

**Music.** `file`, `start` (where in the song), `volume` (1; every song starts from the same loudness), `duck: false` to keep it level under speech. `"cuts": "beat"` moves each cut to the nearest beat the clip can reach, by up to 1.2 s. Music with no steady beat is reported and cuts stay where they are. Only use music you may publish.

## Checks

- Look at the joins sheet, then at one still per caption style and shape.
- `node core/render/textcheck.mjs films/<name> --size 1920x1080` checks the titles.
- `--blur 8` adds real motion blur to moves, transitions and titles. The render takes about 8 times as long, and movement inside a recorded clip doesn't change.
- If the graphics card drops the picture during a render, the tool renders again by itself, up to three times.
