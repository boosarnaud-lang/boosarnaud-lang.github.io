import { describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, within } from '@testing-library/react';
import { renderWithProviders } from '../../test/render.jsx';
import { translations } from '../data/translations.js';
import { personal } from '../data/portfolio.js';
import { generateCV } from '../utils/generateCV.js';
import Contact from './Contact.jsx';

vi.mock('../utils/generateCV.js', () => ({ generateCV: vi.fn() }));

const { contact } = translations.fr;
const external = () => [
  { link: screen.getByRole('link', { name: new RegExp(`^${contact.linkedin}`) }), href: personal.linkedin },
  { link: screen.getByRole('link', { name: new RegExp(`^${contact.github}`) }), href: personal.github },
];

describe('Contact', () => {
  it('renders the four actions', () => {
    document.documentElement.lang = 'fr';
    renderWithProviders(<Contact />);

    expect(screen.getByRole('link', { name: contact.write })).toHaveAttribute('href', `mailto:${personal.email}`);

    fireEvent.click(screen.getByRole('button', { name: contact.cv }));
    expect(generateCV).toHaveBeenCalledTimes(1);

    for (const { link, href } of external()) {
      expect(link).toHaveAttribute('href', href);
    }
  });

  it('external links open a new tab with noopener and a screen-reader mention', () => {
    document.documentElement.lang = 'fr';
    renderWithProviders(<Contact />);

    for (const { link } of external()) {
      expect(link).toHaveAttribute('target', '_blank');
      expect(link.getAttribute('rel')?.split(/\s+/)).toContain('noopener');
      expect(within(link).getByText(contact.newTab)).toHaveClass('sr-only');
    }
  });
});
