// film.js: your film's picture. Placeholder (plain Canvas 2D): replace it with the style's engine (see KIT.md).
// setup() runs once and returns { draw(t), texts(t)?, subtitles?, subFont? }. draw(t) must give the same frame for the same t.
export async function setup({ canvas, tl, W, H }) {
  const g = canvas.getContext('2d');
  const titles = tl.titles || [];
  const shown = t => titles.filter(x => t >= x.t0 && t < x.t1);
  const FONT = '600 96px system-ui, sans-serif';

  return {
    draw(t) {
      const k = t / tl.dur;
      const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, `hsl(${220 + 40 * k},30%,14%)`); bg.addColorStop(1, '#07080b');
      g.fillStyle = bg; g.fillRect(0, 0, W, H);
      g.font = FONT; g.textAlign = 'center'; g.textBaseline = 'middle';
      for (const x of shown(t)) {
        g.globalAlpha = Math.min(1, (t - x.t0) / 0.4, (x.t1 - t) / 0.4);
        g.fillStyle = '#eef0f4'; g.fillText(x.text, W / 2, H / 2);
      }
      g.globalAlpha = 1;
    },
    // every on-screen text the viewer must read, with its full box (readcheck times it)
    texts(t) {
      g.font = FONT;
      return shown(t).map(x => { const w = g.measureText(x.text).width; return { id: x.id, text: x.text, x0: W / 2 - w / 2, y0: H / 2 - 60, x1: W / 2 + w / 2, y1: H / 2 + 60 }; });
    },
  };
}
