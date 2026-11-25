// Shared by the verify/*.mjs drivers; run through the browser-automation skill's `--script` runner.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT_DIR = fileURLToPath(new URL('../../verify.local/', import.meta.url));

export const SECTION_IDS = ['haut', 'identification', 'chaine', 'expertise', 'parcours', 'outils', 'projets', 'apropos', 'contact'];
export const SCENES = '#identification, #chaine, #parcours';
export const DESKTOP = { width: 1440, height: 900 };
export const MOBILE = { width: 375, height: 812 };

export const measured = (pass, details) => ({ performed: true, pass, details });
export const notEstablished = (reason, details = {}) => ({ performed: false, pass: false, details: { reason, ...details } });
export const round2 = (value) => Math.round(value * 100) / 100;

// Thrown by settle(): a page still moving would be measured mid-transition, so the check is not performed.
class NotSettled extends Error {
  constructor(running) {
    super('page did not settle');
    this.running = running;
  }
}

// A check never reports pass: true unless it was performed; an exception means its setup could not be established.
export async function runAll(page, checks) {
  const env = { base: page.url().split('#')[0] };
  const results = [];
  for (const [check, fn] of checks) {
    try {
      const { performed, pass, details } = await fn(page, env, check);
      results.push({ check, performed, pass: performed && pass === true, details });
    } catch (error) {
      const details =
        error instanceof NotSettled
          ? { reason: 'page did not settle', running: error.running }
          : { reason: `error: ${String(error?.message ?? error).split('\n')[0]}` };
      results.push({ check, performed: false, pass: false, details });
    }
  }
  return results;
}

export function screenshotPath(name) {
  mkdirSync(OUT_DIR, { recursive: true });
  return join(OUT_DIR, `${name}.png`);
}

