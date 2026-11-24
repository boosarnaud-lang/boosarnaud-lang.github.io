import { DESKTOP, frames, freshPage, load, measured, notEstablished, runAll } from './lib/common.mjs';

const langState = (page) =>
  page.evaluate(() => ({
    htmlLang: document.documentElement.lang,
    // The language button shows the target language (design-tokens 9.2), so it names the other one.
    buttonShows: document.querySelector('.top > .tbtn--lang > [aria-hidden="true"]')?.textContent.trim() ?? null,
    stored: localStorage.getItem('lang'),
  }));

const showsLang = (state, lang) => state.htmlLang === lang && state.buttonShows === (lang === 'fr' ? 'EN' : 'FR');

async function language(page, env) {
  const rows = [];
  for (const [locale, expected] of [
    ['fr-FR', 'fr'],
    ['en-US', 'en'],
  ]) {
    const fresh = await freshPage(page, { viewport: DESKTOP, locale });
    if (!fresh) return notEstablished('no browser handle for a locale context');
    try {
      await load(fresh.page, env.base);
      const navigatorLanguage = await fresh.page.evaluate(() => navigator.language);
      if (!navigatorLanguage.toLowerCase().startsWith(expected)) {
        return notEstablished(`locale ${locale} not seen by the page`, { navigatorLanguage });
      }
      const first = await langState(fresh.page);
      await fresh.page.click('.top > .tbtn--lang');
      await frames(fresh.page, 2);
      const other = expected === 'fr' ? 'en' : 'fr';
      const switched = await langState(fresh.page);
      await load(fresh.page, env.base);
      const reloaded = await langState(fresh.page);
      const ok =
        first.stored === null &&
        showsLang(first, expected) &&
        showsLang(switched, other) &&
        switched.stored === other &&
        showsLang(reloaded, other);
      rows.push({ locale, navigatorLanguage, first, switched, reloaded, ok });
    } finally {
      await fresh.context.close();
    }
  }
  return measured(rows.every((row) => row.ok), { rows });
}

const themeState = (page) =>
  page.evaluate(() => ({
    bg: window.__verify.token('--bg'),
    dataTheme: document.documentElement.getAttribute('data-theme'),
    stored: localStorage.getItem('theme'),
    systemDark: matchMedia('(prefers-color-scheme: dark)').matches,
  }));

async function theme(page, env) {
  const fresh = await freshPage(page, { viewport: DESKTOP, colorScheme: 'light' });
  if (!fresh) return notEstablished('no browser handle for a first-visit context');
  const p = fresh.page;
  const scheme = async (colorScheme) => {
    await p.emulateMedia({ colorScheme });
    await frames(p, 2);
    return themeState(p);
  };
  try {
    await load(p, env.base);
    const first = await themeState(p);
    const systemDark = await scheme('dark');
    if (first.systemDark || !systemDark.systemDark) return notEstablished('colour-scheme switch not seen by the page');
    const lightBg = first.bg;
    const darkBg = systemDark.bg;
    // The theme toggle is the second header option button (design-tokens 9.2 order: motion, theme).
    await p.locator('.top > .tbtn--opt').nth(1).click();
    await frames(p, 2);
    const clicked = await themeState(p);
    await load(p, env.base);
    const reloaded = await themeState(p);
    const ignoredLight = await scheme('light');
    const ignoredDark = await scheme('dark');
    const ok =
      lightBg !== darkBg &&
      first.stored === null &&
      first.dataTheme === null &&
      systemDark.stored === null &&
      systemDark.dataTheme === null &&
      clicked.stored === 'light' &&
      clicked.bg === lightBg &&
      reloaded.stored === 'light' &&
      reloaded.bg === lightBg &&
      ignoredLight.bg === lightBg &&
      ignoredDark.bg === lightBg;
    return measured(ok, { first, systemDark, clicked, reloaded, ignoredLight, ignoredDark });
  } finally {
    await fresh.context.close();
  }
}

export default async function preferences(page, _ui) {
  return runAll(page, [
    ['B13', language],
    ['B14', theme],
  ]);
}
