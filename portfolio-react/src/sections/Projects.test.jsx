import { afterEach, describe, expect, it, vi } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from '../../test/render.jsx';
import { useLang } from '../context/LanguageContext.jsx';
import { getProjects } from '../data/portfolio.js';
import Projects from './Projects.jsx';

const fixture = vi.hoisted(() => ({ projects: null }));

vi.mock('../data/portfolio.js', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, getProjects: (lang) => fixture.projects ?? actual.getProjects(lang) };
});

afterEach(() => {
  fixture.projects = null;
});

const project = (id, type, overrides = {}) => ({
  id,
  type,
  name: `Projet ${id}`,
  tagline: null,
  description: `Description ${id}`,
  tech: ['React'],
  image: null,
  links: { site: null, code: null },
  year: null,
  client: null,
  featured: false,
  ...overrides,
});

const twoTypes = () => [project('p1', 'personal'), project('p2', 'personal'), project('f1', 'freelance')];

function renderProjects(projects = null) {
  fixture.projects = projects;
  document.documentElement.lang = 'fr';
  return renderWithProviders(<Projects />);
}

function LangSwitch() {
  const { toggleLang } = useLang();
  return (
    <button type="button" onClick={toggleLang}>
      switch language
    </button>
  );
}

// Project cards are the list items holding an h3; stack chips may be list items too.
const visibleCards = () =>
  screen.queryAllByRole('listitem').filter((item) => within(item).queryByRole('heading', { level: 3 }));

const cardOf = (name) => screen.getByRole('heading', { level: 3, name, hidden: true }).closest('li');

describe('Projects', () => {
  it('renders Krate as the only list item without a filter', () => {
    const { container } = renderProjects();

    const cards = visibleCards();
    expect(cards).toHaveLength(1);
    expect(within(cards[0]).getByRole('heading', { level: 3 })).toHaveTextContent('Krate');
    expect(screen.queryAllByRole('radio')).toHaveLength(0);
    expect(container.querySelector('fieldset')).toBeNull();
  });

  it('shows the filter with counts when both types exist', () => {
    renderProjects(twoTypes());

    expect(screen.getByRole('group', { name: 'Filtrer les projets par type' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /^Tous\D*3$/ })).toBeChecked();
    expect(screen.getByRole('radio', { name: /^Personnel\D*2$/ })).not.toBeChecked();
    expect(screen.getByRole('radio', { name: /^Freelance\D*1$/ })).not.toBeChecked();
  });

  it('arrow key on the filter hides non-matching cards and announces the count', async () => {
    const user = userEvent.setup();
    const { container } = renderProjects(twoTypes());

    screen.getByRole('radio', { checked: true }).focus();
    await user.keyboard('{ArrowRight}');

    expect(screen.getByRole('radio', { name: /^Personnel/ })).toBeChecked();
    expect(cardOf('Projet f1')).toHaveAttribute('hidden');
    expect(cardOf('Projet p1')).not.toHaveAttribute('hidden');
    expect(cardOf('Projet p2')).not.toHaveAttribute('hidden');
    expect(container.querySelector('[aria-live="polite"]')).toHaveTextContent('2 projets affichés');
  });

  it('renders 12 cards', () => {
    renderProjects(Array.from({ length: 12 }, (_, index) => project(`p${index + 1}`, 'personal')));

    expect(visibleCards()).toHaveLength(12);
  });

  it('zero projects shows the empty state', () => {
    renderProjects([]);

    expect(screen.getByText("Aucun projet de ce type pour l'instant.").tagName).toBe('P');
  });

  it('shows no empty state while a project is shown', () => {
    renderProjects();

    expect(screen.queryByText("Aucun projet de ce type pour l'instant.")).toBeNull();
  });

  it('follows a language change', async () => {
    const user = userEvent.setup();
    document.documentElement.lang = 'fr';
    renderWithProviders(
      <>
        <LangSwitch />
        <Projects />
      </>,
    );

    await user.click(screen.getByRole('button', { name: 'switch language' }));

    expect(cardOf('Krate')).toHaveTextContent(getProjects('en')[0].description);
  });

  it('staggers cards by their sorted position', async () => {
    const user = userEvent.setup();
    renderProjects([
      project('p1', 'personal', { year: 2020 }),
      project('f1', 'freelance', { year: 2024 }),
      project('p2', 'personal', { featured: true }),
    ]);

    screen.getByRole('radio', { checked: true }).focus();
    await user.keyboard('{ArrowRight}');

    expect(cardOf('Projet p1').style.getPropertyValue('--i')).toBe('2');
  });
});
