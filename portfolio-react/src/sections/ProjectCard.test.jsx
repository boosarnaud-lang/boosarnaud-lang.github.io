import { describe, expect, it } from 'vitest';
import { screen, within } from '@testing-library/react';
import { renderWithProviders } from '../../test/render.jsx';
import { getProjects } from '../data/portfolio.js';
import ProjectCard from './ProjectCard.jsx';

const krate = () => getProjects('fr').find((project) => project.id === 'krate');

function renderCards(...projects) {
  document.documentElement.lang = 'fr';
  renderWithProviders(
    <ul>
      {projects.map((project) => (
        <ProjectCard key={project.id} project={project} />
      ))}
    </ul>,
  );
}

const cardOf = (name) => screen.getByRole('heading', { level: 3, name }).closest('li');

// A null field rendered unconditionally leaves an empty element; decorative icons are aria-hidden.
const emptyElements = (root) =>
  [...root.querySelectorAll('*')].filter(
    (element) =>
      !element.closest('svg, [aria-hidden="true"]') &&
      element.children.length === 0 &&
      element.textContent.trim() === '',
  );

describe('ProjectCard', () => {
  it('renders no visual, year or tagline when null', () => {
    renderCards(krate());

    const card = cardOf('Krate');
    expect(within(card).queryByRole('img')).toBeNull();
    expect(card.textContent).not.toMatch(/\d{4}|null|undefined/);
    expect(emptyElements(card)).toEqual([]);
  });

  it('renders no footer when both links are null', () => {
    renderCards(krate());

    const card = cardOf('Krate');
    expect(within(card).queryAllByRole('link')).toHaveLength(0);
    expect(card.querySelector('footer')).toBeNull();
  });

  it('external links open a new tab with noopener and a screen-reader mention', () => {
    renderCards({ ...krate(), links: { site: 'https://example.com/', code: null } });

    const links = within(cardOf('Krate')).getAllByRole('link');
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAttribute('href', 'https://example.com/');
    expect(links[0]).toHaveAttribute('target', '_blank');
    expect(links[0].getAttribute('rel')?.split(/\s+/)).toContain('noopener');
    expect(within(links[0]).getByText('(nouvel onglet)')).toHaveClass('sr-only');
  });

  it('type badge writes its type', () => {
    renderCards(krate(), { ...krate(), id: 'client', name: 'Client', type: 'freelance' });

    expect(within(cardOf('Krate')).getByText('Personnel')).toBeInTheDocument();
    expect(within(cardOf('Client')).getByText('Freelance')).toBeInTheDocument();
  });

  it('carries the reveal attribute and its stagger index', () => {
    document.documentElement.lang = 'fr';
    renderWithProviders(
      <ul>
        <ProjectCard project={krate()} index={2} />
      </ul>,
    );

    const card = cardOf('Krate');
    expect(card).toHaveAttribute('data-reveal');
    expect(card.style.getPropertyValue('--i')).toBe('2');
  });

  it('carries the pointer-halo attribute', () => {
    renderCards(krate());

    expect(cardOf('Krate').hasAttribute('data-spot')).toBe(true);
  });

  it('site link shows the outgoing-arrow icon', () => {
    renderCards({ ...krate(), links: { site: 'https://example.com/', code: null } });

    const site = within(cardOf('Krate')).getByRole('link', { name: /^Site/ });
    expect(site.querySelector('path')?.getAttribute('d')).toBe('M7 17L17 7M9 7h8v8');
  });
});
