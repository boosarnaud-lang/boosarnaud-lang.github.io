import { afterEach, describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import { renderWithProviders } from '../../test/render.jsx';
import { translations } from '../data/translations.js';
import { getDomainExpertise, getExperience, personal } from '../data/portfolio.js';
import { heroFigures } from '../lib/content.js';
import ExpertiseBento from './ExpertiseBento.jsx';

const metricsMock = vi.hoisted(() => ({ countries: null }));

vi.mock('../data/portfolio.js', async (importOriginal) => {
  const actual = await importOriginal();
  const identification = {
    ...actual.metrics.identification,
    get countries() {
      return metricsMock.countries;
    },
  };
  return { ...actual, metrics: { ...actual.metrics, identification } };
});

afterEach(() => {
  metricsMock.countries = null;
});

const t = translations.fr;
const ORDER = ['identification', 'parts', 'tecalliance', 'etl', 'reverseEngineering', 'quality', 'ai'];
const SIZES = { identification: 'tile--big', parts: 'tile--wide', ai: 'tile--wide' };

function renderFr() {
  document.documentElement.lang = 'fr';
  return renderWithProviders(<ExpertiseBento />);
}

function tile(key) {
  return screen.getByRole('heading', { level: 3, name: t.bento.titles[key] }).closest('.card');
}

// Renders the bento and returns, per tile in order, the text of the nodes `selector` matches.
function tileContents(selector) {
  const { container } = renderFr();
  return [...container.querySelectorAll('.bento > article')].map((article) =>
    [...article.querySelectorAll(selector)].map((node) => node.textContent),
  );
}

describe('ExpertiseBento', () => {
  it('renders seven tiles in art-direction order and sizes', () => {
    const { container } = renderFr();

    const titles = [...container.querySelectorAll('h3')].map((h) => h.textContent);
    expect(titles).toEqual(ORDER.map((key) => t.bento.titles[key]));
    for (const key of ORDER) {
      const classes = tile(key).classList;
      expect(classes.contains('tile--big')).toBe(SIZES[key] === 'tile--big');
      expect(classes.contains('tile--wide')).toBe(SIZES[key] === 'tile--wide');
      expect(classes.contains('tile--hero')).toBe(key === 'identification');
    }
  });

  it('marquee is aria-hidden with a screen-reader sentence', () => {
    renderFr();

    const card = tile('identification');
    const sentence = screen.getByText(t.bento.marqueeSr);
    expect(card).toContainElement(sentence);
    expect(sentence).toHaveClass('sr-only');
    expect(sentence.closest('[aria-hidden="true"]')).toBeNull();
    const marquee = [...card.querySelectorAll('[aria-hidden="true"]')].filter(
      (el) => el.tagName.toLowerCase() !== 'svg' && !el.closest('svg') && el.textContent !== t.demo.label,
    );
    expect(marquee.some((el) => el.textContent.trim() !== '')).toBe(true);
  });

  it('graph is a labelled image stating it is fictitious', () => {
    renderFr();

    const graph = screen.getByRole('img', { name: t.bento.graphLabel });
    expect(graph.tagName.toLowerCase()).toBe('svg');
    expect(graph.getAttribute('aria-label')).toMatch(/fictif/i);
    expect(tile('parts')).toContainElement(graph);
  });

  it('demo labels are aria-hidden in both tiles', () => {
    renderFr();

    const labels = screen.getAllByText(t.demo.label);
    expect(labels).toHaveLength(2);
    expect(tile('identification')).toContainElement(labels[0]);
    expect(tile('parts')).toContainElement(labels[1]);
    for (const label of labels) {
      expect(label.closest('[aria-hidden="true"]')).not.toBeNull();
    }
  });

  it('renders no footer for a tile without figures', () => {
    renderFr();

    expect(tile('tecalliance').querySelector('.tile__metrics')).not.toBeNull();
    expect(tile('quality').querySelector('.tile__metrics')).toBeNull();
    expect(screen.queryByText(t.bento.metrics.quality.anomaliesAvoided)).toBeNull();
  });

  it('each tile renders its texts', () => {
    const { achievements, details } = getExperience('fr')[0];
    const domain = getDomainExpertise('fr');

    expect(tileContents(':scope > p:not(.tile__demo):not(.sr-only)')).toEqual([
      [achievements[0], domain[0].desc],
      [domain[1].desc, details[1]],
      [achievements[2]],
      [achievements[1]],
      [details[4]],
      [details[2]],
      [achievements[3]],
    ]);
  });

  it('each tile renders its chips', () => {
    expect(tileContents(':scope > ul.chips > li')).toEqual([[], [], t.bento.chips.tecalliance, [], [], [], t.bento.chips.ai]);
  });

  it('each tile renders its figures', () => {
    const figure = (key) => heroFigures('fr').find((f) => f.key === key).value;

    expect(tileContents('.tile__metrics > span')).toEqual([
      [],
      [],
      [`${personal.companyGroupSince}${t.bento.metrics.tecalliance.joined}`],
      [`${figure('years')}${t.bento.metrics.etl.years}`],
      [`${figure('reverseEngineering')}${t.bento.metrics.reverseEngineering.practice}`],
      [],
      [],
    ]);
  });

  it('tiles carry their stagger index', () => {
    const { container } = renderFr();

    const tiles = [...container.querySelectorAll('.bento > article')];
    expect(tiles.map((article) => article.style.getPropertyValue('--i'))).toEqual(ORDER.map((_, i) => String(i)));
  });

  it('a tile without size or hero modifier has exactly the card and tile classes', () => {
    renderFr();

    expect(tile('quality').getAttribute('class')).toBe('card tile');
  });

  it('renders a supplied metric', () => {
    metricsMock.countries = '12';
    renderFr();

    const footer = tile('identification').querySelector('.tile__metrics');
    expect(footer).not.toBeNull();
    expect(footer).toHaveTextContent('12');
    expect(footer).toHaveTextContent(t.bento.metrics.identification.countries);
  });
});
