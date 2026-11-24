import { emulate, load, measured, notEstablished, runAll } from './lib/common.mjs';

const OVERFLOW_WIDTHS = [320, 375, 480, 640, 768, 1024, 1440];
const HEADER_WIDTHS = [320, 375, 479, 480, 639, 640, 768, 1024, 1119, 1120, 1440];

// design-tokens 9.2 « Composition par largeur ».
function expectedHeader(width) {
  if (width >= 1120) return ['mark', 'name', 'nav', 'motion', 'theme', 'lang', 'contact'];
  if (width >= 640) return ['mark', 'name', 'motion', 'theme', 'lang', 'contact', 'menu'];
  if (width >= 480) return ['mark', 'name', 'motion', 'theme', 'lang', 'menu'];
  return ['mark', 'name', 'lang', 'menu'];
}

async function overflow(page, env) {
  const rows = [];
  for (const colorScheme of ['light', 'dark']) {
    for (const width of OVERFLOW_WIDTHS) {
      await page.setViewportSize({ width, height: 800 });
      if (!(await emulate(page, { colorScheme, reducedMotion: 'no-preference' }))) {
        return notEstablished(`colour scheme ${colorScheme} not seen by the page`, { width });
      }
      await load(page, env.base);
      const row = await page.evaluate(() => ({
        innerWidth: window.innerWidth,
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      if (row.innerWidth !== width) return notEstablished(`viewport ${width} not applied`, row);
      rows.push({ colorScheme, width, ...row, ok: row.scrollWidth === row.clientWidth });
    }
  }
  return measured(rows.every((row) => row.ok), { rows: rows.filter((row) => !row.ok), measured: rows.length });
}

async function header(page, env) {
  if (!(await emulate(page, { colorScheme: 'light', reducedMotion: 'no-preference' }))) {
    return notEstablished('emulated media not seen by the page');
  }
  const rows = [];
  for (const width of HEADER_WIDTHS) {
    await page.setViewportSize({ width, height: 800 });
    await load(page, env.base);
    const row = await page.evaluate(() => {
      const { visible } = window.__verify;
      const top = document.querySelector('header.top');
      if (!top) return { missing: 'header.top' };
      const options = [...top.querySelectorAll(':scope > .tbtn--opt')];
      const parts = {
        mark: top.querySelector(':scope > .mark'),
        name: top.querySelector(':scope > .brand'),
        nav: top.querySelector(':scope > nav'),
        motion: options[0],
        theme: options[1],
        lang: top.querySelector(':scope > .tbtn--lang'),
        contact: top.querySelector(':scope > .cta-sm'),
        menu: top.querySelector(':scope > .tbtn--menu'),
      };
      const box = top.getBoundingClientRect();
      const shown = Object.entries(parts)
        .filter(([, el]) => el && visible(el) && el.getBoundingClientRect().width > 0)
        .map(([name, el]) => ({ name, rect: el.getBoundingClientRect() }))
        .sort((a, b) => a.rect.left - b.rect.left);
      const outside = shown.filter(({ rect }) => rect.left < box.left - 0.5 || rect.right > box.right + 0.5).map((s) => s.name);
      const navLinks = [...top.querySelectorAll(':scope > nav a')].filter((a) => {
        const rect = a.getBoundingClientRect();
        return visible(a) && rect.width > 0 && rect.left >= box.left - 0.5 && rect.right <= box.right + 0.5;
      }).length;
      return {
        order: shown.map((s) => s.name),
        outside,
        headerOverflow: top.scrollWidth - top.clientWidth,
        navLinks,
        missing: Object.entries(parts).filter(([, el]) => !el).map(([name]) => name),
      };
    });
    const expected = expectedHeader(width);
    const ok =
      !row.missing?.length &&
      JSON.stringify(row.order) === JSON.stringify(expected) &&
      row.outside.length === 0 &&
      row.headerOverflow <= 0 &&
      (width < 1120 || row.navLinks === 6);
    rows.push({ width, expected, ...row, ok });
  }
  return measured(rows.every((row) => row.ok), { rows });
}

async function pinning(page, env) {
  const cases = [
    { width: 375, height: 812, expectStatic: false },
    { width: 320, height: 640, expectStatic: true },
    { width: 1440, height: 540, expectStatic: true },
    { width: 375, height: 500, expectStatic: true },
  ];
  if (!(await emulate(page, { reducedMotion: 'no-preference' }))) return notEstablished('motion emulation not seen by the page');
  const rows = [];
  for (const row of cases) {
    await page.setViewportSize({ width: row.width, height: row.height });
    await load(page, env.base);
    const state = await page.evaluate(() => {
      const section = document.getElementById('identification');
      const stage = section?.querySelector('.pin__stage');
      return {
        rm: document.documentElement.classList.contains('rm'),
        found: Boolean(section && stage),
        isStatic: section?.classList.contains('static') ?? null,
        position: stage ? getComputedStyle(stage).position : null,
      };
    });
    // Under `rm` the scene is static whatever its size, so the pinning rule cannot be observed.
    if (state.rm) return notEstablished('reduced motion active: pinning not observable', { row });
    const ok =
      state.found &&
      (row.expectStatic ? state.isStatic === true : state.isStatic === false && state.position === 'sticky');
    rows.push({ ...row, ...state, ok });
  }
  return measured(rows.every((row) => row.ok), { rows });
}

export default async function layout(page, _ui) {
  return runAll(page, [
    ['B1', overflow],
    ['B2', header],
    ['B3', pinning],
  ]);
}
