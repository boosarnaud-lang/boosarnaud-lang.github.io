import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const PLACEHOLDER = '<!--inline-boot-->';

export function bootScript(source) {
  if (/^\s*import\s/m.test(source)) {
    throw new Error('src/lib/preferences.js must stay free of imports to be inlined');
  }
  if (/<\/script|<!--/i.test(source)) {
    throw new Error('src/lib/preferences.js must stay free of </script and <!-- to be inlined');
  }
  return `(function () {\n${source.replace(/^export /gm, '')}\nbootDocument(window);\n})();`;
}

export function injectBoot(html, source) {
  if (html.split(PLACEHOLDER).length !== 2) {
    throw new Error(`index.html must contain ${PLACEHOLDER} exactly once`);
  }
  const script = `<script>${bootScript(source)}</script>`;
  return html.replace(PLACEHOLDER, () => script);
}

export default function inlineBoot() {
  let sourcePath = '';
  return {
    name: 'inline-boot',
    configResolved(config) {
      sourcePath = resolve(config.root, 'src/lib/preferences.js');
    },
    transformIndexHtml(html) {
      return injectBoot(html, readFileSync(sourcePath, 'utf8'));
    },
  };
}
