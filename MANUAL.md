# Framecraft: the manual

This walks through everything that happens, step by step, from "I want a film" to a finished
video sitting on your disk. `README.md` is the pitch; this is the how-to. It's written for the
person asking for the film, not for the agent building it (that's `AGENTS.md`/`DIRECTOR.md`/
`TECHNIQUE.md` — this manual is the plain-English version of the same six stages).

## Before you start

- You need **Node 20+, ffmpeg 7+ and Python 3.11+** on your machine. Claude installs everything
  else (Python/npm packages) itself, into the project folder — you never run `pip install`
  yourself.
- A film takes **roughly 30-60 minutes** of wall-clock time and a fair number of tokens. 3D styles
  (anything rendered with WebGL — Brick Toy, Glass Product Render, Desktop Flythrough, etc.) can
  take noticeably longer if your machine renders WebGL in software rather than on a real GPU (see
  **Why is it slow?** below) — in that case, hours rather than minutes for the render step alone.
- Output defaults to 1920×1080 at 24fps, about -14 LUFS loudness. Say if you want something else
  (vertical 1080×1920 for Reels/Shorts, a different length, etc.).

## Step 1 — Say what you want

Just talk to it, in one line. Name a style (English or Chinese) and your topic:

> Make a 45-second film in the **watercolor** style about the coffee farm my family runs. Warm female narrator.

Don't know which style? Say your topic and ask for suggestions, or type `/framecraft:framecraft`
with nothing else — it asks what language to use, then whether you want a library style, your own
saved style, or to make a new style from scratch.

**Two ways to run it:**
- **Clone mode**: you cloned this repo yourself and are running `claude` inside it. Films land in
  `films/<name>/` inside the repo.
- **Skill mode**: installed as a Claude Code plugin. The library itself lives once in `~/framecraft`
  (shared across every film you make); your film's own folder is wherever you started Claude from.

Either way you don't need to know which mode you're in — it behaves the same from your side.

## Step 2 — The one round of questions

Claude asks everything it needs to know **once, in a single message**, then starts — it doesn't
come back to ask more. Typical things it asks:

- anything about your topic it can't invent itself (real names, facts, a logo or product that must
  appear correctly);
- whether you have your **own material**: a voice recording, specific music, photos, a logo, or
  (for data-driven styles like Satellite Briefing or LiDAR Survey) your own scans/data — if you do,
  that's used instead of placeholder content;
- the film's **language** (if not obvious from how you wrote your request);
- whether you want to see a **storyboard first** before it commits to animating the whole thing
  (default: no — it just makes the finished film).

Answer what you care about and leave the rest blank; sensible defaults fill in everything else.

## Step 3 — Treatment (you don't see this, but it shapes everything)

Before touching any drawing code, Claude writes `TREATMENT.md`: three candidate story structures
and which one it picked and why, a shot list, a beat-by-beat timing sheet, and a sound design
plan. This is the "director's take" on your topic — it never reuses the library demo's own story,
only its techniques. You can ask to see this file if you're curious, but you're not required to
review it.

## Step 4 — Proving the look

Before animating the whole film, Claude renders a couple of real frames in the actual drawing
code (not a mock-up) and checks them against the style's own rules. If your topic has a character,
it also draws a model sheet (a turnaround + a few expressions/poses) first.

**If you asked for a storyboard** (Step 2): it renders 6-9 key shots tiled into one sheet and
**stops and waits for your OK** before animating anything further. If you didn't ask for one, it
skips straight to production — no extra stop.

## Step 5 — Production

This is the part that takes real time. In order:

1. **Voice** — text-to-speech narration generated, then double-checked by transcribing it back
   (speech-to-text) to make sure it actually says what the script says.
2. **Animation** — every frame is a canvas/WebGL page rendered headlessly, frame by frame, synced
   to the same timeline the music and subtitles use.
3. **Music** — an original score assembled from free sample libraries (not a generated audio
   model — actual sampled instruments, sequenced).
4. **Mix** — voice, music, ambience and sound effects (foley: every visible action gets a matching
   sound) combined, loudness-normalized to about -14 LUFS.
5. **Render + mux** — frames and the final mix combined into the actual `.mp4`, with burned-in
   subtitles and a `.srt` file alongside it.

Nothing here needs you — this is the one step where you just wait.

## Step 6 — The quality gate (what's actually new here)

This is the one thing this fork adds on top of upstream lemo-opuscar: before handing you the
film, Claude runs `node qa/scripts/gate.mjs <project>`, which checks the finished film against
explicit, numbered criteria instead of just watching it once and eyeballing it. Three kinds of
checks:

