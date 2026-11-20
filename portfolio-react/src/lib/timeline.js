import { isDirector, localize } from './content.js';
import { format } from './i18n.js';
import { getEducation, getExperience, personal } from '../data/portfolio.js';
import { translations } from '../data/translations.js';

/**
 * @typedef {object} TimelineCard
 * @property {Date} start         sort key only, never rendered
 * @property {string} when        date column, as displayed
 * @property {string} title       `<h3>` text
 * @property {string|null} text   paragraph; `null` → no `<p>`
 * @property {boolean} current    true → `t.timeline.current` under the date
 * @property {boolean} parallel   true → `t.timeline.parallel` pill
 */

/** @returns {TimelineCard[]} */
export function buildTimeline(lang) {
  const cards = [
    {
      start: new Date(personal.companyGroupSince, 0),
      when: `${personal.companyGroupSince} —`,
      title: format(translations[lang].timeline.groupJoin, { group: personal.companyGroup }),
      text: localize(personal.groupChange, lang),
      current: false,
      parallel: false,
    },
    ...getExperience(lang).map((entry) => ({
      start: entry.startDate,
      when: entry.period,
      title: `${entry.title} — ${entry.company}`,
      text: entry.details.join(' · '),
      current: entry.current,
      parallel: isDirector(entry),
    })),
    ...getEducation(lang).map((entry) => ({
      start: new Date(Number.parseInt(entry.period, 10), 0),
      when: entry.period,
      title: entry.degree,
      text: entry.school,
      current: false,
      parallel: false,
    })),
  ];
  return cards.sort((a, b) => b.start - a.start);
}
