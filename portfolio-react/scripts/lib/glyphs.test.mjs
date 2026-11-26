// @vitest-environment node
import { readFile } from 'node:fs/promises';
import { beforeAll, describe, expect, it } from 'vitest';
import { textPath } from './glyphs.mjs';

let font;

beforeAll(async () => {
  font = await readFile(new URL('../../public/fonts/Geist.woff2', import.meta.url));
});

const boxOf = async (text, style) => (await textPath(font, text, { weight: 400, size: 1000, ...style })).box;

describe('textPath', () => {
  it('outlines sit above the baseline with y pointing down', async () => {
    const box = await boxOf('A', { baseline: 100 });

    expect([box.minY < 100, box.maxY]).toEqual([true, 100]);
  });

  it('applies the requested weight', async () => {
    const width = async (weight) => {
      const box = await boxOf('AB', { weight });
      return box.maxX - box.minX;
    };

    expect((await width(700)) > (await width(400))).toBe(true);
  });

  it("a word space is Geist's 250-unit space advance", async () => {
    // Words are laid out one by one, so no kerning applies across the space.
    const spaced = await boxOf('OEM ↔ IAM');
    const joined = await boxOf('OEM ↔IAM');

    expect(spaced.maxX - joined.maxX).toBeCloseTo(250, 6);
  });

  it('tracking adds its em fraction after every glyph and every space, not before the first word', async () => {
    const plain = await boxOf('OEM ↔ IAM');
    const tracked = await boxOf('OEM ↔ IAM', { tracking: 0.1 });
    const first = await boxOf('OEM');

    // Before the final M: O, E, M, the space, ↔, the space, I and A each add 0.1 em.
    expect([tracked.minX, plain.minX, tracked.maxX - plain.maxX]).toEqual([first.minX, first.minX, expect.closeTo(800, 6)]);
  });
});
