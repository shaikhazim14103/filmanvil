# Viral Explainer — Style Prompt

> A vertical, feed-native current-affairs short: a dark map or document field under a stack of heavy kinetic captions, where the one word that matters is boxed in alarm red and a real headline drops in as proof. It explains one claim fast, the way a scroll-stopping social clip does — hook, evidence, stakes, button.
> References (grammar only): the pacing of social news explainers (word-at-a-time captions, a logo bug, a creator credit); the "receipts" habit of investigation video (a clipping with the key phrase highlighted); the dark relief basemap of a briefing graphic. Take the *rhythm and the devices*, never a real channel's name, mark, colours, typeface or music.

## 1. Essence, and what it is not

Four traits make a frame read as Viral Explainer at a glance:

1. **Vertical 9:16, built for a muted feed.** 1080×1920. Everything is legible with the sound off; the voice only confirms what the captions already say.
2. **A dark evidence ground.** A desaturated relief map, a document, or a satellite/terrain plate — never a bright or empty background. Cool near-black with faint graticule; the subject glows out of it.
3. **Heavy kinetic captions with one hot word.** Condensed black type, UPPERCASE, word-by-word reveal, centred near the top third. Exactly one word per line may be boxed in the accent — the claim's pivot.
4. **"Receipts."** A real headline or record enters as a tilted paper card with the operative phrase swiped in highlighter yellow and a visible source line. Proof is shown, not asserted.

It is **not** a Broadcast News Package (no anchor desk, lower-third news bed, or landscape frame), **not** Caption News (which is caption-only over footage; here captions sit over a map/evidence world and share the frame with cards and hotspots), **not** a Satellite Briefing (that is a calm, horizontal, measured map read; this is vertical, fast, and sensational), and **not** a Dark Tech Keynote (no stage, product, or presenter UI). If it has an anchor, a horizontal frame, or a slow neutral tone, it has left the style.

## 2. Materials & rendering

The medium is a **compositor stack on a 2D canvas**, not a 3D scene. Layers, bottom to top: evidence ground → graticule → vector overlays (coastlines, cable/route arcs) → hotspots → vignette + grain → caption stack → evidence card → credit slab + logo bug → progress bar.

- The **ground** is baked once and only re-used with a slow scale (see §5), so relief and texture stay rock-steady while the frame pushes in. Bake it at frame size; never regenerate per frame.
- **Relief/terrain** is procedural (value-noise fBm shaded by slope) *or* a licensed satellite/terrain plate anchored to the world. Either way it is desaturated and dim.
- **Overlays** (routes, cables, borders, rivers) are thin, slightly glowing vector strokes; dashed for links/flows, solid for edges.
- **Hotspots** are the only animated map element: a soft radial accent glow with a hard dot, pulsing; a "break" adds short radial fracture ticks.
- **Grain and vignette** live in screen space (they belong to the lens, not the world). Grain is sparse and low-alpha; vignette darkens the corners so captions and cards read.

Everything that represents the world (map, routes, hotspots) is anchored to the world and moves with the push-in. Everything that is interface (captions, card, credit, logo, grain, vignette, progress) lives in screen space and never inherits the camera move.

## 3. Colour logic

