import {
  DESKTOP,
  MOBILE,
  SCENES,
  SECTION_IDS,
  emulate,
  freshPage,
  load,
  measured,
  notEstablished,
  runAll,
  scrollTo,
  settle,
} from './lib/common.mjs';

const STEPS = 12;

// Full motion at a given size; false when the page still resolves reduced motion.
async function fullMotion(page, env, viewport) {
  await page.setViewportSize(viewport);
  if (!(await emulate(page, { reducedMotion: 'no-preference' }))) return false;
  await load(page, env.base);
  return page.evaluate(() => !document.documentElement.classList.contains('rm'));
}

async function progressBar(page, env) {
  if (!(await fullMotion(page, env, DESKTOP))) return notEstablished('full motion not established');
  const max = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
  if (max <= 0) return notEstablished('page does not scroll');
  const rows = [];
  for (const [name, y] of [
    ['top', 0],
    ['middle', Math.round(max / 2)],
    ['bottom', max],
  ]) {
    await scrollTo(page, y);
    const row = await page.evaluate(() => {
      const bar = document.querySelector('.progress');
      if (!bar) return { missing: true };
      const transform = getComputedStyle(bar).transform;
      const scaleX = transform === 'none' ? 1 : new DOMMatrixReadOnly(transform).a;
      const ratio = window.scrollY / Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      return { transform, scaleX, ratio };
    });
    rows.push({ name, ...row, ok: !row.missing && Math.abs(row.scaleX - row.ratio) < 0.01 });
  }
  return measured(rows.every((row) => row.ok), { rows });
}

async function systemReduce(page, env) {
  const fresh = await freshPage(page, { viewport: DESKTOP, reducedMotion: 'reduce' });
  if (!fresh) return notEstablished('no browser handle for a reduced-motion context');
  try {
    await load(fresh.page, env.base);
    const state = await fresh.page.evaluate((scenes) => {
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) return { established: false };
      const root = document.documentElement;
      const section = document.getElementById('identification');
      const notOn = [...document.querySelectorAll(`:is(${scenes}) [data-on]:not(.on)`)].length;
      const ranges = [...document.querySelectorAll(`:is(${scenes}) [data-range]`)].map((n) =>
        n.style.getPropertyValue('--t'),
      );
      const animated = [];
      for (const el of document.querySelectorAll('*')) {
        for (const pseudo of [null, '::before', '::after']) {
          const name = getComputedStyle(el, pseudo).animationName;
          if (name !== 'none') animated.push({ el: window.__verify.describe(el).cls || el.tagName, pseudo, name });
        }
      }
      const toggles = [...document.querySelectorAll('.top > .tbtn--opt:first-of-type, #menu .menu__opts > button:first-child')].map(
        (b) => ({ disabled: b.disabled, title: b.title, label: b.textContent.trim() }),
      );
      return {
        established: true,
        rm: root.classList.contains('rm'),
        done: section?.classList.contains('is-done') ?? false,
        isStatic: section?.classList.contains('static') ?? false,
        read: document.querySelector('#identification .idcard')?.classList.contains('read') ?? false,
        notOn,
        ranges,
        animated: animated.slice(0, 20),
        animatedCount: animated.length,
        toggles,
      };
    }, SCENES);
    if (!state.established) return notEstablished('prefers-reduced-motion: reduce not seen by the page');
    const togglesOk =
      state.toggles.length === 2 &&
      state.toggles.every((t) => t.disabled && t.title.length > 0 && t.title !== t.label);
    const ok =
      state.rm &&
      state.done &&
      state.isStatic &&
      state.read &&
      state.notOn === 0 &&
      state.ranges.every((t) => t === '1.000') &&
      state.animatedCount === 0 &&
      togglesOk;
    return measured(ok, { ...state, togglesOk, noJavaScript: 'not a browser check (N2)' });
  } finally {
    await fresh.context.close();
  }
}

// Scroll range over which a scene's progress runs from 0 to 1 (scroll engine formulas).
async function sceneRange(page, id) {
  return page.evaluate((target) => {
    const section = document.getElementById(target);
    const top = window.__verify.docTop(section);
    const vh = window.innerHeight;
    const h = section.offsetHeight;
    const max = document.documentElement.scrollHeight - vh;
    const [from, to] = section.hasAttribute('data-pin')
      ? [top, top + h - vh]
      : [top - 0.85 * vh, top - 0.85 * vh + 0.75 * h];
    return { from: Math.max(0, from), to: Math.min(max, to + 40), reachable: to <= max };
  }, id);
}

