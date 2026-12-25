---
name: filmanvil
description: "Put movie effects on the user's own video clips (energy blast, lightning, portal, force field, teleport, disintegrate, hologram…), change a clip's background, or edit clips, photos and music into one video with transitions, captions and cuts on the beat (视频特效、换背景、卡点剪辑). Also direct and produce a short film made entirely in code, in one of 100 styles (e.g. Watercolor 水彩笔刷, Ukiyo-e 浮世绘, Satellite Briefing 卫星简报), with an automated quality gate before delivery. Use when the user asks for effects, a new background or an edit on their own footage; for a video, film, short, promo, explainer or animation (短片、动画、宣传片), including ones built from archive footage, scans or data (数据解说、剪辑与纪实), with or without a style chosen; to change a style or make their own (改风格、我的风格); to see which styles there are; or when they start the skill without saying what they want. Not for only trimming, compressing or converting a file."
---

# FilmAnvil

Effects and edits for the user's own clips, and a library of film styles made in code, with an automated quality gate (`qa/`) before delivery.

1. **Get the library.** Run `sh "<skill base directory>/scripts/setup.sh"`. It clones or updates the library (default `~/filmanvil`; a clone the user is standing in is used as it is), lists any missing system tools (Node, ffmpeg, Python) and prints `LIB=<path>` on its last line.
2. **Install the core tools early.** Start `sh "<skill base directory>/scripts/setup.sh" deps` right away, in the background if you can: it takes a few minutes the first time. Add `deps voice` or `deps music` later, only if the film needs them (`$LIB/TECHNIQUE.md` §1). Report missing system tools (Node, ffmpeg, Python) in your one round of questions; don't install system software yourself. A style marked ✦ also needs an image generator the user provides (`$LIB/AGENTS.md`, Workflow, Brief). Packages a style needs (its `STYLE.md` lists them) you install yourself, into the project folder.
3. **Follow the library.** Read `$LIB/AGENTS.md` and do what it says, starting with **Start** (the user's own styles in `~/filmanvil-my-styles/`; when they started the skill without writing anything, the language question first, then the ways in): finding the style or making their own, the one round of questions, the treatment, production and delivery.

What changes in skill mode:

| | |
|---|---|
| Project folder | `<name>/` in the folder the user started from (lowercase letters, digits, hyphens; avoid `#` and `?` in the path). Wherever the guides say `films/<name>/`, read this folder |
| Running tools | from `$LIB`, with the project's absolute path: `cd "$LIB" && node core/render/still.mjs "<project>" 1.5 3` |
| Library files in pages | absolute URLs: `/core/lib.js`, `/node_modules/three/…` (the project is served at `/@film/`) |
| Library files in scripts and `build.sh` | `$LIB/…`, with `LIB=<path>` at the top of `build.sh`; never `../..` |
| Demo source | not downloaded. `sh "<skill base directory>/scripts/setup.sh" demo <slug>`, only after your `TREATMENT.md` is written, to read its techniques; it is not meant to be rendered. An Edit & Documentary style is the exception: fetch it before the treatment to use the material tools its `STYLE.md` names in `demo/tools/` (`$LIB/AGENTS.md`, "Treatment first") |

Before delivery, run the quality gate (`$LIB/qa/README.md`): it must produce a clean `qa/report.md`
in the project folder. Then deliver what `$LIB/DIRECTOR.md` §11 lists, and tell the user where it is.
