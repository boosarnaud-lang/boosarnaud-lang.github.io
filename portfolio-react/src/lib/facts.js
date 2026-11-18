const DOG_BIRTH = new Date(2025, 5, 17);
const MARRIAGE_DATE = new Date(2022, 1, 12);
const ORDER = ['married', 'dog', 'chocolate', 'nightOwl', 'gamer', 'sports', 'music', 'books', 'editor'];

// Replaces placeholders here rather than through i18n.js, which this module does not depend on.
function suffix(templates, count, values) {
  const template = count === 1 ? templates.one : templates.other;
  return template.replace(/\{(\w+)\}/g, (_, name) => values[name]);
}

function dogAge(templates, now) {
  const months = (now.getFullYear() - DOG_BIRTH.getFullYear()) * 12 + (now.getMonth() - DOG_BIRTH.getMonth());
  if (months < 12) return suffix(templates.dogMonths, months, { n: months });
  const y = Math.floor(months / 12);
  const m = months % 12;
  return m > 0 ? suffix(templates.dogYearsMonths, y, { y, m }) : suffix(templates.dogYears, y, { y });
}

function marriageDuration(templates, now) {
  const monthDiff = now.getMonth() - MARRIAGE_DATE.getMonth();
  const beforeAnniversary = monthDiff < 0 || (monthDiff === 0 && now.getDate() < MARRIAGE_DATE.getDate());
  const years = now.getFullYear() - MARRIAGE_DATE.getFullYear() - (beforeAnniversary ? 1 : 0);
  return suffix(templates.married, years, { n: years });
}

export function buildFacts(t, lang, now) {
  const { facts, factLabels, factSuffix } = t.about;
  const suffixes = { married: marriageDuration(factSuffix, now), dog: dogAge(factSuffix, now) };
  return ORDER.map((key) => ({
    key,
    label: factLabels[key],
    text: suffixes[key] ? `${facts[key]} (${suffixes[key]})` : facts[key],
  }));
}
