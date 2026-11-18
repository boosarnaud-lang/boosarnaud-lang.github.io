import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Resvg } from '@resvg/resvg-js';
import { appleTouchSvg, iconSvg, iconSvgLight, ogImageSvg } from './lib/brand-svg.mjs';
import { packIco } from './lib/ico.mjs';

const root = new URL('../', import.meta.url);

// Every glyph is already a path, so no font is loaded.
const rasterise = (svg, width) =>
  new Resvg(svg, { fitTo: { mode: 'width', value: width }, font: { loadSystemFonts: false } }).render().asPng();

async function writeAll(outDir, files) {
  await mkdir(outDir, { recursive: true });
  await Promise.all(Object.entries(files).map(([name, data]) => writeFile(join(outDir, name), data)));
}

export async function generateBrandFiles(outDir) {
  const font = await readFile(new URL('public/fonts/Geist.woff2', root));
  const light = await iconSvgLight(font);
  await writeAll(outDir, {
    'icon.svg': await iconSvg(font),
    'favicon.ico': packIco([rasterise(light, 16), rasterise(light, 32)]),
    'apple-touch-icon.png': rasterise(await appleTouchSvg(font), 180),
    'og-image.png': rasterise(await ogImageSvg(font), 1200),
  });
}

const THUMB = 60;

// 60 px square for the 30 px header avatar at 2x; the photo is cropped to a centred square.
export async function generateAvatarThumb(outDir) {
  const photo = await readFile(new URL('src/assets/profile.jpg', root));
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${THUMB}" height="${THUMB}">` +
    `<image width="${THUMB}" height="${THUMB}" preserveAspectRatio="xMidYMid slice" ` +
    `href="data:image/jpeg;base64,${photo.toString('base64')}"/></svg>`;
  await writeAll(outDir, { 'profile-thumb.png': rasterise(svg, THUMB) });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await generateBrandFiles(fileURLToPath(new URL('public/', root)));
  await generateAvatarThumb(fileURLToPath(new URL('src/assets/', root)));
}
