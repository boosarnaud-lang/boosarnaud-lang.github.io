// @vitest-environment node
import { readFile } from 'node:fs/promises';
import { beforeAll, describe, expect, it } from 'vitest';
import { iconSvg } from './brand-svg.mjs';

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
});
