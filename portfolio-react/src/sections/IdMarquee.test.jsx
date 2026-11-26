import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '../../test/render.jsx';
import IdMarquee from './IdMarquee.jsx';

// The fictitious identifiers of the v4 mockup, row by row; `pl` marks a plate, `vh` a vehicle.
const ROWS = [
  {
    className: 'marq__row',
    chips: [['VF1RJA…12347', ''], ['AA-123-AA', 'pl'], ['Renault · 2006', 'vh'], ['WVWZZZ…00017', ''], ['B-XY 1234', 'pl'], ['Volkswagen · 2008', 'vh']],
  },
  {
    className: 'marq__row marq__row--b',
    chips: [['Peugeot · 2015', 'vh'], ['VF3…', ''], ['AB-456-CD', 'pl'], ['Fiat · 2012', 'vh'], ['ZFA…', ''], ['GE-12-AB', 'pl']],
  },
  {
    className: 'marq__row marq__row--c',
    chips: [['TMB…', ''], ['Škoda · 2019', 'vh'], ['EF-789-GH', 'pl'], ['YV1…', ''], ['Volvo · 2017', 'vh'], ['M-AB 987', 'pl']],
  },
  {
    className: 'marq__row marq__row--b marq__row--d',
    chips: [['IJ-321-KL', 'pl'], ['Dacia · 2021', 'vh'], ['UU1…', ''], ['ZH 4567', 'pl'], ['Citroën · 2014', 'vh'], ['VF7…', '']],
  },
];

describe('IdMarquee', () => {
  it('renders the four mockup rows, each chip twice in order with its kind', () => {
    document.documentElement.lang = 'fr';
    const { container } = renderWithProviders(<IdMarquee />);

    const rows = [...container.querySelectorAll('.marq > div')].map((row) => ({
      className: row.getAttribute('class'),
      chips: [...row.children].map((chip) => [chip.textContent, chip.getAttribute('class') ?? '']),
    }));
    expect(rows).toEqual(ROWS.map(({ className, chips }) => ({ className, chips: [...chips, ...chips] })));
  });
});
