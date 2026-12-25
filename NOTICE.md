# Notice

The full credits for the original project. The licences below require them. [`LICENSE`](LICENSE) says which licence
applies to what; [`LICENSE-UPSTREAM`](LICENSE-UPSTREAM) is the original project's licence file, unchanged.

FilmAnvil is based on **[Lemo-Opuscar](https://github.com/lemomo-ai/lemo-opuscar) by Lemomo (LemoLab)**, version 2.0.0
(as of 26 November 2026), Copyright (c) 2026 SecondFirst Pty Ltd, trading as LemoLab. It has been changed here, and LemoLab
doesn't endorse it.

- **Docs** (every Markdown file from the original: guides, `STYLE.md`, `DEMO.md`) and image prompts:
  [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/), **non-commercial**. The project's name, paths and
  commands were changed, and sections about FilmAnvil's own tools were added.
- **Code**: MIT License.
- **Demo films, posters and stills** (in `styles/`, `docs/` and `styleboard/img/`):
  [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Some demo sources, the names on their end cards
  and the cover picture have been changed here. If you share them, keep this credit.
- **Two contributed styles**: "Memphis Diorama by EianLu, in Lemo-Opuscar by Lemomo (LemoLab)" and
  "Crayon World 3D by 2nd1st, in Lemo-Opuscar by Lemomo (LemoLab)".
- **Clawd**, the small orange character in some demos, belongs to Anthropic and is not licensed here.

Added in FilmAnvil: the quality gate (`qa/`, see `qa/README.md`), the effects tool (`core/vfx/`, `tools/vfx.mjs`),
the clip editor (below) and the style starter kits (`tools/kit/`, `tools/new-film.mjs`).

Large voice, instrument and lighting files are not in this repository; `tools/fetch.sh` downloads them from the
original project's release page (the address is in `tools/assets.json`).

The clip editor (`core/edit/`, `tools/edit.mjs`), motion blur (`video.mjs --blur`) and text check
(`core/render/textcheck.mjs`) were inspired by [HyperFrames](https://github.com/heygen-com/hyperframes)
by HeyGen (Apache License 2.0). The code here is our own; none of theirs is included.
