import { describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import { renderWithProviders } from '../../test/render.jsx';
import { sources, uses } from '../data/portfolio.js';
import { translations } from '../data/translations.js';
import SourceToUse from './SourceToUse.jsx';

const t = translations.fr;

function renderFr() {
  document.documentElement.lang = 'fr';
  return renderWithProviders(<SourceToUse />);
}

describe('SourceToUse', () => {
  it('renders five sources, the core and four uses', () => {
    const { container } = renderFr();

    const items = [...container.querySelectorAll('li[data-on]')];
    expect(items).toHaveLength(9);
    [...sources, ...uses].forEach((entry, i) => {
      expect(items[i]).toHaveTextContent(entry.title.fr);
      expect(items[i]).toHaveTextContent(entry.sub.fr);
    });
    expect(screen.getByRole('heading', { level: 3, name: t.chain.core.title })).toBeInTheDocument();
  });

  it('renders the core tags', () => {
    const { container } = renderFr();

    expect([...container.querySelectorAll('.core__tags > li')].map((li) => li.textContent)).toEqual(t.chain.core.tags);
  });

  it('renders no metrics list while all reference metrics are null', () => {
    const { container } = renderFr();

    expect(screen.getByRole('heading', { level: 3, name: t.chain.core.title })).toBeInTheDocument();
    expect(container.querySelector('dl')).toBeNull();
    expect(screen.queryByText(t.chain.metrics.sources)).toBeNull();
  });
});
