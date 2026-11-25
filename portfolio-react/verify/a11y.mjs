import {
  DESKTOP,
  MOBILE,
  SCENES,
  SECTION_IDS,
  emulate,
  frames,
  load,
  measured,
  notEstablished,
  round2,
  runAll,
  screenshotPath,
  scrollTo,
  settle,
} from './lib/common.mjs';

const HEADER_HEIGHT = 76;
const TEXT_MIN = 4.5;
const OUTLINE_MIN = 3;
// The only rows design-tokens 6 keeps in opacity, fully hidden until revealed.
const HIDDEN_ROWS = '.veh__dl > div:not(.on), .parts__list li:not(.on)';

// design-tokens section 2 « Contrastes »; the --ph-* pairs are mockup-only (D1) and not transposed.
const TEXT_PAIRS = [
  ['--ink', '--bg'],
  ['--ink', '--surface'],
  ['--ink', '--raised'],
  ['--ink', '--accent-soft'],
  ['--muted', '--bg'],
  ['--muted', '--surface'],
  ['--muted', '--raised'],
  ['--accent', '--bg'],
  ['--accent', '--surface'],
  ['--accent', '--raised'],
  ['--accent', '--accent-soft'],
  ['--on-accent', '--accent'],
  ['--bg', '--ink'],
  ['--gold', '--raised'],
  ['--gold', '--gold-bg'],
  ['--gold', '--bg'],
  ['--ok', '--raised'],
  ['--ko', '--raised'],
  ['--ko', '--surface'],
];
// Non-text pairs (PN.9): the --line outline and the --accent focus outline.
const OUTLINE_PAIRS = [
  ['--line', '--raised'],
  ['--line', '--surface'],
  ['--line', '--bg'],
  ['--accent', '--bg'],
  ['--accent', '--surface'],
  ['--accent', '--raised'],
];

// Sequential focus from a freshly loaded page until focus leaves the document.
async function tabWalk(page, env, max = 150) {
  await load(page, env.base);
  const stops = [];
  for (let i = 0; i < max; i += 1) {
    await page.keyboard.press('Tab');
    const stop = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return null;
      const { describe, visible, sameColor, paint, contrastOver, backgrounds, token } = window.__verify;
      const ring = el.matches('input[type="radio"]') ? (el.closest('label') ?? el) : el;
      const style = getComputedStyle(ring);
      const accent = token('--accent');
      // The ring sits outside the element, so it is read against the parent's background.
      const around = contrastOver(backgrounds(ring.parentElement ?? ring), style.outlineColor);
      return {
        ...describe(el),
        visible: visible(ring),
        radio: el.matches('input[type="radio"]'),
        focusVisible: el.matches(':focus-visible'),
        outline: { style: style.outlineStyle, width: style.outlineWidth, color: style.outlineColor },
        accentMatch: accent !== null && sameColor(paint([style.outlineColor]), paint([accent])),
        ringContrast: around.ratio,
        ringUnmeasurable: around.unmeasurable,
      };
    });
    if (!stop || (stops.length && stop.path === stops[0].path)) break;
    stops.push(stop);
  }
  return stops;
}

