import { MOBILE, freshPage, load, measured, notEstablished, runAll, settle } from './lib/common.mjs';

// The tile and the project card carry the pointer halo on ::before (preview-v4.html:412, :505); a button has none.
const TARGETS = [
  ['tile', '#expertise .tile', true],
  ['project card', '#projets .pjc', true],
  ['button', '.idw button[type="submit"]', false],
];

const look = (page, selector) =>
  page.evaluate((sel) => {
    const el = document.querySelector(sel);
    const style = getComputedStyle(el);
    const before = getComputedStyle(el, '::before');
    return {
      transform: style.transform,
      boxShadow: style.boxShadow,
      haloRendered: before.content !== 'none' && before.content !== 'normal',
      halo: before.opacity,
    };
  }, selector);

async function tap(page, env) {
  const fresh = await freshPage(page, { viewport: MOBILE, hasTouch: true, isMobile: true, reducedMotion: 'no-preference' });
  if (!fresh) return notEstablished('no browser handle for a touch context');
  try {
    await load(fresh.page, env.base);
    const hoverNone = await fresh.page.evaluate(() => matchMedia('(hover: none)').matches);
    if (hoverNone !== true) return notEstablished('(hover: none) does not match in the touch context');
    const rows = [];
    for (const [name, selector, hasHalo] of TARGETS) {
      const locator = fresh.page.locator(selector).first();
      if ((await locator.count()) === 0) {
        rows.push({ name, missing: true, ok: false });
        continue;
      }
      await locator.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
      // The reveal transition must end first, or its transform change would read as a tap effect.
      await settle(fresh.page);
      const before = await look(fresh.page, selector);
      if (hasHalo && !before.haloRendered) {
        return notEstablished(`${name}: no ::before halo to measure`, { selector });
      }
      const box = await locator.boundingBox();
      await fresh.page.touchscreen.tap(box.x + box.width / 2, box.y + Math.min(box.height / 2, 40));
      await settle(fresh.page);
      const after = await look(fresh.page, selector);
      const ok =
        before.transform === after.transform &&
        before.boxShadow === after.boxShadow &&
        (!hasHalo || after.halo === '0');
      rows.push({ name, before, after, ok });
    }
    return measured(rows.every((row) => row.ok), { hoverNone, rows });
  } finally {
    await fresh.context.close();
  }
}

export default async function touch(page, _ui) {
  return runAll(page, [['B10', tap]]);
}
