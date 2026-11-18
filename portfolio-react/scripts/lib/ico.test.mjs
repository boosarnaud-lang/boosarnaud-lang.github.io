// @vitest-environment node
import { Resvg } from '@resvg/resvg-js';
import { describe, expect, it } from 'vitest';
import { packIco } from './ico.mjs';

const png = (size) =>
  new Resvg(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><rect width="${size}" height="${size}" fill="#13262F"/></svg>`,
  )
    .render()
    .asPng();

const readIco = (ico) => {
  const count = ico.readUInt16LE(4);
  const entries = Array.from({ length: count }, (_, i) => {
    const at = 6 + 16 * i;
    return {
      width: ico[at],
      height: ico[at + 1],
      size: ico.readUInt32LE(at + 8),
      offset: ico.readUInt32LE(at + 12),
    };
  });
  return { reserved: ico.readUInt16LE(0), type: ico.readUInt16LE(2), count, entries };
};

const payloadsMatch = (ico, pngs) =>
  readIco(ico).entries.map(
    ({ size, offset }, i) => Buffer.compare(ico.subarray(offset, offset + size), pngs[i]) === 0,
  );

describe('packIco', () => {
  it('writes a header with the image count and one entry per PNG', () => {
    const png16 = png(16);
    const png32 = png(32);

    const ico = Buffer.from(packIco([png16, png32]));

    expect({ ...readIco(ico), payloads: payloadsMatch(ico, [png16, png32]) }).toEqual({
      reserved: 0,
      type: 1,
      count: 2,
      entries: [
        { width: 16, height: 16, size: png16.length, offset: 6 + 2 * 16 },
        { width: 32, height: 32, size: png32.length, offset: 6 + 2 * 16 + png16.length },
      ],
      payloads: [true, true],
    });
  });

  it('encodes 256 px as 0 in the entry', () => {
    const png256 = png(256);

    const ico = Buffer.from(packIco([png256]));
    const [entry] = readIco(ico).entries;

    expect({ width: entry.width, height: entry.height, payloads: payloadsMatch(ico, [png256]) }).toEqual({
      width: 0,
      height: 0,
      payloads: [true],
    });
  });
});
