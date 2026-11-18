import { getSkills } from '../data/portfolio.js';

// Codes and data values only: Toolbox.jsx applies the wording, and the level column is never read.
export function buildToolbox(lang) {
  const skills = getSkills(lang);
  return {
    cards: [
      { id: 'languages', items: skills.languages.rows.map(([name, , years]) => ({ name, years: Number(years) })) },
      {
        id: 'tools',
        items: skills.frameworks_tools.rows.map(([name, , dailyUse]) => ({
          name,
          frequency: dailyUse === 'true' || dailyUse === 'oui' ? 'daily' : 'occasional',
        })),
      },
      { id: 'practices', items: skills.other_skills.rows.map(([name, , experience]) => ({ name, experience })) },
    ],
    spoken: skills.spoken_languages.rows.map(([name, , details]) => ({ name, details })),
  };
}