// Runs in the page: colour maths on a 1 × 1 canvas (sRGB, source-over), visibility and a settle loop.
export function pageLib() {
  const canvas = document.createElement('canvas');
  canvas.width = 1;
  canvas.height = 1;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });

  const paint = (colors) => {
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, 1, 1);
    for (const color of colors) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0)';
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, 1, 1);
    }
    const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
    return [r, g, b];
  };
  const channel = (value) => {
    const c = value / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  const luminance = ([r, g, b]) => 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
  // Unrounded, so a threshold comparison never passes on rounding (4.495 is below 4.5).
  const ratio = (a, b) => {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
  };
  const sameColor = (a, b) => a.every((v, i) => Math.abs(v - b[i]) <= 1);

  const COLOR = /(?:rgba?|hsla?|oklab|oklch|lab|lch|color)\([^()]*\)/g;
  // Background colours from the root down to el, with each element's gradient stops; a url() image cannot be composed.
  const backgrounds = (el) => {
    const layers = [];
    let image = false;
    for (let node = el; node; node = node.parentElement) {
      const bgImage = getComputedStyle(node).backgroundImage;
      if (/url\(/.test(bgImage)) image = true;
      layers.unshift({ color: getComputedStyle(node).backgroundColor, stops: bgImage.match(COLOR) ?? [] });
    }
    return { list: layers.map((layer) => layer.color), layers, gradient: layers.some((l) => l.stops.length > 0), image };
  };
  const computedColor = (css) => {
    const probe = document.createElement('i');
    probe.style.display = 'none';
    probe.style.color = css;
    document.body.append(probe);
    const value = getComputedStyle(probe).color;
    probe.remove();
    return value;
  };
  const MIX = [10, 20, 30, 40, 50, 60, 70, 80, 90];
  // Interior points of a gradient segment, interpolated both ways a browser may use (oklab and sRGB).
  const between = (a, b) =>
    ['oklab', 'srgb'].flatMap((space) => MIX.map((p) => computedColor(`color-mix(in ${space}, ${a} ${p}%, ${b})`)));
  // Worst ratio of `color` over el's backgrounds: at the base, at every stop and at sampled interior points of each
  // segment. A foreground whose luminance lies between a segment's two ends crosses it, so somewhere in between
  // the ratio may fall to 1 and no sample bounds it: that case is `unmeasurable`.
  // Known limits: gradients on several ancestors are each handled with the others at their base colour, and
  // ::before / ::after glows are not composed at all.
  const contrastOver = ({ list, layers, image }, color) => {
    const over = (layers2) => ratio(paint([...layers2, color]), paint(layers2));
    let low = over(list);
    let straddle = false;
    layers.forEach((layer, i) => {
      if (!layer.stops.length) return;
      const at = (c) => (c === null ? list : [...list.slice(0, i + 1), c, ...list.slice(i + 1)]);
      const ends = [null, ...layer.stops];
      for (let k = 0; k < ends.length - 1; k += 1) {
        const [a, b] = [ends[k], ends[k + 1]];
        const [la, lb] = [luminance(paint(at(a))), luminance(paint(at(b)))];
        const [fa, fb] = [luminance(paint([...at(a), color])), luminance(paint([...at(b), color]))];
        if ((fa - la) * (fb - lb) < 0) straddle = true;
        for (const c of [b, ...between(a ?? layer.color, b)]) low = Math.min(low, over(at(c)));
      }
    });
    return { ratio: low, straddle, unmeasurable: image || straddle };
  };
  const token = (name) => {
    const probe = document.createElement('i');
    probe.style.color = `var(${name}, rgb(1, 2, 3))`;
    document.body.append(probe);
    const value = getComputedStyle(probe).color;
    probe.remove();
    return value === 'rgb(1, 2, 3)' ? null : value;
  };
  const textContrast = (el) => {
    const bg = backgrounds(el);
    return { ...contrastOver(bg, getComputedStyle(el).color), gradient: bg.gradient, image: bg.image };
  };
  // The colour of an informative outline: a visible border, else an inset box-shadow.
  const outlineColor = (el) => {
    const style = getComputedStyle(el);
    if (parseFloat(style.borderTopWidth) > 0 && style.borderTopStyle !== 'none') return style.borderTopColor;
    const inset = style.boxShadow
      .split(/,(?![^(]*\))/)
      .map((part) => part.trim())
      .find((part) => part.includes('inset'));
    return inset ? (inset.match(/^(\w+\([^)]*\)|#\w+)/)?.[1] ?? null) : null;
  };
  // Outline against what lies on each side of it: the element's own background and its parent's.
  const outlineContrast = (el) => {
    const color = outlineColor(el);
    if (!color) return { color: null, ratio: 0, gradient: false, unmeasurable: false };
    const inner = backgrounds(el);
    const outer = el.parentElement ? backgrounds(el.parentElement) : { list: [], layers: [], gradient: false, image: false };
    const [inside, outside] = [contrastOver(inner, color), contrastOver(outer, color)];
    return {
      color,
      inside: inside.ratio,
      outside: outside.ratio,
      ratio: Math.min(inside.ratio, outside.ratio),
      gradient: inner.gradient || outer.gradient,
      unmeasurable: inside.unmeasurable || outside.unmeasurable,
    };
  };

  const hidden = (el) =>
    !el.isConnected ||
    el.closest('[hidden]') !== null ||
    el.getClientRects().length === 0 ||
    getComputedStyle(el).visibility !== 'visible';
  const visible = (el) => !hidden(el);
  const path = (el) => {
    const parts = [];
    for (let node = el; node && node !== document.documentElement; node = node.parentElement) {
      const index = node.parentElement ? [...node.parentElement.children].indexOf(node) : 0;
      parts.unshift(`${node.tagName.toLowerCase()}${node.id ? `#${node.id}` : ''}:${index}`);
    }
    return parts.join('>');
  };
  const describe = (el) => {
    if (!el) return null;
    const text = el.getAttribute('aria-label') || el.textContent || el.value || '';
    const cls = typeof el.className === 'string' ? el.className : '';
    return { path: path(el), tag: el.tagName.toLowerCase(), cls, text: text.trim().replace(/\s+/g, ' ').slice(0, 60) };
  };
  const docTop = (el) => el.getBoundingClientRect().top + window.scrollY;

  const signature = () =>
    JSON.stringify([
      window.scrollY,
      document.documentElement.style.getPropertyValue('--doc'),
      [...document.querySelectorAll('[data-pin], [data-cross]')].map((section) => [
        section.className,
        [...section.querySelectorAll('[data-on]')].map((node) => (node.classList.contains('on') ? 1 : 0)).join(''),
        [...section.querySelectorAll('[data-range]')].map((node) => node.style.getPropertyValue('--t')).join(','),
        section.querySelector('.idcard')?.className ?? '',
      ]),
      document.querySelectorAll('[aria-current]').length,
    ]);
  const running = () =>
    document.getAnimations().filter((a) => a instanceof CSSTransition && a.playState === 'running');
  // Resolves { still: true } once the engine state is unchanged and no CSS transition runs, for `needed` frames.
  const waitStill = (needed, timeout) =>
    new Promise((resolve) => {
      const start = performance.now();
      let last = null;
      let same = 0;
      const step = () => {
        const current = signature();
        const moving = running();
        same = current === last && moving.length === 0 ? same + 1 : 0;
        last = current;
        if (same >= needed) resolve({ still: true });
        else if (performance.now() - start > timeout) {
          resolve({
            still: false,
            running: moving.map((a) => ({ target: describe(a.effect?.target)?.path ?? null, property: a.transitionProperty })),
          });
        } else requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });

  window.__verify = {
    paint,
    ratio,
    sameColor,
    backgrounds,
    contrastOver,
    token,
    textContrast,
    outlineColor,
    outlineContrast,
    visible,
    path,
    describe,
    docTop,
    waitStill,
  };
}

export async function install(page) {
  await page.evaluate(pageLib);
}

export async function settle(page, timeout = 4000) {
  const result = await page.evaluate(([needed, limit]) => window.__verify.waitStill(needed, limit), [3, timeout]);
  if (!result.still) throw new NotSettled(result.running);
}

export async function frames(page, count = 2) {
  await page.evaluate(
    (n) =>
      new Promise((resolve) => {
        let i = 0;
        const step = () => (++i >= n ? resolve() : requestAnimationFrame(step));
        requestAnimationFrame(step);
      }),
    count,
  );
}

export async function load(page, url) {
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForSelector('main#main > section', { state: 'attached' });
  await page.evaluate(() => document.fonts.ready.then(() => true));
  await install(page);
  await settle(page);
}

export async function scrollTo(page, y) {
  await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), y);
  await settle(page);
}

// Theme and motion are emulated; each helper reports whether the page actually sees the emulated state.
export async function emulate(page, { colorScheme, reducedMotion }) {
  await page.emulateMedia({ colorScheme, reducedMotion });
  await frames(page, 2);
  return page.evaluate(
    ([scheme, motion]) => {
      const root = document.documentElement;
      const darkOk = scheme === undefined || matchMedia('(prefers-color-scheme: dark)').matches === (scheme === 'dark');
      const reduceOk = motion === undefined || matchMedia('(prefers-reduced-motion: reduce)').matches === (motion === 'reduce');
      const noStoredTheme = scheme === undefined || !root.hasAttribute('data-theme');
      return darkOk && reduceOk && noStoredTheme;
    },
    [colorScheme, reducedMotion],
  );
}

// A fresh browser context, for first-visit, locale, touch and isolated-motion checks; null when the runner gives no browser.
export async function freshPage(page, options) {
  const browser = page.context().browser();
  if (!browser) return null;
  const context = await browser.newContext(options);
  return { context, page: await context.newPage() };
}
