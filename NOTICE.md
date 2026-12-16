# Notice

This is the one place, with `LICENSE`, where the original project is credited. Both licences below require it.

- **Code and docs.** Framecraft is based on [lemo-opuscar](https://github.com/lemomo-ai/lemo-opuscar),
  Copyright (c) 2026 LemoLab, used and modified under the MIT License (see `LICENSE`).
- **Demo films, posters and stills** (in `styles/`, `docs/` and `styleboard/img/`): by LemoLab,
  [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The demo sources, the names on their end cards
  and the cover picture have been changed here. If you share them, keep this credit.

Added in Framecraft: the quality gate (`qa/`, see `qa/README.md`), the effects tool (`core/vfx/`, `tools/vfx.mjs`),
the clip editor (below) and the style starter kits (`tools/kit/`, `tools/new-film.mjs`).

Large voice, instrument and lighting files are not in this repository; `tools/fetch.sh` downloads them from the
original project's release page (the address is in `tools/assets.json`).

The clip editor (`core/edit/`, `tools/edit.mjs`), motion blur (`video.mjs --blur`) and text check
(`core/render/textcheck.mjs`) were inspired by [HyperFrames](https://github.com/heygen-com/hyperframes)
by HeyGen (Apache License 2.0). The code here is our own; none of theirs is included.
