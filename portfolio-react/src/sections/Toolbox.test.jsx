import { describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import { renderWithProviders } from '../../test/render.jsx';
import Toolbox from './Toolbox.jsx';

function renderToolbox() {
  document.documentElement.lang = 'fr';
  return renderWithProviders(<Toolbox />);
}

const rowOf = (name) => screen.getByText(name, { exact: true }).closest('li');

describe('Toolbox', () => {
  it('renders three cards and language pills', () => {
    renderToolbox();

    expect(screen.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent)).toEqual([
      'Langages',
      'Frameworks & outils',
      'Pratiques',
    ]);
    expect(rowOf('PHP')).toHaveTextContent(/^PHP\s*14 ans$/);
    expect(rowOf('Go')).toHaveTextContent(/^Go\s*1 an$/);
    expect(rowOf('Docker')).toHaveTextContent(/^Docker\s*quotidien$/);
    expect(rowOf('Symfony')).toHaveTextContent(/^Symfony\s*ponctuel$/);
    expect(rowOf('Agents IA')).toHaveTextContent(/^Agents IA\s*actif$/);
    expect(screen.getByText('Français').parentElement).toHaveTextContent(/^Français\s*langue maternelle$/);
    expect(screen.getByText('Anglais').parentElement).toHaveTextContent(/^Anglais\s*professionnel$/);
  });

  it('staggers the cards by their position', () => {
    const { container } = renderToolbox();

    expect([...container.querySelectorAll('.stack > .card')].map((card) => card.style.getPropertyValue('--i'))).toEqual([
      '0',
      '1',
      '2',
    ]);
  });

  it('shows no self-declared level', () => {
    const { container } = renderToolbox();

    expect(container.textContent).not.toMatch(/expert|newbie|avancé/i);
  });
});
