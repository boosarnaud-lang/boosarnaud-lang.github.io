import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import subsetFont from 'subset-font';
import { verifyAll } from './lib/font-hash.mjs';

const BASE = 'https://raw.githubusercontent.com/vercel/geist-font/v1.9.2';
const root = new URL('../', import.meta.url);
const srcDir = new URL('fonts-src.local/', root);
const outDir = new URL('public/fonts/', root);

const FONTS = [
  {
    name: 'Geist[wght].woff2',
    url: `${BASE}/fonts/Geist/webfonts/Geist%5Bwght%5D.woff2`,
    sha256: '2ffebe993e969069a9789d15164b7715d42491b5835516c5e3b935d5f81b05f1',
    output: 'Geist.woff2',
  },
  {
    name: 'GeistMono[wght].woff2',
    url: `${BASE}/fonts/GeistMono/webfonts/GeistMono%5Bwght%5D.woff2`,
    sha256: 'afaacc4c5fbba89d2ebf7a02dc4070208540874592a5504d57175782fe893101',
    output: 'GeistMono.woff2',
  },
];

const RANGES = [
  [0x20, 0x7e],
  [0xa0, 0x24f],
  [0x2010, 0x2027],
  [0x2030, 0x203a],
  [0x20ac, 0x20ac],
  [0x2190, 0x21ff],
];

const subsetText = RANGES.flatMap(([from, to]) =>
  Array.from({ length: to - from + 1 }, (_, i) => String.fromCodePoint(from + i)),
).join('');

async function download(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`GET ${url} failed: ${response.status}`);
  return Buffer.from(await response.arrayBuffer());
}

const entries = await Promise.all(FONTS.map(async (font) => ({ ...font, buffer: await download(font.url) })));
const license = {
  name: 'OFL.txt',
  buffer: await download(`${BASE}/OFL.txt`),
  sha256: '021caa749f89fecd7c2e40a50499de29e84d2bc19251659b47d499c2fbfffc17',
};

verifyAll([...entries, license]);

await mkdir(srcDir, { recursive: true });
await mkdir(outDir, { recursive: true });
for (const { name, buffer, output } of entries) {
  await writeFile(new URL(name, srcDir), buffer);
  const subset = await subsetFont(buffer, subsetText, { targetFormat: 'woff2' });
  await writeFile(new URL(output, outDir), subset);
  console.log(`${fileURLToPath(new URL(output, outDir))}: ${subset.length} bytes`);
}
await writeFile(new URL(license.name, outDir), license.buffer);
