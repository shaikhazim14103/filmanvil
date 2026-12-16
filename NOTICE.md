# Notice

Framecraft is based on [lemo-opuscar](https://github.com/lemomo-ai/lemo-opuscar) by
Lemomo (lemomo-ai), used and modified under the MIT License (see `LICENSE`).

The rendering pipeline (`core/`), the style library (`styles/`), and the craft
guides `DIRECTOR.md`, `TECHNIQUE.md`, `AGENTS.md`, `MAINTAINING.md`, `MY-STYLES.md`
are inherited from lemo-opuscar, in most cases unmodified.

What's new in this fork lives in `qa/`: an automated, checklist-based quality
gate (visual framing/camera/readability rubric + an audio spectral-balance and
voice/music masking check) that runs before a film is delivered, replacing the
upstream project's narrative "watch it once and judge" review step with
objective, re-checkable criteria. See `qa/README.md`.

Demo film videos, posters and other large binary assets are not vendored here;
they are fetched from upstream's own distribution as needed, same as upstream.

The clip editor (`core/edit/`, `tools/edit.mjs`), motion blur (`video.mjs --blur`) and text check
(`core/render/textcheck.mjs`) were inspired by [HyperFrames](https://github.com/heygen-com/hyperframes)
by HeyGen (Apache License 2.0). The code here is our own; none of theirs is included.