async function anchors(page, env) {
  if (!(await emulate(page, { reducedMotion: 'no-preference' }))) return notEstablished('motion emulation not seen by the page');
  const rows = [];
  for (const viewport of [DESKTOP, MOBILE]) {
    await page.setViewportSize(viewport);
    await load(page, env.base);
    const links = await page.evaluate(() => {
      const wide = window.innerWidth >= 1120;
      const own = wide ? ['.top > nav a', '.top > .cta-sm'] : ['#menu nav a'];
      return [...own, '#haut .btn--primary'].flatMap((base) =>
        [...document.querySelectorAll(base)].map((a) => {
          const href = a.getAttribute('href');
          return { href, selector: `${base}[href="${href}"]`, inMenu: base.startsWith('#menu') };
        }),
      );
    });
    for (const { href, selector, inMenu } of links) {
      await scrollTo(page, 0);
      if (inMenu) await page.click('.top > .tbtn--menu');
      await page.locator(selector).first().click();
      const row = await page.evaluate(
        (target) =>
          new Promise((resolve) => {
            const y0 = window.scrollY;
            requestAnimationFrame(() => {
              const y1 = window.scrollY;
              requestAnimationFrame(() => {
                const section = document.querySelector(target);
                const heading = section && document.getElementById(section.getAttribute('aria-labelledby'));
                const top = heading ? heading.getBoundingClientRect().top : null;
                resolve({ y0, y1, y2: window.scrollY, hash: location.hash, headingTop: top, vh: window.innerHeight });
              });
            });
          }),
        href,
      );
      const ok =
        row.hash === href &&
        row.y0 > 0 &&
        row.y0 === row.y1 &&
        row.y1 === row.y2 &&
        row.headingTop !== null &&
        row.headingTop >= HEADER_HEIGHT - 0.5 &&
        row.headingTop < row.vh;
      rows.push({ viewport: viewport.width, href, ...row, ok });
    }
  }
  return measured(rows.length > 0 && rows.every((row) => row.ok), { rows });
}

async function waitingCards(page, env) {
  await page.setViewportSize(DESKTOP);
  const rows = [];
  for (const colorScheme of ['light', 'dark']) {
    if (!(await emulate(page, { colorScheme, reducedMotion: 'no-preference' }))) {
      return notEstablished(`colour scheme ${colorScheme} / full motion not seen by the page`);
    }
    await load(page, env.base);
    const state = await page.evaluate(
      ([scenes, min, hiddenRows]) => {
        if (document.documentElement.classList.contains('rm')) return { rm: true };
        const { textContrast, visible } = window.__verify;
        const groups = {
          scene: '#identification .idflow > [data-on]:not(.on)',
          core: '#chaine .pipe__core:not(.on)',
          timeline: '#parcours .tl > li:not(.on)',
        };
        const found = {};
        const failures = [];
        const unmeasurable = [];
        const hidden = [];
        let measuredCount = 0;
        for (const [group, selector] of Object.entries(groups)) {
          const cards = [...document.querySelectorAll(selector)].filter(visible);
          found[group] = cards.length;
          for (const card of cards) {
            const section = card.closest(scenes);
            const nodes = [card, ...card.querySelectorAll('*')].filter(
              (el) => visible(el) && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()),
            );
            for (const el of nodes) {
              if (el.getBoundingClientRect().width <= 1) continue;
              const text = el.textContent.trim().slice(0, 40);
              let hiddenRow = null;
              const faded = [];
              for (let node = el; node && node !== section; node = node.parentElement) {
                const { opacity } = getComputedStyle(node);
                if (opacity === '1') continue;
                if (opacity === '0' && node.matches(hiddenRows)) hiddenRow ??= node.className || node.tagName;
                else faded.push({ node: node.className || node.tagName, opacity });
              }
              if (hiddenRow !== null && faded.length === 0) {
                hidden.push({ group, text, row: hiddenRow });
                continue;
              }
              measuredCount += 1;
              const contrastOf = textContrast(el);
              const { ratio } = contrastOf;
              if (contrastOf.unmeasurable) unmeasurable.push({ group, text, image: contrastOf.image, straddle: contrastOf.straddle });
              if (faded.length || ratio < min) {
                failures.push({ group, text, faded, ratio });
              }
            }
          }
        }
        return { found, failures, unmeasurable, hidden, measured: measuredCount };
      },
      [SCENES, TEXT_MIN, HIDDEN_ROWS],
    );
    if (state.rm) return notEstablished('reduced motion active: no waiting state exists');
    // An image background, or text whose luminance crosses a gradient, has no measurable worst case.
    if (state.unmeasurable.length) {
      return notEstablished('waiting text contrast not measurable', { colorScheme, unmeasurable: state.unmeasurable });
    }
    if (Object.values(state.found).some((n) => n === 0)) {
      return notEstablished('a scene shows no waiting card at the top of the page', { colorScheme, found: state.found });
    }
    rows.push({ colorScheme, ...state, failures: state.failures.map((f) => ({ ...f, ratio: round2(f.ratio) })) });
  }
  return measured(rows.every((row) => row.failures.length === 0), { rows });
}

