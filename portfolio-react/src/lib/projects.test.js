import { describe, it, expect } from 'vitest';
import { compareProjects, countByType, showFilter, matchesType } from './projects.js';

const project = (id, year, { featured = false, type = 'personal' } = {}) => ({ id, type, featured, year });
const sortedIds = (projects) => [...projects].sort(compareProjects).map((p) => p.id);

describe('compareProjects', () => {
  it('featured first', () => {
    expect(sortedIds([project('a', 2024), project('f', 2010, { featured: true })])).toEqual(['f', 'a']);
  });

  it('newer year first', () => {
    expect(sortedIds([project('o', 2019), project('n', 2024)])).toEqual(['n', 'o']);
  });

  it('null year after any year', () => {
    expect(sortedIds([project('x', null), project('y', 2019)])).toEqual(['y', 'x']);
  });

  it('equal years keep file order', () => {
    expect(sortedIds([project('a', 2020), project('b', 2020)])).toEqual(['a', 'b']);
  });

  it('two null years keep file order', () => {
    expect(sortedIds([project('a', null), project('b', null)])).toEqual(['a', 'b']);
  });
});

describe('countByType', () => {
  it('counts all, personal and freelance', () => {
    const projects = [
      project('p1', 2024),
      project('p2', 2020),
      project('f1', 2022, { type: 'freelance' }),
    ];
    expect(countByType(projects)).toEqual({ all: 3, personal: 2, freelance: 1 });
  });
});

describe('showFilter', () => {
  it('true with both types', () => {
    expect(showFilter({ all: 3, personal: 2, freelance: 1 })).toBe(true);
  });

  it('false with one type', () => {
    expect([
      showFilter({ all: 1, personal: 1, freelance: 0 }),
      showFilter({ all: 1, personal: 0, freelance: 1 }),
    ]).toEqual([false, false]);
  });
});

describe('matchesType', () => {
  it('all matches every type', () => {
    expect([
      matchesType(project('p', 2024), 'all'),
      matchesType(project('f', 2024, { type: 'freelance' }), 'all'),
    ]).toEqual([true, true]);
  });

  it('a type matches only its projects', () => {
    expect([
      matchesType(project('p', 2024), 'personal'),
      matchesType(project('f', 2024, { type: 'freelance' }), 'personal'),
    ]).toEqual([true, false]);
  });
});
