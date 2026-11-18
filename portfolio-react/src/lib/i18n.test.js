import { describe, it, expect } from 'vitest';
import { format, plural } from './i18n.js';

describe('format', () => {
  it('replaces known placeholders', () => {
    expect(format('{y}y {m}m old', { y: 1, m: 5 })).toBe('1y 5m old');
  });

  it('keeps unknown placeholders', () => {
    expect(format('{n} ans, {x}', { n: 14 })).toBe('14 ans, {x}');
  });
});

describe('plural', () => {
  it('selects one for 1', () => {
    expect(plural('fr', 1, { one: 'an', other: 'ans' })).toBe('an');
    expect(plural('en', 1, { one: 'year', other: 'years' })).toBe('year');
  });

  it('selects other for 2', () => {
    expect(plural('en', 2, { one: 'year', other: 'years' })).toBe('years');
  });
});