- **One neutral ground, one accent, one highlight.** The ground is cool near-black (value 5–12%). Land/relief sits a few steps up in cool slate. The **accent is a single alarm hue** (red–orange) reserved for: the one hot caption word's box, hotspots, the credit slab, and the logo mark. The **highlight is a single warm yellow**, used only as the swipe behind a key phrase on an evidence card. Nothing else is coloured.
- **Values carry the image; hue is an alarm.** If a frame is read in greyscale it must still work; the accent only tells the eye where the danger/claim is. Never colour the ground, the captions (they are white), or more than one word per caption line.
- **Type is near-white** (#f2–f6 grey-white) with a dark stroke so it survives on any plate.
- Example palette (one example only): ground `#06090e`, relief `#10161d`→`#1b232c`, accent `#ff3b30`, highlight `#ffd21e`, ink `#f4f6f8`, link `rgba(120,215,235,.55)`.

## 4. Type & subtitles

- **Captions / titles:** a heavy **condensed** grotesque (OFL: Barlow Condensed Black/ExtraBold, or Anton), UPPERCASE, 60–100 px tall on the 1080-wide frame, centred, auto-fit so a line never touches the 45 px side margins. Max two caption lines on screen at once. A dark 1–2 px stroke or soft shadow keeps them readable over the map.
- **Evidence card:** a clean humanist sans (OFL: Barlow, Inter) — a bold headline (wraps to 2–3 lines), a small all-caps source tab, a muted source/date line.
- **Micro-type:** the logo wordmark and the credit slab reuse the condensed face, smaller.
- **Subtitles belong to the world as the captions themselves** — the kinetic caption stack *is* the on-screen reading text. A sidecar `.srt` carries the spoken line (in library demos, bilingual: one line per language). On-screen captions paraphrase tightly; they are not required to be verbatim the voice.
- **Reading time:** any caption line a viewer must read holds ≥ max(1.8 s, speech + 0.6 s); the hot word is boxed only once its word is revealed. An evidence card holds ≥ 2.5 s fully in frame before it leaves.

## 5. Motion quality

- **24 fps, smooth (on ones).** This is digital motion graphics, not a boil.
- **Captions** reveal one word at a time (~0.12–0.18 s apart), each a quick ease-out pop (scale/alpha over ~0.12 s). They do not drift after landing.
- **The map** only ever does a slow continuous **push-in** (≈ 2–8% over a shot) from a fixed anchor; it never pans wildly or rotates.
- **Hotspots** pulse on a steady sine; the main break pulses faster.
- **Evidence cards** slide up ~80–100 px and settle with a slight fixed tilt (±1–2°), fade in ~0.4 s, fade out ~0.4 s. The tilt is constant, not animated.
- **What never moves:** the baked relief texture (only its scale changes), the logo bug, the credit slab position, the grain's structure within a frame.
- Appear/disappear is by fade or slide, never by spin, bounce, or dissolve-to-noise.

## 6. Camera grammar

There is no 3D camera; the "camera" is the push-in scale on the ground plus which screen-space cards are present. A vocabulary, not a route:

| Move | What it expresses | Can serve |
|---|---|---|
| slow push-in on the map | mounting pressure; "stay with this" | a hook; a build; a stat landing |
| hold + hotspot pulse | a single point of failure or focus | a location; a cause; a culprit |
| card slide-in over held map | "here's the proof" | a receipt; a quote; a record |
| hotspots multiply across the map | spread, scale, ripple | consequences fanning out |
| caption-only beat (map dim) | the thesis, bare | a cold-open claim; a turn; a button |

No row is reserved for the opening or the ending — those come from the topic. Framing rules that always hold: captions live in the **top third**, an evidence card in the **middle band**, the credit slab + logo at the **bottom**, and a progress bar on the very bottom edge; keep all type inside a 45 px side margin and clear of the extreme top/bottom 90 px (feed UI safe area). Allowed transitions: cut, fade, slide. Forbidden: whip-pans, 3D flips, star-wipes, dissolve-to-static.

## 7. Sound palette

- **Voice leads, always.** A close, slightly compressed narrator (library demo: an offline neutral voice), high-passed ~80 Hz, 8–12 dB over the bed during speech (`qa/AUDIO_RUBRIC.md` 2.1). Delivery is urgent but clear, not shouted.
- **Bed:** a dark, low synth pulse — a held pad plus a sub an octave down (keep real weight in 20–120 Hz), in a minor/Phrygian colour, tempo ~96–116. It ducks ≈ 10 dB under the voice. It states tension, it does not play a tune over the words.
- **Foley, sparse and punchy:** a short whoosh on the opening caption; a low **thump** on an impact (a cut, a reveal); a single soft **ding/pop** on a stat or the button. Place them on caption or card entrances, never continuously.
- **Silence** is a tool: drop the bed to near-nothing under the bare-thesis caption beat, then bring it back on the next card.
- **Mix:** master to −14 LUFS, true-peak ≤ −1 dB. Keep the voice stem clearly above the music stem during speech so the masking check passes.

## 8. Native moves

- **Hot-word box.** The caption reveals; the pivotal word lands inside an accent slab. *Fits content like:* the one bank that failed; the word "banned"; the single-digit majority.
- **Receipt drop.** A tilted paper card slides in with its key phrase highlighted and a dated source line, then leaves. *Fits content like:* a court filing; a leaked spec; a press release line.
- **The flare.** A quiet map, then one hotspot flares red with fracture ticks on the beat of the voice. *Fits content like:* the quake's epicentre; the plant that tripped; the border crossing that closed.
- **Ripple-out.** One hotspot becomes many across the map, timed to a list of consequences. *Fits content like:* outage spreading city to city; a recall across models; sanctions across sectors.
- **Bare-thesis beat.** Map dims, bed drops, a single caption states the claim alone. *Fits content like:* "there is no cloud"; "nobody is coming"; "it was never free".
- **Stat slam.** A big condensed number pushes in as the bed drops a beat, then a soft ding. *Fits content like:* a death toll; a price; a percentage.

## 9. Pitfalls of the medium

- **Accent everywhere.** More than one hot word per line, or colouring the ground, kills the alarm. One accent target per frame.
- **Captions too wide or too tall.** They collide with feed UI or wrap raggedly. Auto-fit to the side margins; cap at two lines; keep them in the top third.
- **Unrevealed words rendering as outlines.** When a caption word hasn't been revealed yet, draw *nothing* — never a stroke-only ghost.
- **A card that leaves before it can be read.** Hold any evidence card ≥ 2.5 s fully in frame; don't stack two cards so fast the first can't be parsed.
- **Fake receipts.** The card device invites forged "headlines". Every clipping must paraphrase a real, cited item (see §4 and the demo's `FACTS.md`); never fabricate a source, logo, or quote. Do not reproduce a real outlet's exact logo or trade dress — name the source in plain type.
- **Bright or 3D backgrounds.** A light or perspective-camera scene instantly reads as a different style. Keep the ground dark and flat-anchored.
- **Sensational beyond the facts.** The hook may be punchy; the claim under it must be exactly what the source supports.

## 10. Engine

All drawing is in `demo/film.js` (self-contained Canvas 2D; no external engine). `demo/main.js` is the page contract (`window.READY`, `render(t)`, `DUR`, `EV`, `TEXTS`); `demo/index.html` sets the two 1080×1920 canvases and loads `fonts/fonts.css`.

Reusable recipes in `film.js` (all deterministic — same `t`, same frame):

- `noise(x,y)` / `fbm(x,y)` — value-noise relief.
- `setup()` bakes the ground (ocean gradient, graticule, `landPath()` blobs with slope shading, cable arcs) into an offscreen canvas once; `drawMap(t)` composites it with the push-in and draws pulsing `hotspots`.
- `condText(g,text,x,y,px,weight,fill,{stroke,sc,align})` / `condWidth(...)` — condensed type with optional stroke and x-scale.
- `drawCaptions(t)` — word-by-word reveal with auto-fit and a hot-word box; `texts(t)` returns the same lines' boxes for `readcheck`.
- `drawCard(t)` — the tilted receipt (kicker tab, image box, wrapped headline with a highlighted-word set, source line).
- `drawCreditLogo(t)`, `drawProgress(t)`, `drawVignetteGrain(t)` — screen-space chrome.

Minimal example (one hotspot flare + one caption, not in the demo): in `setup`, set `hotspots=[{x:W*0.5,y:H*0.4,main:true}]` and `caps=[{t0:0.4,line:'THE GRID TRIPPED',hot:2}]`, then `draw(t){ drawMap(t); drawVignetteGrain(t); drawCaptions(t); drawProgress(t); }`. Timing (voice, titles, sfx, shots, `"size":"1080x1920"`) lives in `demo/timeline.json`; audio is built by `mix.py` + `music/score.py`; `build.sh` runs every step to the gate.

## 11. Variation space

Per film the director chooses: the ground (procedural relief, a real map/satellite plate, or a document field), the structure and its beats, the hook and the button, how many receipts and where, the hotspot choreography, the exact accent/highlight hues within the one-accent/one-highlight rule, the voice and tempo, and whether the subject is geopolitics, science, markets, sport, or history. The `STYLE.md` invariants (vertical dark evidence ground, kinetic captions with one hot word, cited receipts, accent discipline, −14 LUFS voice-led mix) always hold.

Three structures, all far from the demo:
- **List countdown** — "5 things nobody tells you about X": each item a caption + one receipt, hotspots as tally marks.
- **Then-vs-now** — a split or wipe of the same map/plate across two dates, the change flaring between them.
- **Whodunit** — a question hook, three suspect cards, one flares as the answer.

Three openings: a bare-thesis caption on a near-black map; a single hotspot already pulsing before the first word; a receipt sliding in mid-sentence as the hook lands.

Three endings: the map pulls to a single cold hotspot under a one-line button; every hotspot snaps off to black on the last word; a final stat slam holding under the credit slab.

---

How our demo was made (story, shots, score, end card, build): [DEMO.md](DEMO.md). Read it after your treatment exists.
