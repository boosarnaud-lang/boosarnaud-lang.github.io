// @vitest-environment node
import { readFile } from 'node:fs/promises';
import { Resvg } from '@resvg/resvg-js';
import { beforeAll, describe, expect, it } from 'vitest';
import { iconSvg, iconSvgLight, ogImageSvg } from './brand-svg.mjs';
import { textPath } from './glyphs.mjs';

const DARK_BLOCK = /@media\s*\(\s*prefers-color-scheme:\s*dark\s*\)\s*\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}/i;

let svg;

beforeAll(async () => {
  const font = await readFile(new URL('../../public/fonts/Geist.woff2', import.meta.url));
  svg = await iconSvg(font);
}, 30_000);

describe('iconSvg', () => {
  it('uses the 32 viewBox, light colours and a dark media block', () => {
    const dark = svg.match(DARK_BLOCK)?.[0] ?? '';
    const light = svg.replace(DARK_BLOCK, '');

    expect({
      viewBox: svg.includes('viewBox="0 0 32 32"'),
      light: /#13262F/i.test(light) && /#F2F1EC/i.test(light),
      dark: /#E4EEF0/i.test(dark) && /#0E1D22/i.test(dark),
    }).toEqual({ viewBox: true, light: true, dark: true });
  });

  it('contains paths and no text element', () => {
    expect({ path: /<path\b/.test(svg), text: /<text\b/.test(svg) }).toEqual({ path: true, text: false });
  });

  it('tags the disc and the initials for its dark media block', () => {
    expect([/<circle class="disc"/.test(svg), /<path class="ink"/.test(svg)]).toEqual([true, true]);
  });
});

// Ink bounding box of one path, as rendered; the path data is rounded to 0.01 px.
function inkBox(d) {
  const box = new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><path d="${d}"/></svg>`).getBBox();
  return { left: box.x, top: box.y, right: box.x + box.width, bottom: box.y + box.height, width: box.width, height: box.height };
}

const pathsOf = (markup) => [...markup.matchAll(/<path\b[^>]* d="([^"]*)"/g)].map(([, d]) => d);
const attrsOf = (markup, tag) =>
  [...markup.matchAll(new RegExp(`<${tag}\\b([^>]*)/>`, 'g'))].map(([, attrs]) =>
    Object.fromEntries([...attrs.matchAll(/([\w-]+)="([^"]*)"/g)].map(([, name, value]) => [name, value])),
  );
const near = (value) => expect.closeTo(value, 1);

describe('brand images', () => {
  let font;

  beforeAll(async () => {
    font = await readFile(new URL('../../public/fonts/Geist.woff2', import.meta.url));
  }, 30_000);

  it('light icon: a full disc with Geist 700 initials at 0.36 D and -0.02 em, centred, without classes', async () => {
    const light = await iconSvgLight(font);
    const initials = inkBox(pathsOf(light)[0]);
    const { box } = await textPath(font, 'AB', { weight: 700, size: 0.36 * 32, tracking: -0.02 });

    expect({
      circle: attrsOf(light, 'circle'),
      classes: /class=/.test(light),
      centre: [(initials.left + initials.right) / 2, (initials.top + initials.bottom) / 2],
      size: [initials.width, initials.height],
    }).toEqual({
      circle: [{ cx: '16', cy: '16', r: '16', fill: '#13262F' }],
      classes: false,
      centre: [near(16), near(16)],
      size: [near(box.maxX - box.minX), near(box.maxY - box.minY)],
    });
  });

  it('social image: disc at the top-left margin, name, rule and tagline stacked on the bottom margin', async () => {
    const og = await ogImageSvg(font);
    const [initials, name, tagline] = pathsOf(og).map(inkBox);
    const [, rule] = attrsOf(og, 'rect');
    const ruleY = Number(rule.y);
    const { box } = await textPath(font, 'Arnaud Boos', { weight: 600, size: 72, tracking: -0.03 });

    expect({
      circle: attrsOf(og, 'circle')[0],
      initials: [(initials.left + initials.right) / 2, (initials.top + initials.bottom) / 2],
      tagline: [tagline.left, tagline.bottom],
      ruleGapBelow: tagline.top - (ruleY + Number(rule.height)),
      name: [name.left, ruleY - name.bottom, name.width],
    }).toEqual({
      circle: { cx: '136', cy: '136', r: '56', fill: '#13262F' },
      initials: [near(136), near(136)],
      tagline: [near(80), near(550)],
      ruleGapBelow: near(32),
      name: [near(80), near(28), near(box.maxX - box.minX)],
    });
  });
});
