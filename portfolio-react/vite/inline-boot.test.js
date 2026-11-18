// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { bootScript, injectBoot } from './inline-boot.js';

const PLACEHOLDER = '<!--inline-boot-->';
const SMALL_SOURCE = 'export function bootDocument() {}';

function readPreferences() {
  return readFileSync(new URL('../src/lib/preferences.js', import.meta.url), 'utf8');
}

function fakeWindow(language) {
  return {
    document: {
      documentElement: {
        lang: '',
        dataset: {},
        classList: { toggle() {} },
      },
    },
    navigator: { language },
    localStorage: { getItem: () => null },
    matchMedia: () => ({ matches: false }),
  };
}

describe('bootScript', () => {
  it('strips export keywords and wraps the call', () => {
    const script = bootScript(readPreferences());

    expect(script).not.toMatch(/^\s*export\s/m);
    expect(script).toMatch(/\nbootDocument\(window\);\n\}\)\(\);$/);
  });

  it('generated script sets lang when run against a window', () => {
    const win = fakeWindow('fr-FR');

    new Function('window', bootScript(readPreferences()))(win);

    expect(win.document.documentElement.lang).toBe('fr');
  });

  it('throws when the module imports', () => {
    const source = `import x from 'y';\n${SMALL_SOURCE}`;

    expect(() => bootScript(source)).toThrow('free of imports');
  });
});

describe('injectBoot', () => {
  it('replaces the placeholder once', () => {
    const html = `<head><meta charset="UTF-8">${PLACEHOLDER}</head>`;

    expect(injectBoot(html, SMALL_SOURCE)).toBe(
      `<head><meta charset="UTF-8"><script>${bootScript(SMALL_SOURCE)}</script></head>`,
    );
  });

  it('throws without placeholder', () => {
    expect(() => injectBoot('<head></head>', SMALL_SOURCE)).toThrow(PLACEHOLDER);
  });
});
