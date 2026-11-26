// @vitest-environment node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import inlineBoot, { bootScript, injectBoot } from './inline-boot.js';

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

  it('throws when the source closes the script element', () => {
    expect(() => bootScript(`${SMALL_SOURCE}\n// </SCRIPT>`)).toThrow('free of </script and <!--');
    expect(() => bootScript(`${SMALL_SOURCE}\n// <!-- x`)).toThrow('free of </script and <!--');
  });
});

describe('injectBoot', () => {
  it('replaces the placeholder once', () => {
    const html = `<head><meta charset="UTF-8">${PLACEHOLDER}</head>`;

    expect(injectBoot(html, SMALL_SOURCE)).toBe(
      `<head><meta charset="UTF-8"><script>${bootScript(SMALL_SOURCE)}</script></head>`,
    );
  });

  it('inserts the source verbatim when it holds replacement patterns', () => {
    const source = `export function bootDocument() { return "$' $&"; }`;

    expect(injectBoot(`<head>${PLACEHOLDER}</head>`, source)).toBe(`<head><script>${bootScript(source)}</script></head>`);
  });

  it('throws without placeholder', () => {
    expect(() => injectBoot('<head></head>', SMALL_SOURCE)).toThrow(PLACEHOLDER);
  });
});

describe('bootScript line anchoring', () => {
  it('throws on an indented import', () => {
    expect(() => bootScript(`  import x from 'y';\n${SMALL_SOURCE}`)).toThrow('free of imports');
  });

  it('accepts import and export words that do not start a line', () => {
    const source = `// Never import anything here; no re-export either.\n${SMALL_SOURCE}`;

    expect(bootScript(source)).toBe(
      `(function () {\n// Never import anything here; no re-export either.\nfunction bootDocument() {}\nbootDocument(window);\n})();`,
    );
  });
});

describe('inlineBoot', () => {
  it('injects the project preferences module into index.html', () => {
    const plugin = inlineBoot();
    plugin.configResolved({ root: fileURLToPath(new URL('..', import.meta.url)) });
    const html = `<head>${PLACEHOLDER}</head>`;

    expect([plugin.name, plugin.transformIndexHtml(html)]).toEqual(['inline-boot', injectBoot(html, readPreferences())]);
  });
});
