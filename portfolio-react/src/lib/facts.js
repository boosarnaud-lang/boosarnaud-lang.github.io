import { format, plural } from './i18n.js';

const DOG_BIRTH = new Date(2025, 5, 17);
const MARRIAGE_DATE = new Date(2022, 1, 12);
const ORDER = ['married', 'dog', 'chocolate', 'nightOwl', 'gamer', 'sports', 'music', 'books', 'editor'];

function dogAge(templates, lang, now) {
  const months = (now.getFullYear() - DOG_BIRTH.getFullYear()) * 12 + (now.getMonth() - DOG_BIRTH.getMonth());
  if (months < 12) return format(plural(lang, months, templates.dogMonths), { n: months });
  const y = Math.floor(months / 12);
  const m = months % 12;
  return m > 0
    ? format(plural(lang, y, templates.dogYearsMonths), { y, m })
    : format(plural(lang, y, templates.dogYears), { y });
}

function marriageDuration(templates, lang, now) {
  const monthDiff = now.getMonth() - MARRIAGE_DATE.getMonth();
  const beforeAnniversary = monthDiff < 0 || (monthDiff === 0 && now.getDate() < MARRIAGE_DATE.getDate());
  const years = now.getFullYear() - MARRIAGE_DATE.getFullYear() - (beforeAnniversary ? 1 : 0);
  return format(plural(lang, years, templates.married), { n: years });
}

export function buildFacts(t, lang, now) {
  const { facts, factLabels, factSuffix } = t.about;
  const suffixes = { married: marriageDuration(factSuffix, lang, now), dog: dogAge(factSuffix, lang, now) };
  return ORDER.map((key) => ({
    key,
    label: factLabels[key],
    text: suffixes[key] ? `${facts[key]} (${suffixes[key]})` : facts[key],
  }));
}
