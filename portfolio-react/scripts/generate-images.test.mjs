// @vitest-environment node
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { generateAvatarThumb, generateBrandFiles } from './generate-images.mjs';
import { ogImageSvg } from './lib/brand-svg.mjs';

const TIMEOUT = 60_000;

const ihdr = (png) => ({ width: png.readUInt32BE(16), height: png.readUInt32BE(20) });

const icoSizes = (ico) =>
  Array.from({ length: ico.readUInt16LE(4) }, (_, i) => ico[6 + 16 * i] || 256);

// Absolute M/L/Q/C/Z path data: every coordinate pair, control points included, bounds the outline.
const pathBox = (svg) => {
  const box = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
  for (const [, d] of svg.matchAll(/<path\b[^>]*\sd="([^"]*)"/g)) {
    if (/[^MLQCZ\d\s,.eE+-]/.test(d)) {
      throw new Error(`unsupported path command in: ${d.slice(0, 40)}`);
    }
    const n = d.match(/[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g)?.map(Number) ?? [];
    for (let i = 0; i + 1 < n.length; i += 2) {
      box.minX = Math.min(box.minX, n[i]);
      box.maxX = Math.max(box.maxX, n[i]);
      box.minY = Math.min(box.minY, n[i + 1]);
      box.maxY = Math.max(box.maxY, n[i + 1]);
    }
  }
  return box;
};

let dir;

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), 'generate-images-'));
});

afterAll(async () => {
  await rm(dir, { recursive: true, force: true });
});

describe('generate-images', () => {
  it(
    'writes the four brand files at the specified sizes',
    async () => {
      const out = await mkdtemp(join(dir, 'brand-'));
      await generateBrandFiles(out);
      const files = (await readdir(out)).sort();

      expect({
        files: ['apple-touch-icon.png', 'favicon.ico', 'icon.svg', 'og-image.png'].every((f) => files.includes(f)),
        appleTouch: ihdr(await readFile(join(out, 'apple-touch-icon.png'))),
        og: ihdr(await readFile(join(out, 'og-image.png'))),
        favicon: icoSizes(await readFile(join(out, 'favicon.ico'))).sort((a, b) => a - b),
      }).toEqual({
        files: true,
        appleTouch: { width: 180, height: 180 },
        og: { width: 1200, height: 630 },
        favicon: [16, 32],
      });
    },
    TIMEOUT,
  );

  it(
    'og image keeps the text inside the central 1080 × 510 area',
    async () => {
      const font = await readFile(new URL('../public/fonts/Geist.woff2', import.meta.url));
      const box = pathBox(await ogImageSvg(font));

      expect({
        found: Number.isFinite(box.minX),
        inside: box.minX >= 60 && box.minY >= 60 && box.maxX <= 1140 && box.maxY <= 570,
      }).toEqual({ found: true, inside: true });
    },
    TIMEOUT,
  );

  it(
    'writes a 60 × 60 avatar thumbnail',
    async () => {
      const out = await mkdtemp(join(dir, 'thumb-'));
      await generateAvatarThumb(out);

      expect(ihdr(await readFile(join(out, 'profile-thumb.png')))).toEqual({ width: 60, height: 60 });
    },
    TIMEOUT,
  );
});