async function tabOrder(page, env) {
  const rows = [];
  for (const viewport of [DESKTOP, MOBILE]) {
    await page.setViewportSize(viewport);
    const stops = await tabWalk(page, env);
    // art-direction-v4.md « Accessibilité », « Ordre clavier »; the project filter is absent today (N1).
    const expected = await page.evaluate(() => {
      const { visible, path } = window.__verify;
      const pick = (selector) => [...document.querySelectorAll(selector)].filter(visible);
      return [
        'a.skip',
        '.top > .mark',
        '.top > nav a',
        '.top > .tbtn--opt',
        '.top > .tbtn--lang',
        '.top > .cta-sm',
        '.top > .tbtn--menu',
        '#haut .actions > a, #haut .actions > button',
        '.idw .seg input:checked',
        '#idv',
        '.idw button[type="submit"]',
        '.idw .presets button',
        '.idw .res__go',
        '#projets .seg input:checked',
        '#projets .pjc a',
        '#contact a, #contact button',
      ].flatMap((selector) =>
        pick(selector).map((el) => ({ selector, path: path(el), radio: el.matches('input[type="radio"]') })),
      );
    });
    const paths = stops.map((stop) => stop.path);
    let cursor = -1;
    const outOfOrder = [];
    for (const item of expected) {
      const index = paths.indexOf(item.path, cursor + 1);
      if (index === -1) outOfOrder.push(item.selector);
      else cursor = index;
    }
    const invisible = stops.filter((stop) => !stop.visible).map((stop) => stop.text);
    const outline = await page.evaluate(() => {
      const h1 = [...document.querySelectorAll('h1')];
      const sections = [...document.querySelectorAll('main#main > section')];
      return {
        h1: h1.length,
        h1InHero: h1.length === 1 && h1[0].closest('section')?.id === 'haut',
        h2PerSection: sections.map((s) => ({ id: s.id, h2: s.querySelectorAll('h2').length })),
        h3OutsideCards: [...document.querySelectorAll('h3')].filter((h) => !h.closest('.card')).length,
      };
    });
    const headingsOk =
      outline.h1 === 1 &&
      outline.h1InHero &&
      outline.h2PerSection.every(({ id, h2 }) => (id === 'haut' ? h2 === 0 : h2 === 1)) &&
      outline.h3OutsideCards === 0;
    const ok = stops[0]?.cls === 'skip' && outOfOrder.length === 0 && invisible.length === 0 && headingsOk;
    rows.push({ viewport: viewport.width, ok, outOfOrder, invisible, stops: stops.map((s) => s.text), outline });
  }
  return measured(rows.every((row) => row.ok), { rows });
}

