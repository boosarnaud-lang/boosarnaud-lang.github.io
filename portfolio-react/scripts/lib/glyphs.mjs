import * as fontkit from 'fontkit';
import subsetFont from 'subset-font';

const emptyBox = () => ({ minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity });

const grow = (box, { minX, minY, maxX, maxY }) => ({
  minX: Math.min(box.minX, minX),
  minY: Math.min(box.minY, minY),
  maxX: Math.max(box.maxX, maxX),
  maxY: Math.max(box.maxY, maxY),
});

const SPACE = 0x20;

function hmtxAdvance(font, id) {
  const { metrics } = font.hmtx;
  return metrics.get(Math.min(id, metrics.length - 1)).advance;
}

// Outlines `text` as one absolute SVG path in pixel space, y pointing down. `tracking` is in em.
// The variable font is instanced first: fontkit cannot apply a variation to the WOFF2 directly.
// Words are laid out one at a time because fontkit 2.0.4 overruns `glyf` when it measures an
// empty glyph stored last, which the space is after instancing; its advance comes from `hmtx`.
export async function textPath(fontBuffer, text, { weight, size, x = 0, baseline = 0, tracking = 0 }) {
  const sfnt = await subsetFont(fontBuffer, text, { targetFormat: 'sfnt', variationAxes: { wght: weight } });
  const font = fontkit.create(sfnt);
  const scale = size / font.unitsPerEm;
  const space = text.includes(' ') ? hmtxAdvance(font, font.glyphForCodePoint(SPACE).id) * scale : 0;
  const parts = [];
  let box = emptyBox();
  let controlBox = emptyBox();
  let pen = x;
  text.split(' ').forEach((word, w) => {
    if (w > 0) pen += space + tracking * size;
    const run = font.layout(word);
    run.glyphs.forEach((glyph, i) => {
      const { xAdvance, xOffset, yOffset } = run.positions[i];
      const path = glyph.path.scale(scale, -scale).translate(pen + xOffset * scale, baseline - yOffset * scale);
      if (path.commands.length > 0) {
        parts.push(path.toSVG());
        box = grow(box, path.bbox);
        controlBox = grow(controlBox, path.cbox);
      }
      pen += xAdvance * scale + tracking * size;
    });
  });
  return { d: parts.join(''), box, controlBox };
}
