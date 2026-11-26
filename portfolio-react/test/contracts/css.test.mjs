// @vitest-environment node
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { parseDeclarations, parseRules, splitTopLevel, stripComments } from '../css.js';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const INDEX = 'src/index.css';
const APP = 'src/App.css';
const HEADER = 'src/components/Header.css';
const HERO = 'src/sections/Hero.css';
const STAGE = 'src/sections/IdentificationStage.css';
const BENTO = 'src/sections/ExpertiseBento.css';
const PROJECTS = 'src/sections/Projects.css';
const HALO_SELECTORS = { [BENTO]: '.tile::before', [PROJECTS]: '.pjc::before' };
const SHEETS = [
  INDEX,
  APP,
  HEADER,
  HERO,
  STAGE,
  'src/sections/SourceToUse.css',
  BENTO,
  'src/sections/Timeline.css',
  'src/sections/Toolbox.css',
  PROJECTS,
  'src/sections/About.css',
  'src/sections/Contact.css',
];
const WAITING_STATES = new Set([STAGE, 'src/sections/SourceToUse.css', 'src/sections/Timeline.css']);
const ANIMATABLE = new Set([
  'transform',
  'opacity',
  'background-position',
  'stroke-dashoffset',
  'border-color',
  'box-shadow',
  'background-color',
  'color',
]);
const WHITE_HIGHLIGHTS = ['rgb(255 255 255 / .18)', 'rgb(255 255 255 / .75)'];
const COLOUR_LITERAL = /(?<!url\(\s*['"]?)#[0-9a-f]{3,8}(?![\w-])|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(/i;
const REDUCED_MOTION = /^@media\s*\(\s*prefers-reduced-motion\s*:\s*reduce\s*\)$/i;
const HOVER_MEDIA = /^@media\b.*\(\s*hover\s*:\s*hover\s*\)/i;
const RM_CLASS = /(^|[\s>+~(])\.rm(?![\w-])/g;
const FOCUS = /:focus(?:-visible)?(?![\w-])/;
const EASING = /^(?:ease|ease-in|ease-out|ease-in-out|linear|step-start|step-end)$/;
const TRANSITION_NOISE = /^(?:-?[\d.]+m?s|allow-discrete|normal|!important|(?:cubic-bezier|steps|linear|var)\(.*\))$/;
const GLOBAL_RM_RULES = [
  '.rm *, .rm *::before, .rm *::after { animation: none !important; transition-duration: 1ms !important; transition-delay: 0s !important }',
  '.rm [data-reveal] { opacity: 1 !important; transform: none !important }',
];

function listFiles(extension) {
  return readdirSync(join(ROOT, 'src'), { recursive: true })
    .filter((file) => file.endsWith(extension))
    .map((file) => `src/${file.split(sep).join('/')}`)
    .sort();
}

const cssFiles = [...SHEETS, ...listFiles('.css').filter((file) => !SHEETS.includes(file))];
const jsxFiles = listFiles('.jsx');

function squash(text) {
  return text.replace(/\s+/g, ' ').trim();
}

function normalizeValue(value) {
  return squash(value)
    .replace(/\s*!\s*important$/i, ' !important')
    .replace(/(^|[\s(,/])0\.(\d)/g, '$1.$2');
}

function normalizeSelector(selector) {
  return splitTopLevel(selector, ',').map(squash).join(', ');
}

function sheetLoader(path) {
  let sheet;
  return () => {
    if (!sheet) {
      const css = readFileSync(join(ROOT, path), 'utf8');
      const rules = parseRules(css).map((rule) => ({
        ...rule,
        selector: normalizeSelector(rule.selector),
        declarations: parseDeclarations(rule.body).map(({ property, value }) => ({
          property,
          value: normalizeValue(value),
        })),
      }));
      sheet = { text: stripComments(css), rules };
    }
    return sheet;
  };
}

function signature(rule) {
  const body = rule.declarations.map(({ property, value }) => `${property}: ${value}`).join('; ');
  return `${rule.selector} { ${body} }`;
}

function valueOf(rule, property) {
  return rule.declarations.find((declaration) => declaration.property === property)?.value;
}

function rulesWithSelector(sheet, selector) {
  return sheet.rules.filter((rule) => rule.selector === selector);
}

function offending(sheet, test) {
  return sheet.rules.flatMap((rule) =>
    rule.declarations
      .filter((declaration) => test(declaration, rule))
      .map(({ property, value }) => `${rule.selector} { ${property}: ${value} }`),
  );
}

function withoutImportant(value) {
  return value.replace(/ !important$/, '');
}

function transitionedProperties(value) {
  const bare = withoutImportant(value);
  if (bare === 'none') return [];
  return splitTopLevel(bare, ',').flatMap((segment) => {
    const names = splitTopLevel(segment, ' ').filter((token) => !TRANSITION_NOISE.test(token) && !EASING.test(token));
    return names.length === 0 ? ['all'] : names;
  });
}

function notAnimatable(declaration, rule) {
  if (rule.atRules.some((atRule) => /^@(-\w+-)?keyframes\b/i.test(atRule))) {
    return !ANIMATABLE.has(declaration.property);
  }
  if (declaration.property === 'transition') {
    return transitionedProperties(declaration.value).some((name) => !ANIMATABLE.has(name));
  }
  if (declaration.property === 'transition-property') {
    return splitTopLevel(withoutImportant(declaration.value), ',').some((name) => name !== 'none' && !ANIMATABLE.has(name));
  }
  return false;
}

function removesOutline({ property, value }) {
  const bare = withoutImportant(value);
  if (property === 'outline' || property === 'outline-style') return bare === 'none' || /^0(px)?$/.test(bare);
  if (property === 'outline-width') return /^0(px)?$/.test(bare);
  return false;
}

describe('CSS contract', () => {
  describe.each(cssFiles)('%s', (path) => {
    const load = sheetLoader(path);

    it('exists', () => {
      expect(existsSync(join(ROOT, path))).toBe(true);
    });

    it('parses into at least one rule', () => {
      expect(load().rules.length).toBeGreaterThan(0);
    });

    if (path !== INDEX) {
      it('no colour literal outside index.css', () => {
        const literals = offending(load(), ({ value }) => {
          const rest = WHITE_HIGHLIGHTS.reduce((text, white) => text.replaceAll(white, ''), value);
          return COLOUR_LITERAL.test(rest);
        });
        expect(literals).toEqual([]);
      });
    }

    it('no smooth scrolling anywhere', () => {
      const scrolling = offending(
        load(),
        ({ property }) => property.startsWith('scroll-snap') || property === 'scroll-behavior',
      );
      expect(scrolling).toEqual([]);
    });

    if (path === APP) {
      it('App.css has no rule on section', () => {
        const sectionRules = load().rules.filter((rule) => splitTopLevel(rule.selector, ',').includes('section'));
        expect(sectionRules.map(signature)).toEqual([]);
      });
    }

    if (path === INDEX) {
      it('index.css starts with the layer order', () => {
        const start = squash(load().text).replace(/\s*,\s*/g, ', ').replace(/\s*;/, ';');
        expect(start.startsWith('@layer reset, tokens, base, layout, components, motion;')).toBe(true);
      });
    }

    if (WAITING_STATES.has(path)) {
      it('waiting states declare no opacity', () => {
        const opacities = offending(
          load(),
          ({ property }, rule) => property === 'opacity' && rule.selector.includes(':not(.on)'),
        );
        expect(opacities).toEqual([]);
      });
    }

    it('every .rm rule has its media twin', () => {
      const { rules } = load();
      const isReduced = (rule) => rule.atRules.some((atRule) => REDUCED_MOTION.test(atRule));
      const rmRules = rules.filter((rule) => !isReduced(rule) && new RegExp(RM_CLASS.source).test(rule.selector));
      const twins = new Set(rules.filter(isReduced).map(signature));
      if (path === INDEX) {
        expect(rmRules.map(signature)).toEqual(expect.arrayContaining(GLOBAL_RM_RULES));
      }
      const missing = rmRules
        .map((rule) => signature({ ...rule, selector: rule.selector.replace(RM_CLASS, '$1:root') }))
        .filter((twin) => !twins.has(twin));
      expect(missing).toEqual([]);
    });

    it('hover movement is inside hover media', () => {
      const moving = offending(
        load(),
        ({ property }, rule) =>
          (property === 'transform' || property === 'translate') &&
          rule.selector.includes(':hover') &&
          !rule.atRules.some((atRule) => HOVER_MEDIA.test(atRule)),
      );
      expect(moving).toEqual([]);
    });

    it('hover pause is inside hover media', () => {
      const pausing = offending(
        load(),
        ({ property }, rule) =>
          property === 'animation-play-state' &&
          rule.selector.includes(':hover') &&
          !rule.atRules.some((atRule) => HOVER_MEDIA.test(atRule)),
      );
      expect(pausing).toEqual([]);
    });

    if (path === HEADER) {
      it('the progress bar is 2px high', () => {
        const heights = rulesWithSelector(load(), '.progress').map((rule) => valueOf(rule, 'height'));
        expect(heights).toContain('2px');
      });
    }

    it('focus ring is 2px solid accent and never removed', () => {
      const sheet = load();
      if (path === INDEX) {
        const rings = sheet.rules.filter(
          (rule) =>
            splitTopLevel(rule.selector, ',').includes(':focus-visible') &&
            valueOf(rule, 'outline') === '2px solid var(--accent)',
        );
        expect(rings.length).toBeGreaterThan(0);
      }
      const removed = offending(sheet, (declaration, rule) => FOCUS.test(rule.selector) && removesOutline(declaration));
      expect(removed).toEqual([]);
    });

    if (path === INDEX) {
      it('active segmented option has an inset line', () => {
        const shadows = rulesWithSelector(load(), '.seg label:has(input:checked)').map(
          (rule) => valueOf(rule, 'box-shadow') ?? '',
        );
        expect(shadows.some((shadow) => shadow.includes('inset 0 0 0 1px var(--line)'))).toBe(true);
      });
    }

    it('transitions and keyframes animate only the section 6 properties', () => {
      expect(offending(load(), notAnimatable)).toEqual([]);
    });

    if (path === INDEX) {
      it('index.css defines the track length token', () => {
        const values = rulesWithSelector(load(), ':root').map((rule) => valueOf(rule, '--pin-len'));
        expect(values).toContain('3.2');
      });
    }

    if (path === STAGE) {
      it('the track height reads --pin-len and unpins to auto', () => {
        const sheet = load();
        expect(rulesWithSelector(sheet, '.pin').map((rule) => valueOf(rule, 'height'))).toContain(
          'calc(var(--pin-len) * 100svh)',
        );
        expect(rulesWithSelector(sheet, '.pin.static').map((rule) => valueOf(rule, 'height'))).toContain('auto');
        const idHeights = offending(
          sheet,
          ({ property }, rule) => property === 'height' && rule.selector.includes('#identification'),
        );
        expect(idHeights).toEqual([]);
      });
    }

    if (path === HERO) {
      it('the result fade uses the motion tokens', () => {
        const sheet = load();
        const animations = rulesWithSelector(sheet, '.res.is-swap').map((rule) =>
          splitTopLevel(valueOf(rule, 'animation') ?? '', ' '),
        );
        expect(animations).toContainEqual(expect.arrayContaining(['swap', 'var(--d-reveal)', 'var(--ease-out)']));
        const step = (selector) =>
          Object.fromEntries(
            sheet.rules
              .filter((rule) => rule.selector === selector && rule.atRules.some((atRule) => squash(atRule) === '@keyframes swap'))
              .flatMap((rule) => rule.declarations.map(({ property, value }) => [property, value])),
          );
        expect(step('from')).toMatchObject({ opacity: '.3', transform: 'translateY(6px)' });
        expect(step('to')).toMatchObject({ opacity: '1', transform: 'none' });
      });

      it('the widget message turns --ko while the field is invalid', () => {
        const colours = rulesWithSelector(load(), '.idw:has(#idv[aria-invalid="true"]) .idw__msg').map((rule) =>
          valueOf(rule, 'color'),
        );
        expect(colours).toContain('var(--ko)');
      });
    }

    if (path in HALO_SELECTORS) {
      it('the pointer halo reads the pointer position', () => {
        const backgrounds = rulesWithSelector(load(), HALO_SELECTORS[path]).map((rule) => valueOf(rule, 'background') ?? '');
        expect(backgrounds.some((value) => value.includes('var(--mx') && value.includes('var(--my'))).toBe(true);
      });
    }

    if (path === PROJECTS) {
      it('the project-card halo is hidden under reduced motion', () => {
        const opacities = rulesWithSelector(load(), '.rm .pjc::before').map((rule) => valueOf(rule, 'opacity'));
        expect(opacities).toContain('0');
      });
    }
  });

  describe.each(jsxFiles)('%s', (path) => {
    it('no smooth scrolling anywhere', () => {
      const source = readFileSync(join(ROOT, path), 'utf8');
      expect(source).not.toMatch(/behavior\s*:\s*['"]smooth['"]/);
    });
  });
});
