import { describe, it, expect } from 'vitest';
import { buildFacts } from './facts.js';
import { translations } from '../data/translations.js';

const ORDER = ['married', 'dog', 'chocolate', 'nightOwl', 'gamer', 'sports', 'music', 'books'];
const COMPUTED = ['married', 'dog'];

const factText = (lang, key, now) => buildFacts(translations[lang], lang, now).find((fact) => fact.key === key).text;

describe('buildFacts', () => {
  it('eight facts in the current order with labels, without editor', () => {
    const { about } = translations.fr;
    const expected = ORDER.map((key) => ({
      key,
      label: about.factLabels[key],
      text: COMPUTED.includes(key) ? expect.stringContaining(`${about.facts[key]} (`) : about.facts[key],
    }));
    const facts = buildFacts(translations.fr, 'fr', new Date(2026, 10, 18));
    expect(facts).toEqual(expected);
    expect(facts.every(({ label }) => typeof label === 'string' && label.length > 0)).toBe(true);
  });

  it('dog age in months below one year, localised', () => {
    expect(factText('fr', 'dog', new Date(2026, 2, 1))).toBe('Golden Retriever (9 mois)');
  });

  it('dog age in whole years', () => {
    expect(factText('en', 'dog', new Date(2026, 5, 1))).toBe('Golden Retriever (1y old)');
  });

  it('dog age in years and months, localised', () => {
    expect(factText('fr', 'dog', new Date(2026, 10, 18))).toBe('Golden Retriever (1 an et 5 mois)');
  });

  it('marriage years stay the same the day before the anniversary', () => {
    expect(factText('fr', 'married', new Date(2027, 1, 11))).toBe('Marié depuis fév. 2022 (4+ ans)');
  });

  it('marriage years increase on the anniversary', () => {
    expect(factText('fr', 'married', new Date(2027, 1, 12))).toBe('Marié depuis fév. 2022 (5+ ans)');
  });

  it('marriage years stay the same in a month before the anniversary month', () => {
    expect(factText('fr', 'married', new Date(2027, 0, 20))).toBe('Marié depuis fév. 2022 (4+ ans)');
  });

  it('marriage years count early days of a month after the anniversary month', () => {
    expect(factText('fr', 'married', new Date(2026, 10, 5))).toBe('Marié depuis fév. 2022 (4+ ans)');
  });
});