async function contrast(page, env) {
  await page.setViewportSize(DESKTOP);
  const rows = [];
  for (const colorScheme of ['light', 'dark']) {
    if (!(await emulate(page, { colorScheme, reducedMotion: 'no-preference' }))) {
      return notEstablished(`colour scheme ${colorScheme} not seen by the page`);
    }
    await load(page, env.base);
    const tokens = await page.evaluate(
      ([text, outline, textMin, outlineMin]) => {
        const { token, paint, ratio } = window.__verify;
        const measure = (pairs, min) =>
          pairs.map(([fg, bg]) => {
            const [f, b] = [token(fg), token(bg)];
            if (f === null || b === null) return { fg, bg, missing: true, ok: false };
            const value = ratio(paint([b, f]), paint([b]));
            return { fg, bg, ratio: value, ok: value >= min };
          });
        return [...measure(text, textMin), ...measure(outline, outlineMin)];
      },
      [TEXT_PAIRS, OUTLINE_PAIRS, TEXT_MIN, OUTLINE_MIN],
    );
    const outlines = [];
    const readOutline = async (name, selector) => {
      const value = await page.evaluate((sel) => {
        const el = document.querySelector(sel);
        return el ? window.__verify.outlineContrast(el) : null;
      }, selector);
      if (value === null) {
        outlines.push({ name, missing: true, ok: false });
        return;
      }
      const { inside, outside, ratio } = value;
      outlines.push({
        ...value,
        name,
        inside: round2(inside),
        outside: round2(outside),
        ratio: round2(ratio),
        ok: ratio >= OUTLINE_MIN,
      });
    };
    await page.evaluate(() => document.activeElement?.blur());
    await readOutline('widget field', '#idv');
    await readOutline('active VIN / Plaque option', '.idw .seg label:has(input:checked)');
    await readOutline('marquee plate chip', '.marq .pl');
    await page.fill('#idv', 'VF1');
    await page.press('#idv', 'Enter');
    await page.evaluate(() => document.activeElement?.blur());
    await frames(page, 2);
    await readOutline('widget field, invalid', '#idv[aria-invalid="true"]');
    const theme = await page.evaluate(() => window.__verify.token('--bg'));
    const failedTokens = tokens.filter((t) => !t.ok).map((t) => (t.missing ? t : { ...t, ratio: round2(t.ratio) }));
    rows.push({ colorScheme, bg: theme, tokens: failedTokens, outlines, all: tokens.length });
  }
  if (rows[0].bg === rows[1].bg) return notEstablished('light and dark resolve the same --bg', { rows });
  const unmeasurable = rows.flatMap((row) =>
    row.outlines.filter((o) => o.unmeasurable).map((o) => `${row.colorScheme}: ${o.name}`),
  );
  if (unmeasurable.length) return notEstablished('outline contrast not measurable', { unmeasurable, rows });
  const ok = rows.every((row) => row.tokens.length === 0 && row.outlines.every((o) => o.ok));
  return measured(ok, { rows, notMeasured: 'Freelance badge, empty-state border, project-filter options (N1)' });
}

async function focusRing(page, env) {
  await page.setViewportSize(DESKTOP);
  const rows = [];
  for (const colorScheme of ['light', 'dark']) {
    if (!(await emulate(page, { colorScheme }))) return notEstablished(`colour scheme ${colorScheme} not seen by the page`);
    const stops = await tabWalk(page, env);
    const unmeasurable = stops.filter((s) => s.ringUnmeasurable).map((s) => s.text);
    if (unmeasurable.length) return notEstablished('focus ring contrast not measurable', { colorScheme, unmeasurable });
    const bad = stops.filter(
      (s) =>
        !s.focusVisible ||
        s.outline.style !== 'solid' ||
        s.outline.width !== '2px' ||
        !s.accentMatch ||
        s.ringContrast < OUTLINE_MIN,
    );
    const radioSeen = stops.some((s) => s.radio);
    rows.push({ colorScheme, stops: stops.length, skipSeen: stops[0]?.cls === 'skip', radioSeen, bad });
  }
  if (rows.some((row) => row.stops === 0)) return notEstablished('no focusable element reached with Tab', { rows });
  return measured(rows.every((row) => row.bad.length === 0 && row.skipSeen && row.radioSeen), { rows });
}

