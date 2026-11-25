import { describe, it, expect, vi, afterEach } from 'vitest';
import { localize, presentMetrics, heroFigures } from './content.js';

const skillsMock = vi.hoisted(() => ({ dropReverseEngineering: false }));

vi.mock('../data/portfolio.js', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    getSkills: (lang) => {
      const skills = actual.getSkills(lang);
      if (!skillsMock.dropReverseEngineering) return skills;
      const rows = skills.other_skills.rows.filter(
        ([skill]) => skill !== 'Rétro-ingénierie' && skill !== 'Reverse Engineering',
      );
      return { ...skills, other_skills: { ...skills.other_skills, rows } };
    },
  };
});

afterEach(() => {
  skillsMock.dropReverseEngineering = false;
});

describe('heroFigures', () => {
  it('returns years, reverse engineering and director period', () => {
    expect(heroFigures('fr', new Date(2026, 10, 17))).toEqual([
      { key: 'years', value: '14 ans' },
      { key: 'reverseEngineering', value: '10 ans' },
      { key: 'director', value: '2017–2022' },
    ]);
  });

  it('finds the English reverse engineering row', () => {
    expect(heroFigures('en', new Date(2026, 10, 17))).toEqual([
      { key: 'years', value: '14 years' },
      { key: 'reverseEngineering', value: '10 years' },
      { key: 'director', value: '2017–2022' },
    ]);
  });

  it('drops a figure whose source row is missing', () => {
    skillsMock.dropReverseEngineering = true;
    expect(heroFigures('fr', new Date(2026, 10, 17))).toEqual([
      { key: 'years', value: '14 ans' },
      { key: 'director', value: '2017–2022' },
    ]);
  });
});

describe('presentMetrics', () => {
  it('keeps supplied values and drops null', () => {
    const defs = [
      { key: 'countries', value: null },
      { key: 'brands', value: '12' },
    ];
    expect(presentMetrics(defs, 'fr')).toEqual([{ key: 'brands', value: '12' }]);
  });

  it('returns an empty list when every value is null', () => {
    const defs = [
      { key: 'sources', value: null },
      { key: 'references', value: null },
      { key: 'updateFrequency', value: null },
    ];
    expect(presentMetrics(defs, 'fr')).toEqual([]);
  });

  it('localises an { fr, en } value', () => {
    const defs = [{ key: 'resolutionRate', value: { fr: '98 %', en: '98%' } }];
    expect(presentMetrics(defs, 'en')).toEqual([{ key: 'resolutionRate', value: '98%' }]);
  });

  it('keeps a zero value', () => {
    expect(presentMetrics([{ key: 'anomaliesAvoided', value: 0 }], 'fr')).toEqual([
      { key: 'anomaliesAvoided', value: 0 },
    ]);
  });
});

describe('localize', () => {
  it('returns a string as is', () => {
    expect(localize('Catdata', 'fr')).toBe('Catdata');
  });

  it('returns the language entry of an { fr, en } value', () => {
    expect(localize({ fr: 'Berline 5 portes', en: '5-door hatchback' }, 'en')).toBe('5-door hatchback');
  });

  it('keeps null', () => {
    expect(localize(null, 'fr')).toBeNull();
  });
});
