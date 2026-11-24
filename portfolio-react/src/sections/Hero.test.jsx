import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from '../../test/render.jsx';
import { generateCV } from '../utils/generateCV';
import Hero from './Hero.jsx';

vi.mock('../utils/generateCV', () => ({ generateCV: vi.fn() }));

beforeEach(() => {
  document.documentElement.lang = 'fr';
});

afterEach(() => {
  vi.useRealTimers();
});

describe('Hero', () => {
  it('renders the approved headline with VIN in em', () => {
    renderWithProviders(<Hero />);

    const h1 = screen.getByRole('heading', { level: 1 });
    expect(h1).toHaveTextContent(
      'Je transforme un VIN ou une plaque en véhicule identifié — et en pièces qui lui vont.',
    );
    expect(h1.querySelector('em')).toHaveTextContent('VIN');
  });

  it('renders the positioning sentence', () => {
    renderWithProviders(<Hero />);

    expect(
      screen.getByText(
        "Données automobiles depuis 2012 : identification véhicule dans plusieurs pays, rapprochement des catalogues constructeur et après-vente, pipelines qui tiennent à l'échelle.",
        { selector: 'p' },
      ),
    ).toBeInTheDocument();
  });

  it('renders the three figures', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 10, 17));
    renderWithProviders(<Hero />);

    const years = screen.queryByText('Données automobiles', { selector: 'dt' });
    expect(years).toBeInTheDocument();
    const pairs = [...years.closest('dl').querySelectorAll('dt')].map((dt) => [
      dt.textContent,
      dt.nextElementSibling.textContent,
    ]);
    expect(pairs).toEqual([
      ['Données automobiles', '14 ans'],
      ['Rétro-ingénierie', '10 ans'],
      ['Direction', '2017–2022'],
    ]);
  });

  it('CV button calls generateCV', async () => {
    const user = userEvent.setup();
    renderWithProviders(<Hero />);

    const button = screen.queryByRole('button', { name: 'Télécharger le CV (PDF)' });
    expect(button).toBeInTheDocument();
    await user.click(button);

    expect(generateCV).toHaveBeenCalledTimes(1);
  });

  it('primary action links to #identification', () => {
    renderWithProviders(<Hero />);

    expect(screen.queryByRole('link', { name: 'Voir une identification' })).toHaveAttribute(
      'href',
      '#identification',
    );
  });
});
