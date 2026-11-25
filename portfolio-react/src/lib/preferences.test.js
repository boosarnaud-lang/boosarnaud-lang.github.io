import { describe, it, expect, vi } from 'vitest';
import { setMedia } from '../../test/media.js';
import {
  bootDocument,
  mediaMatches,
  readPref,
  resolveLang,
  resolveReduced,
  writePref,
} from './preferences.js';

const MQ_REDUCE = '(prefers-reduced-motion: reduce)';

function securityError() {
  return new DOMException('The operation is insecure.', 'SecurityError');
}

function storageFrom(values) {
  return {
    getItem: (name) => (name in values ? values[name] : null),
    setItem: vi.fn(),
  };
}

function winWithThrowingStorageGetter(extra = {}) {
  return Object.defineProperty({ ...extra }, 'localStorage', {
    get() {
      throw securityError();
    },
  });
}

function bootWin({ language = 'en-US', storage = storageFrom({}) } = {}) {
  return {
    document,
    navigator: { language },
    localStorage: storage,
    matchMedia: window.matchMedia,
  };
}

describe('readPref', () => {
  it('returns a whitelisted stored value', () => {
    localStorage.setItem('lang', 'fr');
    expect(readPref(window, 'lang')).toBe('fr');
  });

  it.each([
    ['lang', 'fr'],
    ['lang', 'en'],
    ['theme', 'light'],
    ['theme', 'dark'],
    ['motion', 'on'],
    ['motion', 'off'],
  ])('accepts every whitelisted value: %s %s', (name, value) => {
    localStorage.setItem(name, value);
    expect(readPref(window, name)).toBe(value);
  });

  it('returns null for a value outside the whitelist', () => {
    localStorage.setItem('theme', 'blue');
    expect(readPref(window, 'theme')).toBeNull();
  });

  it('returns null when getItem throws', () => {
    const win = {
      localStorage: {
        getItem() {
          throw securityError();
        },
      },
    };
    expect(readPref(win, 'lang')).toBeNull();
  });

  it('returns null when the localStorage getter throws', () => {
    expect(readPref(winWithThrowingStorageGetter(), 'lang')).toBeNull();
  });
});

describe('writePref', () => {
  it('stores and returns true', () => {
    expect(writePref(window, 'theme', 'dark')).toBe(true);
    expect(localStorage.getItem('theme')).toBe('dark');
  });

  it('returns false without throwing when setItem throws', () => {
    const win = {
      localStorage: {
        setItem() {
          throw securityError();
        },
      },
    };
    expect(writePref(win, 'theme', 'dark')).toBe(false);
  });
});

describe('mediaMatches', () => {
  it('returns true when the query matches', () => {
    setMedia({ reduce: true });
    expect(mediaMatches(window, MQ_REDUCE)).toBe(true);
  });

  it('returns false when the query does not match', () => {
    expect(mediaMatches(window, MQ_REDUCE)).toBe(false);
  });

  it('returns false when matchMedia is missing', () => {
    expect(mediaMatches({}, MQ_REDUCE)).toBe(false);
  });
});

describe('resolveLang', () => {
  it('stored value wins over navigator', () => {
    expect(resolveLang('fr', 'en-US')).toBe('fr');
  });

  it('fr-CH resolves to fr', () => {
    expect(resolveLang(null, 'fr-CH')).toBe('fr');
  });

  it('FR in upper case resolves to fr', () => {
    expect(resolveLang(null, 'FR')).toBe('fr');
  });

  it('en-FR resolves to en', () => {
    expect(resolveLang(null, 'en-FR')).toBe('en');
  });

  it('fy-NL resolves to en', () => {
    expect(resolveLang(null, 'fy-NL')).toBe('en');
  });

  it('missing navigator language resolves to en', () => {
    expect(resolveLang(null, undefined)).toBe('en');
  });
});

describe('resolveReduced', () => {
  it('system reduce wins over stored on', () => {
    expect(resolveReduced('on', true)).toBe(true);
  });

  it('stored off reduces without system reduce', () => {
    expect(resolveReduced('off', false)).toBe(true);
  });

  it('stored on keeps motion without system reduce', () => {
    expect(resolveReduced('on', false)).toBe(false);
  });

  it('no choice follows a reducing system', () => {
    expect(resolveReduced(null, true)).toBe(true);
  });

  it('no choice keeps motion on a non-reducing system', () => {
    expect(resolveReduced(null, false)).toBe(false);
  });
});

describe('bootDocument', () => {
  it('sets lang from navigator when nothing stored', () => {
    bootDocument(bootWin({ language: 'fr-FR' }));
    expect(document.documentElement.lang).toBe('fr');
  });

  it('stored lang wins over the browser language', () => {
    bootDocument(bootWin({ language: 'fr-FR', storage: storageFrom({ lang: 'en' }) }));
    expect(document.documentElement.lang).toBe('en');
  });

  it('sets rm when the stored motion is off', () => {
    bootDocument(bootWin({ storage: storageFrom({ motion: 'off' }) }));
    expect(document.documentElement).toHaveClass('rm', { exact: true });
  });

  it('sets data-theme for a valid stored theme', () => {
    bootDocument(bootWin({ storage: storageFrom({ theme: 'dark' }) }));
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
  });

  it('sets no data-theme for an invalid stored theme', () => {
    bootDocument(bootWin({ storage: storageFrom({ theme: 'sepia' }) }));
    expect(document.documentElement).not.toHaveAttribute('data-theme');
  });

  it('sets rm when the system reduces motion', () => {
    setMedia({ reduce: true });
    bootDocument(bootWin());
    expect(document.documentElement).toHaveClass('rm', { exact: true });
  });

  it('still sets lang when storage throws', () => {
    const win = winWithThrowingStorageGetter({
      document,
      navigator: { language: 'fr-FR' },
      matchMedia: window.matchMedia,
    });
    bootDocument(win);
    expect(document.documentElement.lang).toBe('fr');
  });

  it('writes nothing to storage', () => {
    const storage = storageFrom({ lang: 'fr', theme: 'dark', motion: 'off' });
    bootDocument(bootWin({ storage }));
    expect(storage.setItem).not.toHaveBeenCalled();
  });
});
