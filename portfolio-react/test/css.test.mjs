// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { parseRules } from './css.js';

describe('parseRules', () => {
  it('resolves nested rules against the parent selector, children before the parent', () => {
    const css = '.a { color: red; &:hover { color: blue; } .b { margin: 0 } } .x, .y { .z { top: 0 } }';

    expect(parseRules(css)).toEqual([
      { selector: '.a:hover', body: 'color: blue;', atRules: [] },
      { selector: '.a .b', body: 'margin: 0;', atRules: [] },
      { selector: '.a', body: 'color: red;', atRules: [] },
      { selector: '.x .z, .y .z', body: 'top: 0;', atRules: [] },
      { selector: '.x, .y', body: '', atRules: [] },
    ]);
  });

  it('lists an enclosing @layer and ignores a layer statement', () => {
    const css = '@layer reset, components; @layer components { .c { top: 0 } }';

    expect(parseRules(css)).toEqual([{ selector: '.c', body: 'top: 0;', atRules: ['@layer components'] }]);
  });

  it('reports declarations of an @media nested in a style rule under the parent selector', () => {
    const css = '.d { color: red; @media (min-width: 900px) { color: blue; } }';

    expect(parseRules(css)).toEqual([
      { selector: '.d', body: 'color: blue;', atRules: ['@media (min-width: 900px)'] },
      { selector: '.d', body: 'color: red;', atRules: [] },
    ]);
  });

  it('keeps @keyframes steps as their own selectors, outside any style rule', () => {
    const css = '@keyframes beamH { from { transform: translateX(0) } to { transform: translateX(100%) } }';

    expect(parseRules(css)).toEqual([
      { selector: 'from', body: 'transform: translateX(0);', atRules: ['@keyframes beamH'] },
      { selector: 'to', body: 'transform: translateX(100%);', atRules: ['@keyframes beamH'] },
    ]);
  });

  it('does not split on braces or semicolons inside strings', () => {
    const css = `.f::before { content: "{;}"; color: red } .g[data-x='a;b'] { top: 0 }`;

    expect(parseRules(css)).toEqual([
      { selector: '.f::before', body: 'content: "{;}"; color: red;', atRules: [] },
      { selector: `.g[data-x='a;b']`, body: 'top: 0;', atRules: [] },
    ]);
  });

  it('drops comments, including a commented-out rule', () => {
    const css = '/* .h { color: red } */ .i { /* x; } */ top: 1px; }';

    expect(parseRules(css)).toEqual([{ selector: '.i', body: 'top: 1px;', atRules: [] }]);
  });

  it('returns no rule for an empty stylesheet', () => {
    expect(parseRules('')).toEqual([]);
  });
});