async function targets(page, env) {
  const rows = [];
  for (const viewport of [MOBILE, DESKTOP]) {
    await page.setViewportSize(viewport);
    await load(page, env.base);
    const sweep = async (scope) =>
      page.evaluate((root) => {
        const { visible, describe } = window.__verify;
        const selector =
          'a[href], button, input:not([type="radio"]), select, textarea, [tabindex]:not([tabindex="-1"]), label:has(> input[type="radio"])';
        const items = [...document.querySelectorAll(`${root} :is(${selector})`)]
          .filter((el) => visible(el))
          .map((el) => {
            const r = el.getBoundingClientRect();
            return { el, x: r.left + window.scrollX, y: r.top + window.scrollY, w: r.width, h: r.height };
          })
          .filter((t) => t.w > 1 && t.h > 1);
        // PN.7 minima specified by the steering; everything else falls under WCAG 2.5.8.
        const minimum = (el) => {
          if (el.matches('.top .tbtn')) return { w: 44, h: 44 };
          if (el.matches('#idv, .idw .btn')) return { w: 0, h: 52 };
          if (el.matches('.btn')) return { w: 0, h: 48 };
          if (el.matches('#menu nav a')) return { w: 0, h: 48 };
          return null;
        };
        const center = (t) => [t.x + t.w / 2, t.y + t.h / 2];
        const small = items.filter((t) => t.w < 24 || t.h < 24);
        const circleHitsRect = ([cx, cy], t) => {
          const dx = Math.max(t.x - cx, 0, cx - (t.x + t.w));
          const dy = Math.max(t.y - cy, 0, cy - (t.y + t.h));
          return dx * dx + dy * dy < 144;
        };
        const failures = [];
        const conflicts = [];
        const exceptions = [];
        for (const t of items) {
          const min = minimum(t.el);
          const who = describe(t.el).text || describe(t.el).cls;
          if (min && (t.w < min.w - 0.5 || t.h < min.h - 0.5)) failures.push({ who, w: t.w, h: t.h, min });
          if (t.w >= 24 && t.h >= 24) continue;
          const c = center(t);
          const spacing =
            items.every((o) => o === t || !circleHitsRect(c, o)) &&
            small.every((o) => o === t || Math.hypot(c[0] - center(o)[0], c[1] - center(o)[1]) >= 24);
          const block = t.el.parentElement;
          const inline =
            t.el.matches('a') && block !== null && block.textContent.trim().length > t.el.textContent.trim().length;
          const row = { who, w: Math.round(t.w), h: Math.round(t.h) };
          if (spacing) exceptions.push({ ...row, exception: 'spacing' });
          else if (inline) exceptions.push({ ...row, exception: 'inline' });
          else conflicts.push(row);
        }
        return { count: items.length, failures, conflicts, exceptions };
      }, scope);
    const page1 = await sweep('body');
    let menu = null;
    if (viewport.width < 1120) {
      await page.click('.top > .tbtn--menu');
      await frames(page, 2);
      menu = await sweep('#menu');
      await page.keyboard.press('Escape');
    }
    rows.push({ viewport: viewport.width, page: page1, menu });
  }
  const ok = rows.every(
    (row) =>
      row.page.count > 0 &&
      row.page.failures.length === 0 &&
      row.page.conflicts.length === 0 &&
      (row.menu === null || (row.menu.count > 0 && row.menu.failures.length === 0 && row.menu.conflicts.length === 0)),
  );
  return measured(ok, { rows, note: 'conflicts are steering vs WCAG 2.5.8 conflicts for the owner' });
}

