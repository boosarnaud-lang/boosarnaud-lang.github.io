import { afterEach, describe, expect, it, vi } from 'vitest';
import { screen, within } from '@testing-library/react';
import { renderWithProviders } from '../../test/render.jsx';
import { translations } from '../data/translations.js';
import { buildFacts } from '../lib/facts.js';
import About from './About.jsx';

const NOW = new Date(2026, 10, 23, 12);

afterEach(() => {
  vi.useRealTimers();
});

describe('About', () => {
  it('renders the portrait, eight facts and the topics', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);
    document.documentElement.lang = 'fr';
    const { about } = translations.fr;

    const { container } = renderWithProviders(<About />);

    const portrait = screen.getByRole('img', { name: about.portraitAlt });
    expect(portrait.closest('figure')).not.toBeNull();

    const facts = buildFacts(translations.fr, 'fr', NOW);
    const list = container.querySelector('dl');
    expect(list).not.toBeNull();
    const terms = [...list.querySelectorAll('dt')].map((node) => node.textContent);
    const details = [...list.querySelectorAll('dd')].map((node) => node.textContent);
    expect(terms).toEqual(facts.map(({ label }) => label));
    expect(details).toEqual(facts.map(({ text }) => text));
    expect(terms).toHaveLength(8);

    const topicsLabel = screen.getByText(about.topicsLabel);
    const topicsBlock = topicsLabel.parentElement;
    for (const topic of about.topics) {
      expect(within(topicsBlock).getByText(topic)).toBeInTheDocument();
    }
  });

  it('staggers the facts by their position', () => {
    document.documentElement.lang = 'fr';

    const { container } = renderWithProviders(<About />);

    const facts = [...container.querySelectorAll('.fact')];
    expect(facts).toHaveLength(8);
    expect(facts.map((fact) => fact.style.getPropertyValue('--i'))).toEqual(facts.map((_, i) => String(i)));
  });
});
