import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '../../test/render.jsx';
import { translations } from '../data/translations.js';
import SectionHead from './SectionHead.jsx';

const t = translations.fr;

function renderHead(props) {
  document.documentElement.lang = 'fr';
  return renderWithProviders(<SectionHead {...props} />).container.querySelector('header');
}

const leads = (head) => [...head.querySelectorAll('p.lead')].map((p) => p.textContent);

describe('SectionHead', () => {
  it('carries the reveal attribute by default', () => {
    expect(renderHead({ id: 'expertise' }).hasAttribute('data-reveal')).toBe(true);
  });

  it('drops the reveal attribute on request', () => {
    expect(renderHead({ id: 'identification', reveal: false }).hasAttribute('data-reveal')).toBe(false);
  });

  it('renders the lead when the section has one', () => {
    expect(leads(renderHead({ id: 'expertise' }))).toEqual([t.heads.expertise.lead]);
  });

  it('renders no lead element when the section has none', () => {
    expect(leads(renderHead({ id: 'apropos' }))).toEqual([]);
  });
});