async function sceneStages(page, env) {
  if (!(await fullMotion(page, env, DESKTOP))) return notEstablished('full motion not established');
  const pinned = await page.evaluate(() => !document.getElementById('identification')?.classList.contains('static'));
  if (!pinned) return notEstablished('#identification is static at 1440 × 900: the stages cannot be scrolled');
  const rows = [];
  for (const id of ['identification', 'chaine', 'parcours']) {
    const range = await sceneRange(page, id);
    const trail = [];
    for (let i = 0; i <= STEPS; i += 1) {
      await scrollTo(page, range.from + ((range.to - range.from) * i) / STEPS);
      trail.push(
        await page.evaluate((target) => {
          const section = document.getElementById(target);
          const ons = [...section.querySelectorAll('[data-on]')];
          return { on: ons.filter((n) => n.classList.contains('on')).length, total: ons.length };
        }, id),
      );
    }
    const final = await page.evaluate((target) => {
      const section = document.getElementById(target);
      const ranges = [...section.querySelectorAll('[data-range]')].map((n) => n.style.getPropertyValue('--t'));
      const status = section.querySelector('[data-s="st"]');
      return {
        done: section.classList.contains('is-done'),
        gold: section.querySelector('.pill--result')?.classList.contains('on') ?? null,
        read: status ? status.textContent === status.dataset.read : null,
        ring: section.querySelector('.pipe__core')?.classList.contains('on') ?? null,
        rail: section.querySelector('.tl')?.style.getPropertyValue('--t') ?? null,
        ranges,
      };
    }, id);
    const counts = trail.map((t) => t.on);
    const total = trail[0].total;
    const monotonic = counts.every((n, i) => i === 0 || n >= counts[i - 1]);
    const stages = new Set(counts).size;
    const ending = {
      identification: final.done && final.gold && final.read,
      chaine: final.ring === true && final.ranges.every((t) => t === '1.000'),
      parcours: final.rail === '1.000',
    }[id];
    const ok =
      range.reachable && total > 0 && counts[0] < total && counts.at(-1) === total && monotonic && stages >= 3 && ending;
    rows.push({ id, ok, counts, total, stages, final, reachable: range.reachable });
  }
  return measured(rows.every((row) => row.ok), { rows });
}

async function currentLink(page, env) {
  const rows = [];
  for (const viewport of [DESKTOP, MOBILE]) {
    if (!(await fullMotion(page, env, viewport))) return notEstablished('full motion not established');
    for (const id of SECTION_IDS) {
      const y = await page.evaluate(
        (target) => window.__verify.docTop(document.getElementById(target)) - 0.2 * window.innerHeight,
        id,
      );
      await scrollTo(page, Math.max(0, y));
      const row = await page.evaluate((target) => {
        const vh = window.innerHeight;
        let current = null;
        for (const s of document.querySelectorAll('[data-section]')) {
          if (s.getBoundingClientRect().top <= 0.4 * vh) current = s.dataset.section;
        }
        const marked = [...document.querySelectorAll('[aria-current]')].map((a) => ({
          nav: a.dataset.nav ?? null,
          menu: a.closest('#menu') !== null,
          value: a.getAttribute('aria-current'),
        }));
        const expected = ['haut', 'outils'].includes(target)
          ? []
          : [...document.querySelectorAll(`[data-nav="${target}"]`)].map((a) => ({ nav: target, menu: a.closest('#menu') !== null }));
        return {
          reached: current === target,
          marked,
          expected,
          ctaMarked: document.querySelector('.top > .cta-sm')?.hasAttribute('aria-current') ?? null,
        };
      }, id);
      const same =
        row.marked.length === row.expected.length &&
        row.marked.every((m) => m.value === 'true' && row.expected.some((e) => e.nav === m.nav && e.menu === m.menu));
      const contactOk = id !== 'contact' || (row.marked.length === 1 && row.marked[0].menu);
      rows.push({ viewport: viewport.width, id, ...row, ok: row.reached && same && contactOk && row.ctaMarked === false });
    }
  }
  return measured(rows.every((row) => row.ok), { rows: rows.filter((row) => !row.ok), positions: rows.length });
}