async function grayscale(page, env, check) {
  await page.setViewportSize(DESKTOP);
  if (!(await emulate(page, { colorScheme: 'light', reducedMotion: 'no-preference' }))) {
    return notEstablished('emulated media not seen by the page');
  }
  await load(page, env.base);
  await page.evaluate(() => {
    document.documentElement.style.filter = 'grayscale(1)';
  });
  const shots = {};
  const cues = {};

  await scrollTo(page, await page.evaluate(() => window.__verify.docTop(document.getElementById('expertise'))));
  cues.header = await page.evaluate(() => {
    const current = document.querySelector('.top > nav a[aria-current="true"]');
    const other = document.querySelector('.top > nav a:not([aria-current])');
    return {
      current: Boolean(current),
      background: current && other ? getComputedStyle(current).backgroundColor !== getComputedStyle(other).backgroundColor : false,
    };
  });
  shots.header = screenshotPath(`${check}-header`);
  await page.locator('header.top').screenshot({ path: shots.header });

  await scrollTo(page, 0);
  await page.fill('#idv', 'VF1');
  await page.press('#idv', 'Enter');
  await settle(page);
  cues.widget = await page.evaluate(() => {
    const active = document.querySelector('.idw .seg label:has(input:checked)');
    return {
      checkedRadio: Boolean(active),
      insetLine: active ? /inset/.test(getComputedStyle(active).boxShadow) : false,
      invalid: document.getElementById('idv')?.getAttribute('aria-invalid') === 'true',
      message: (document.getElementById('idw-msg')?.textContent ?? '').trim().length > 0,
    };
  });
  shots.widget = screenshotPath(`${check}-widget`);
  await page.locator('form.idw').screenshot({ path: shots.widget });

  const end = await page.evaluate(() => {
    const section = document.getElementById('identification');
    return window.__verify.docTop(section) + section.offsetHeight - window.innerHeight;
  });
  await scrollTo(page, end);
  cues.scene = await page.evaluate(() => {
    const status = document.querySelector('#identification [data-s="st"]');
    const pill = document.querySelector('#identification .pill--result');
    return {
      readWord: Boolean(status) && status.textContent === status.dataset.read,
      pillShown: Boolean(pill?.classList.contains('on')) && pill.textContent.trim().length > 0,
      pillOpaque: Boolean(pill) && getComputedStyle(pill).opacity === '1',
    };
  });
  shots.scene = screenshotPath(`${check}-scene`);
  await page.locator('#identification .pin__inner').screenshot({ path: shots.scene });

  const card = page.locator('#projets .pjc').first();
  await card.scrollIntoViewIfNeeded();
  await settle(page);
  cues.krate = await page.evaluate(() => ({
    badgeWritten: (document.querySelector('#projets .pjc .badge')?.textContent ?? '').trim().length > 0,
  }));
  shots.krate = screenshotPath(`${check}-krate`);
  await card.screenshot({ path: shots.krate });

  const ok = Object.values(cues).every((group) => Object.values(group).every(Boolean));
  return measured(ok, {
    cues,
    screenshots: shots,
    review: 'read each grayscale screenshot: the states of PN.8 must remain identifiable (9.2)',
    notRendered: 'project-filter options and the Freelance badge (N1)',
  });
}

async function noPlaceholders(page, env) {
  const rows = [];
  for (const lang of ['fr', 'en']) {
    await load(page, env.base);
    await page.evaluate((value) => localStorage.setItem('lang', value), lang);
    await load(page, env.base);
    const row = await page.evaluate(() => {
      const attributes = [...document.querySelectorAll('*')].flatMap((el) => [...el.attributes].map((a) => a.value));
      const haystack = [document.documentElement.textContent, ...attributes].join('\n');
      return {
        htmlLang: document.documentElement.lang,
        aFournir: /à fournir/i.test(haystack),
        toBeProvided: /to be provided/i.test(haystack),
        ph: document.querySelectorAll('.ph').length,
      };
    });
    if (row.htmlLang !== lang) return notEstablished(`stored language ${lang} not applied`, row);
    rows.push({ lang, ...row, ok: !row.aFournir && !row.toBeProvided && row.ph === 0 });
  }
  await page.evaluate(() => localStorage.removeItem('lang'));
  return measured(rows.every((row) => row.ok), { rows });
}

async function sectionOrder(page, env) {
  await load(page, env.base);
  const ids = await page.evaluate(() =>
    [...document.querySelectorAll('main#main > section')].map((s) => ({ id: s.id, data: s.dataset.section })),
  );
  const ok =
    JSON.stringify(ids.map((s) => s.id)) === JSON.stringify(SECTION_IDS) && ids.every((s) => s.data === s.id);
  return measured(ok, { expected: SECTION_IDS, actual: ids });
}

export default async function a11y(page, _ui) {
  return runAll(page, [
    ['B4', anchors],
    ['B5', waitingCards],
    ['B11', tabOrder],
    ['B12', contrast],
    ['B19', focusRing],
    ['B20', targets],
    ['B21', grayscale],
    ['B22', noPlaceholders],
    ['B23', sectionOrder],
  ]);
}
