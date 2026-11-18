// Inlined into index.html by vite/inline-boot.js: keep this module free of imports.
export const PREF_VALUES = { lang: ['fr', 'en'], theme: ['light', 'dark'], motion: ['on', 'off'] };
export const MQ_DARK = '(prefers-color-scheme: dark)';
export const MQ_REDUCE = '(prefers-reduced-motion: reduce)';

export function readPref(win, name) {
  try {
    const value = win.localStorage.getItem(name);
    return PREF_VALUES[name].includes(value) ? value : null;
  } catch {
    return null;
  }
}

export function writePref(win, name, value) {
  try {
    win.localStorage.setItem(name, value);
    return true;
  } catch {
    return false;
  }
}

export function mediaMatches(win, query) {
  return typeof win.matchMedia === 'function' && win.matchMedia(query).matches;
}

export function resolveLang(stored, navigatorLanguage) {
  if (stored) return stored;
  return /^fr/i.test(navigatorLanguage) ? 'fr' : 'en';
}

export function resolveReduced(stored, systemReduce) {
  return systemReduce || stored === 'off';
}

export function bootDocument(win) {
  const root = win.document.documentElement;
  root.lang = resolveLang(readPref(win, 'lang'), win.navigator.language);
  const theme = readPref(win, 'theme');
  if (theme) root.dataset.theme = theme;
  root.classList.toggle('rm', resolveReduced(readPref(win, 'motion'), mediaMatches(win, MQ_REDUCE)));
}