async function fullResult(page, env) {
  const rows = [];
  for (const [viewport, expectStatic] of [
    [DESKTOP, false],
    [{ width: 375, height: 740 }, true],
  ]) {
    if (!(await fullMotion(page, env, viewport))) return notEstablished('full motion not established');
    const isStatic = await page.evaluate(() => document.getElementById('identification')?.classList.contains('static'));
    if (isStatic !== expectStatic) {
      return notEstablished(`#identification ${isStatic ? 'static' : 'pinned'} at ${viewport.width} × ${viewport.height}`);
    }
    await page.click('.idw .res__go');
    const done = await page
      .waitForFunction(() => document.getElementById('identification')?.classList.contains('is-done'), null, {
        timeout: 3000,
      })
      .then(() => true)
      .catch(() => false);
    await settle(page);
    const row = await page.evaluate(() => {
      const status = document.querySelector('#identification .idstatus');
      const rect = status?.getBoundingClientRect();
      return {
        focused: status !== null && document.activeElement === status,
        inView: Boolean(rect) && rect.top >= 0 && rect.bottom <= window.innerHeight,
        gold: document.querySelector('#identification .pill--result')?.classList.contains('on') ?? false,
      };
    });
    rows.push({ viewport: `${viewport.width} × ${viewport.height}`, done, ...row, ok: done && row.focused && row.inView && row.gold });
  }
  return measured(rows.every((row) => row.ok), { rows });
}

// B24, step by step as design.md « Browser verification » states it.
async function liveMotionOff(page, env) {
  const fresh = await freshPage(page, { viewport: DESKTOP, reducedMotion: 'no-preference' });
  if (!fresh) return notEstablished('no browser handle for a fresh context');
  try {
    await load(fresh.page, env.base);
    const pinned = await fresh.page.evaluate(() => {
      const section = document.getElementById('identification');
      return Boolean(section) && !section.classList.contains('static') && !document.documentElement.classList.contains('rm');
    });
    if (!pinned) return notEstablished('#identification not pinned with full motion at 1440 × 900');
    await fresh.page.evaluate(() => {
      const section = document.getElementById('identification');
      const top = window.__verify.docTop(section);
      window.scrollTo({ top: top + 0.5 * (section.offsetHeight - window.innerHeight), behavior: 'instant' });
    });
    const outcome = await fresh.page.evaluate((scenes) => {
      const section = document.getElementById('identification');
      const inScenes = (a) => Boolean(a.effect?.target?.closest?.(scenes));
      const onSet = () =>
        [...section.querySelectorAll('[data-on]')].map((n) => (n.classList.contains('on') ? 1 : 0)).join('');
      // Guards against reading "still" before the engine's first frame after the scroll has run.
      const progressed = () =>
        [...section.querySelectorAll('[data-on]')].some((n) => Number(n.dataset.on) > 0 && n.classList.contains('on'));
      return new Promise((resolve) => {
        const start = performance.now();
        let last = null;
        let same = 0;
        const poll = () => {
          const now = onSet();
          const transitions = document.getAnimations().filter((a) => a instanceof CSSTransition && inScenes(a)).length;
          same = now === last ? same + 1 : 0;
          last = now;
          if (same >= 2 && transitions === 0 && progressed()) return toggle();
          if (performance.now() - start > 3000) return resolve({ performed: false, reason: 'scene did not settle within 3 s' });
          return requestAnimationFrame(poll);
        };
        const toggle = () => {
          if (document.documentElement.classList.contains('rm') || section.classList.contains('is-done')) {
            return resolve({ performed: false, reason: 'scene already final or rm set before the click' });
          }
          const button = document.querySelector('.top > .tbtn--opt');
          if (!button) return resolve({ performed: false, reason: 'header motion toggle not found' });
          button.click();
          const clicked = performance.now();
          const wait = () => {
            if (performance.now() - clicked < 150) return requestAnimationFrame(wait);
            return resolve({
              performed: true,
              done: section.classList.contains('is-done'),
              allOn: [...section.querySelectorAll('[data-on]')].every((n) => n.classList.contains('on')),
              read: section.querySelector('.idcard')?.classList.contains('read') ?? false,
              running: document.getAnimations().filter(inScenes).length,
            });
          };
          return requestAnimationFrame(wait);
        };
        requestAnimationFrame(poll);
      });
    }, SCENES);
    await fresh.page.evaluate(() => localStorage.removeItem('motion'));
    if (!outcome.performed) return notEstablished(outcome.reason);
    const { done, allOn, read, running } = outcome;
    return measured(done === true && allOn === true && read === true && running === 0, { done, allOn, read, running });
  } finally {
    await fresh.context.close();
  }
}

export default async function motion(page, _ui) {
  return runAll(page, [
    ['B6', progressBar],
    ['B7', systemReduce],
    ['B15', sceneStages],
    ['B16', currentLink],
    ['B18', fullResult],
    ['B24', liveMotionOff],
  ]);
}
