import { textPath } from './glyphs.mjs';

const INK = '#13262F';
const BG = '#F2F1EC';
const INK_DARK = '#E4EEF0';
const BG_DARK = '#0E1D22';
const MUTED = '#4B606A';
const ACCENT = '#00676F';

const svg = (width, height, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${body}</svg>`;

// Lays the text out once to measure it, then again at the position the caller derives from that box.
async function placedText(font, text, style, place) {
  const { box } = await textPath(font, text, style);
  return textPath(font, text, { ...style, ...place(box) });
}

// « AB », Geist 700, 0.36 D, -0.02 em, centred on its bounding box.
const initials = (font, cx, cy, diameter) =>
  placedText(font, 'AB', { weight: 700, size: 0.36 * diameter, tracking: -0.02 }, (box) => ({
    x: cx - (box.minX + box.maxX) / 2,
    baseline: cy - (box.minY + box.maxY) / 2,
  }));

async function monogram(font, { cx, cy, diameter, disc, ink, classes = false }) {
  const { d } = await initials(font, cx, cy, diameter);
  const discClass = classes ? ' class="disc"' : '';
  const inkClass = classes ? ' class="ink"' : '';
  return (
    `<circle${discClass} cx="${cx}" cy="${cy}" r="${diameter / 2}" fill="${disc}"/>` +
    `<path${inkClass} fill="${ink}" d="${d}"/>`
  );
}

const DARK_STYLE = `<style>@media (prefers-color-scheme: dark){.disc{fill:${INK_DARK}}.ink{fill:${BG_DARK}}}</style>`;

export async function iconSvg(font) {
  return svg(32, 32, DARK_STYLE + (await monogram(font, { cx: 16, cy: 16, diameter: 32, disc: INK, ink: BG, classes: true })));
}

export async function iconSvgLight(font) {
  return svg(32, 32, await monogram(font, { cx: 16, cy: 16, diameter: 32, disc: INK, ink: BG }));
}

// Full-bleed square: iOS fills transparency with black and rounds the corners itself.
export async function appleTouchSvg(font) {
  const { d } = await initials(font, 90, 90, 180);
  return svg(180, 180, `<rect width="180" height="180" fill="${INK}"/><path fill="${BG}" d="${d}"/>`);
}

const OG = { width: 1200, height: 630, margin: 80, mark: 112, rule: { width: 96, height: 6 } };
const RULE_GAP = { above: 28, below: 32 };

// Monogram at the top-left margin; name, teal rule and tagline stacked up from the bottom margin.
// Text ink edges sit on the left margin, so the name lines up with the disc.
export async function ogImageSvg(font) {
  const { width, height, margin, mark, rule } = OG;
  const bottom = height - margin;
  const tagline = await placedText(
    font,
    'Vehicle identification · OEM ↔ IAM parts data',
    { weight: 400, size: 34 },
    (box) => ({ x: margin - box.minX, baseline: bottom - box.maxY }),
  );
  const ruleY = tagline.box.minY - RULE_GAP.below - rule.height;
  const name = await placedText(font, 'Arnaud Boos', { weight: 600, size: 72, tracking: -0.03 }, (box) => ({
    x: margin - box.minX,
    baseline: ruleY - RULE_GAP.above - box.maxY,
  }));
  return svg(
    width,
    height,
    `<rect width="${width}" height="${height}" fill="${BG}"/>` +
      (await monogram(font, { cx: margin + mark / 2, cy: margin + mark / 2, diameter: mark, disc: INK, ink: BG })) +
      `<path fill="${INK}" d="${name.d}"/>` +
      `<rect x="${margin}" y="${ruleY}" width="${rule.width}" height="${rule.height}" fill="${ACCENT}"/>` +
      `<path fill="${MUTED}" d="${tagline.d}"/>`,
  );
}