**Mechanical checks** (fully automatic, pass/fail, no judgment calls):
- every subtitle/title card holds on screen long enough to actually read
- loudness is close to -14 LUFS, true peak isn't clipping
- no blank/black frames where there shouldn't be one

**Audio balance + the new masking check** (`qa/AUDIO_RUBRIC.md`):
- voice sits roughly 8-12dB above the music by level
- the music's low end isn't fighting the voice's low end
- **the new one**: a spectral check that looks specifically at the 1-4kHz band — the frequency
  range human speech clarity lives in — during the parts where someone is talking, and flags it
  if the music is loud *in that specific band* even when the overall levels look fine on a meter.
  This is the kind of problem a loudness meter structurally can't see: two tracks can have "correct"
  relative volumes and still clash right where your ear needs the words to come through. We ran
  this against 12 styles spanning the whole library (`qa/VALIDATION.md` has the full results) and
  it caught real masking in 10 of them — including several where the simple volume check passed
  clean. It's doing real work, not just adding a line to a checklist.

**The visual rubric** (`qa/VISUAL_RUBRIC.md`) — the one part a script can't fully judge by itself:
Claude generates a contact sheet (a grid of stills sampled every 1.5s across the whole film) and
then actually looks at it, scoring each of 14 itemized questions (is the subject big enough in
frame? is there real camera variety? do subtitles ever cover the subject? is there a signature
shot? etc.) against the frames, rather than a vague "watched it, looks fine." One of our own test
runs on brick-toy caught a genuine render glitch this way — a black artifact for one instant during
a rocket launch — that the automatic blank-frame check couldn't see because it only covered part
of one frame, not the whole picture.

**If anything fails**: Claude gets one fix round, then checks once more, then tells you about
anything still outstanding when it delivers rather than looping forever.

## What you get

In your project folder, once everything passes (or once remaining issues are called out to you):

- `<name>.mp4` — the finished film, and `poster.jpg`
- `<name>.srt` — subtitles, if the film has narration or dialogue
- `TREATMENT.md` — the creative plan from Step 3
- `qa/report.md` — the quality gate's full results
- `CREDITS` — every third-party asset used (sample libraries, fonts, the voice engine) and its licence
- the full source, with a one-command `build.sh` so the film can be rebuilt from scratch

Claude tells you where all of this is, and reminds you that you're responsible for the rights to
any of your own material (logos, photos, footage) you asked it to use.

## Making a style your own

If you want your own brand colours, logo or characters baked into a style permanently (not just
for one film), that's a separate five-step process — see the **"Make a style your own"** section
of `README.md` and the full detail in `MY-STYLES.md`. Short version: you describe what to change,
Claude sorts it into safe-to-change / changes-the-style's-character / can't-change, you approve a
summary before anything is drawn, then it proves the look with a side-by-side frame and a short
demo film before saving it to `~/lemo-my-styles/`.

## FAQ / troubleshooting

**Why is it slow?** Two different things can be slow for two different reasons:
- *Agent/token time* — normal LLM thinking and tool-call time, same as any Claude Code session.
- *Render time* — for any 3D/WebGL-heavy style, every frame is captured by a headless Chromium
  instance. If your machine's GPU isn't passed through to it (common on virtual machines and some
  sandboxed/remote setups), it falls back to **software-rendered WebGL** (SwiftShader), which is
  dramatically slower — a film that would render in minutes on real hardware can take hours. You'll
  see a `[note] WebGL runs on software rendering...` line if this is happening. There's no
  workaround from the film side; it's a property of the machine running it.

**What's actually eating my CPU/GPU while this runs?** The render step spawns multiple headless
Chromium workers in parallel (2-3, depending on the style) — each one is a full browser process
doing software rendering, which is CPU-bound, not GPU-bound, when there's no hardware GPU access.
That's normally the single biggest resource consumer during a build. Everything else (TTS, mixing,
the QA gate's checks) is comparatively light and fast.

**Can I make it faster?** Not from inside the film-making process itself — rendering 3D frames in
software is inherently CPU-heavy and there's no shortcut around it on a given machine. If you're
running something else heavy at the same time, closing it frees up CPU for the render workers
immediately (lowering a competing process's priority, rather than killing it, is a safe way to
rebalance without losing its progress). 2D/canvas-only styles (watercolor, ukiyo-e, woodcut, most
of the library) don't hit this bottleneck at all — they're comparatively fast regardless of the
machine.

**Does it ever just get stuck?** No — long steps (a long render, a big asset fetch) run in the
background and report back when done; nothing silently hangs forever. If a step does fail, Claude
reads the actual error, fixes the cause, and retries, rather than giving up or working around it
silently.
