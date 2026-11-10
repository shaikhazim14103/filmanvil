# Flagship styles

These 12 styles (one per gallery category, two for Hand-drawn & Painting) are the first ones
validated against the new quality gate (`qa/README.md`). All 66 styles from upstream are still
here and usable — these are just the ones we've actually run through the gate and checked for
false positives/negatives in the rubrics. As more styles get run through the gate, add them here.

| Category | Style | Slug | Why this one |
|---|---|---|---|
| Edit & Documentary | Visual Investigation 视觉调查 | `visual-investigation` | Cut-from-material workflow; tests the gate against sourced footage/documents rather than pure drawing |
| Evidence Films | Satellite Briefing 卫星简报 | `satellite-briefing` | Has its own `cuecheck.py`; exercises DIRECTOR.md §13 (maps) checks |
| Hand-drawn & Painting | Watercolor Brush 水彩笔刷 | `watercolor` | Fully documented pitfalls (seam issues, RNG seeding); reference style for the brush-engine contract |
| Hand-drawn & Painting | Chinese Ink Wash 中国水墨 | `ink-wash` | Second brush-engine style, different palette/contrast profile — stress-tests the contrast rubric item (A/B1) against a deliberately sparse, high-key look |
| East Asian Traditions | Ukiyo-e 浮世绘 | `ukiyoe` | Flat color blocking + strong line work; good test of subject/background contrast checks |
| Print & Printmaking | Woodcut Print 木刻版画 | `woodcut` | High-contrast monochrome; tests the gate's framing/contrast checks at an extreme |
| Graphic & Type | Art Deco 装饰艺术 | `art-deco` | Has its own `cuecheck.py` + `dump_timeline.mjs`; heavy on type/title-card timing (rubric B3) |
| Information & Keynote | Dark Tech Keynote 暗色科技发布 | `dark-keynote` | Has its own `cuecheck.py`; dark background makes the low-contrast failure mode (DIRECTOR §10) easy to trigger and check for |
| Cartoon & Anime | 80s Cel Anime 80 年代赛璐璐动画 | `cel-anime-80s` | Lip sync + rig-based performance; exercises the pose-blending/easing rubric item (D2) |
| Games | Microgame Frenzy 微游戏快闪 | `microgame` | Named in TECHNIQUE.md §12 as the reference for timeline-driven score + cue checking; good sync-check stress test |
| Cinema & Eras | 1920s Silent Film 1920s 默片 | `silent-film` | Image-to-ink redraw + film-damage post pass; no color, so framing/camera rubric items carry the whole visual check |
| Materials & 3D | Brick Toy 积木玩具 | `brick-toy` | 3D with depth of field; tests the orthographic/perspective camera pitfall from TECHNIQUE.md §9 |
