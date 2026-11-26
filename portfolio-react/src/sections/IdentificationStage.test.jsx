import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { setMedia } from '../../test/media.js';
import { renderWithProviders } from '../../test/render.jsx';
import { useIdentify } from '../context/IdentifyContext.jsx';
import { useLang } from '../context/LanguageContext.jsx';
import { useMotion } from '../context/MotionContext.jsx';
import { useScrollEngine } from '../hooks/useScrollEngine.js';
import { identify } from '../lib/identify.js';
import IdentificationStage from './IdentificationStage.jsx';

const FIELDS = ['Constructeur', 'Modèle', 'Année-modèle', 'Motorisation', 'Carrosserie', "Zone d'origine"];

function renderStage(extra = null) {
  renderWithProviders(
    <>
      {extra}
      <IdentificationStage />
    </>,
  );
  const section = document.getElementById('identification');
  expect(section).not.toBeNull();
  return section;
}

function valueOf(section, label) {
  return within(section).getByText(label, { selector: 'dt' }).nextElementSibling;
}

function PartialResult() {
  const { setResult } = useIdentify();
  return (
    <button type="button" onClick={() => setResult(identify('vin', 'WVWZZZ1KZ8W000017'))}>
      partial
    </button>
  );
}

function Engine() {
  const { reduced } = useMotion();
  const { result } = useIdentify();
  const { lang } = useLang();
  useScrollEngine(reduced, result, lang);
  return null;
}

beforeEach(() => {
  document.documentElement.lang = 'fr';
});

describe('IdentificationStage', () => {
  it('renders all text from load as dl and ol', () => {
    const section = renderStage();

    expect(section).toHaveAttribute('data-pin');
    expect(section).toHaveAttribute('data-section', 'identification');
    expect(document.getElementById(section.getAttribute('aria-labelledby'))?.tagName).toBe('H2');
    expect(section).toHaveTextContent('VF1RJA00668512347');
    const terms = [...section.querySelectorAll('dl dt')].map((dt) => dt.textContent);
    expect(terms).toEqual(FIELDS);
    const values = FIELDS.map((label) => valueOf(section, label).textContent);
    expect(values).toEqual(['Renault', 'Mégane II', '2006', '1.5 dCi 105 ch', 'Berline 5 portes', 'Europe']);
    const rows = section.querySelectorAll('ol > li');
    expect(rows).toHaveLength(4);
    expect(rows[0]).toHaveTextContent('Plaquettes de frein avant');
    expect(rows[3]).toHaveTextContent("Balais d'essuie-glace");
    expect(section).toHaveTextContent(/46\s*références après-vente rapprochées/);
    const word = section.querySelector('[data-s="st"]');
    expect(word).toHaveTextContent(/^reçu$/);
    expect(word).toHaveAttribute('data-received', 'reçu');
    expect(word).toHaveAttribute('data-read', 'lu');
  });

  it('unresolved fields read « non résolu dans la démo »', async () => {
    const user = userEvent.setup();
    const section = renderStage(<PartialResult />);

    await user.click(screen.getByRole('button', { name: 'partial' }));

    expect(valueOf(section, 'Constructeur')).toHaveTextContent('Volkswagen');
    for (const label of ['Modèle', 'Motorisation', 'Carrosserie']) {
      expect(valueOf(section, label)).toHaveTextContent('non résolu dans la démo');
    }
  });

  it('status line shows the visible demo label', () => {
    const section = renderStage();

    const status = section.querySelector('.idstatus');
    expect(status).not.toBeNull();
    const label = within(status).getByText("données d'exemple");
    expect(label.closest('[aria-hidden="true"]')).toBeNull();
  });

  it('section carries no inline style', () => {
    const section = renderStage();

    expect(section.getAttribute('style')).toBeNull();
  });

  it('status word and result pill are written', () => {
    const frames = [];
    vi.stubGlobal('requestAnimationFrame', (callback) => frames.push(callback));
    vi.stubGlobal('cancelAnimationFrame', () => {});
    setMedia({ reduce: true });
    const section = renderStage(<Engine />);

    fireEvent.scroll(window);
    for (let i = 0; i < 20 && frames.length > 0; i += 1) {
      const frame = frames.shift();
      act(() => frame(performance.now()));
    }

    expect(within(section).getByText('lu')).toBeInTheDocument();
    expect(section).toHaveTextContent('Véhicule identifié · pièces rapprochées');
  });

  it('part rows carry the mockup scene thresholds', () => {
    const section = renderStage();

    const rows = [...section.querySelectorAll('ol > li')];
    expect(
      rows.map((li) => [li.dataset.on, li.querySelector('[data-count]').dataset.count]),
    ).toEqual([
      ['0.6', '0.6,0.7'],
      ['0.66', '0.66,0.76'],
      ['0.72', '0.72,0.82'],
      ['0.78', '0.78,0.88'],
    ]);
  });

  it('only unresolved values carry the is-na class', async () => {
    const user = userEvent.setup();
    const section = renderStage(<PartialResult />);

    await user.click(screen.getByRole('button', { name: 'partial' }));

    expect(FIELDS.map((label) => valueOf(section, label).classList.contains('is-na'))).toEqual([
      false,
      true,
      false,
      true,
      true,
      false,
    ]);
  });

  it('heading is not revealed, since the scene is pinned', () => {
    const section = renderStage();

    expect(section.querySelector('header.head').hasAttribute('data-reveal')).toBe(false);
  });

  it('scene turns static under reduced motion', () => {
    setMedia({ reduce: true });

    expect(renderStage()).toHaveClass('static');
  });
});
