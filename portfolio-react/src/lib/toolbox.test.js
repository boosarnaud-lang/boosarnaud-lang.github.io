import { describe, it, expect } from 'vitest';
import { buildToolbox } from './toolbox.js';
import { getSkills } from '../data/portfolio.js';

const cardItems = (toolbox, id) => toolbox.cards.find((card) => card.id === id).items;

describe('buildToolbox', () => {
  it('three cards in order: languages, tools, practices', () => {
    expect(buildToolbox('fr').cards.map((card) => card.id)).toEqual(['languages', 'tools', 'practices']);
  });

  it('languages show years and tools show frequency', () => {
    const toolbox = buildToolbox('en');
    const skills = getSkills('en');
    const frequencyOf = (use) => skills.frameworks_tools.rows
      .filter(([, , dailyUse]) => dailyUse === use)
      .map(([name]) => cardItems(toolbox, 'tools').find((item) => item.name === name).frequency);
    const daily = new Set(frequencyOf('true'));
    const occasional = new Set(frequencyOf('false'));
    const shown = [...daily, ...occasional];
    expect({
      languages: cardItems(toolbox, 'languages'),
      dailyCount: daily.size,
      occasionalCount: occasional.size,
      distinct: !daily.has([...occasional][0]),
      rawOrEmpty: shown.some((frequency) => typeof frequency !== 'string' || /^(true|false)?$/.test(frequency)),
    }).toEqual({
      languages: skills.languages.rows.map(([name, , years]) => ({ name, years: Number(years) })),
      dailyCount: 1,
      occasionalCount: 1,
      distinct: true,
      rawOrEmpty: false,
    });
  });

  it('French tools map oui and non to the frequency codes', () => {
    const tools = cardItems(buildToolbox('fr'), 'tools');
    expect([
      tools.find((item) => item.name === 'Docker'),
      tools.find((item) => item.name === 'Symfony'),
    ]).toEqual([
      { name: 'Docker', frequency: 'daily' },
      { name: 'Symfony', frequency: 'occasional' },
    ]);
  });

  it('practices show the experience column', () => {
    expect(cardItems(buildToolbox('en'), 'practices')).toEqual(
      getSkills('en').other_skills.rows.map(([name, , experience]) => ({ name, experience })),
    );
  });

  it('spoken languages show their name and details, not their level', () => {
    expect(buildToolbox('fr').spoken).toEqual([
      { name: 'Français', details: 'langue maternelle' },
      { name: 'Anglais', details: 'professionnel' },
    ]);
  });

  it('never exposes the level column', () => {
    const serialised = ['en', 'fr'].map((lang) => JSON.stringify(buildToolbox(lang))).join(' ');
    expect(serialised.match(/\b(expert|newbie|avancé|fluent)(?![\wé])/gi)).toBeNull();
  });
});
