import { afterEach, describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import { renderWithProviders } from '../../test/render.jsx';
import { heroFigures } from '../lib/content.js';
import { buildTimeline } from '../lib/timeline.js';
import { translations } from '../data/translations.js';
import Timeline from './Timeline.jsx';

const t = translations.fr;

afterEach(() => {
  vi.useRealTimers();
});

function renderFr() {
  document.documentElement.lang = 'fr';
  return renderWithProviders(<Timeline />);
}

function card(title) {
  return screen.getByRole('heading', { level: 3, name: title }).closest('li');
}

describe('Timeline', () => {
  it('renders six cards in reverse chronological order', () => {
    const { container } = renderFr();

    const cards = buildTimeline('fr');
    const items = [...container.querySelectorAll('ol > li.card')];
    expect(items).toHaveLength(6);
    expect(items.map((li) => li.querySelector('h3').textContent)).toEqual(cards.map((c) => c.title));
    expect(items.every((li) => li.hasAttribute('data-on'))).toBe(true);
    const pills = screen.getAllByText(t.timeline.parallel);
    expect(pills).toHaveLength(1);
    expect(card(cards.find((c) => c.parallel).title)).toContainElement(pills[0]);
  });

  it('title interpolates the hero years', () => {
    const now = new Date(2026, 10, 17);
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(now);
    renderFr();

    const heading = screen.getByRole('heading', { level: 2 });
    expect(heading).toHaveTextContent('14 ans dans la même donnée, à tous les étages.');
    const years = heroFigures('fr', now).find((f) => f.key === 'years').value;
    expect(heading.textContent.startsWith(`${years} `)).toBe(true);
  });

  it('2023 card without text renders date and title only', () => {
    renderFr();

    const group = card('Catdata rejoint le groupe TecAlliance');
    const paragraphs = [...group.querySelectorAll('p')];
    expect(paragraphs).toHaveLength(1);
    expect(paragraphs[0]).toHaveClass('tl__when');
    expect(paragraphs[0]).toHaveTextContent('2023 —');
    expect(group.querySelector('.par')).toBeNull();
  });

  it('each card shows its text, and only a current card its current mention', () => {
    const { container } = renderFr();

    const items = [...container.querySelectorAll('ol > li.card')];
    expect(
      items.map((li) => ({
        text: li.querySelector('div > p')?.textContent ?? null,
        now: li.querySelector('.tl__when .now')?.textContent ?? null,
      })),
    ).toEqual(buildTimeline('fr').map((c) => ({ text: c.text, now: c.current ? t.timeline.current : null })));
  });
});
