import { yearsSince } from './career.js';
import { format, plural } from './i18n.js';
import { getExperience, getSkills, personal } from '../data/portfolio.js';
import { translations } from '../data/translations.js';

export const localize = (value, lang) =>
  value !== null && typeof value === 'object' ? value[lang] : value;

// Rule D1: an absent figure is dropped, never replaced by a placeholder.
export const presentMetrics = (defs, lang) =>
  defs.filter(({ value }) => value != null).map(({ key, value }) => ({ key, value: localize(value, lang) }));

const isReverseEngineering = ([skill]) => skill === 'Rétro-ingénierie' || skill === 'Reverse Engineering';
export const isDirector = ({ title }) => title === 'Directeur' || title === 'Director';

export function heroFigures(lang, now = new Date()) {
  const n = yearsSince(personal.careerStart, now);
  const reverse = getSkills(lang).other_skills.rows.find(isReverseEngineering);
  const director = getExperience(lang).find(isDirector);
  return [
    { key: 'years', value: format(plural(lang, n, translations[lang].tools.years), { n }) },
    reverse && { key: 'reverseEngineering', value: reverse[2] },
    director && { key: 'director', value: `${director.startDate.getFullYear()}–${director.endDate.getFullYear()}` },
  ].filter(Boolean);
}
