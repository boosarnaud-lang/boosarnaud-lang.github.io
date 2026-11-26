import { describe, expect, it, vi } from 'vitest';
import { fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp } from '../test/render-app.jsx';
import { SECTIONS } from './lib/sections.js';

// Current position, first entry of getExperience('fr') (discovery.md « Poste actuel », design-tokens.md:742).
const FUNCTION = 'Ingénieur Full Stack & Responsable Données';

function renderIn(lang) {
  document.documentElement.lang = lang;
  return renderApp();
}

function footerParts() {
  const text = screen.queryByRole('contentinfo')?.textContent ?? '';
  const copyright = `© ${new Date().getFullYear()} Arnaud Boos`;
  return {
    copyright: text.includes(copyright),
    function: text.includes(FUNCTION),
    rest: text.replace(copyright, '').replace(FUNCTION, '').replace(/[\s·•—–|-]/g, ''),
  };
}

describe('App', () => {
  it('renders the nine sections in 9.18 order', () => {
    const { container } = renderIn('fr');

    const ids = Array.from(container.querySelectorAll('main > section'), (section) => section.id);

    expect(ids).toEqual(SECTIONS.map((section) => section.id));
  });

  it('skip link is the first focusable element', async () => {
    const user = userEvent.setup();
    renderIn('fr');

    await user.tab();

    const focused = document.activeElement;
    expect({
      tag: focused.tagName,
      skip: focused.classList.contains('skip'),
      href: focused.getAttribute('href'),
    }).toEqual({ tag: 'A', skip: true, href: '#main' });
  });

  it('one h1 and one h2 per section', () => {
    const { container } = renderIn('fr');

    const others = SECTIONS.filter((section) => section.id !== 'haut');
    expect({
      h1: Array.from(container.querySelectorAll('h1'), (h1) => h1.closest('section')?.id ?? null),
      h2: Object.fromEntries(
        others.map(({ id }) => [id, container.querySelectorAll(`#${id} h2`).length]),
      ),
      h3OutsideCard: Array.from(container.querySelectorAll('h3'))
        .filter((h3) => !h3.closest('.card'))
        .map((h3) => h3.textContent),
    }).toEqual({
      h1: ['haut'],
      h2: Object.fromEntries(others.map(({ id }) => [id, 1])),
      h3OutsideCard: [],
    });
  });

  it('renders no WIP banner', () => {
    const { container } = renderIn('fr');

    expect({
      banner: container.querySelector('.wip-banner') !== null,
      text: /🚧|en cours de construction|work in progress/i.test(container.textContent),
    }).toEqual({ banner: false, text: false });
  });

  it('footer holds copyright and function only', () => {
    renderIn('fr');

    expect(footerParts()).toEqual({ copyright: true, function: true, rest: '' });
  });

  it('contains no placeholder text in fr', () => {
    const { container } = renderIn('fr');

    expect({
      text: /à fournir/i.test(container.textContent),
      ph: container.querySelectorAll('.ph').length,
    }).toEqual({ text: false, ph: 0 });
  });

  it('contains no placeholder text in en', () => {
    const { container } = renderIn('en');

    expect({
      text: /to be provided/i.test(container.textContent),
      ph: container.querySelectorAll('.ph').length,
    }).toEqual({ text: false, ph: 0 });
  });

  it('a pointer move on a project card positions its halo', () => {
    renderIn('fr');
    const card = document.querySelector('#projets .pjc');
    vi.spyOn(card, 'getBoundingClientRect').mockReturnValue({ left: 100, top: 40 });

    fireEvent.pointerMove(card.querySelector('h3'), { clientX: 130, clientY: 95 });

    expect([card.style.getPropertyValue('--mx'), card.style.getPropertyValue('--my')]).toEqual(['30px', '55px']);
  });

  it('a pointer move on a bento tile positions its halo', () => {
    renderIn('fr');
    const tile = document.querySelector('#expertise .tile');
    vi.spyOn(tile, 'getBoundingClientRect').mockReturnValue({ left: 100, top: 40 });

    fireEvent.pointerMove(tile.querySelector('h3'), { clientX: 130, clientY: 95 });

    expect([tile.style.getPropertyValue('--mx'), tile.style.getPropertyValue('--my')]).toEqual(['30px', '55px']);
  });

  it('mounts the scroll engine and the reveal observer on the page', () => {
    // test/setup.js does not reset <html> style, so an earlier App test may have left --doc set.
    const root = document.documentElement;
    root.style.removeProperty('--doc');
    try {
      renderIn('fr');

      const [observer] = window.IntersectionObserver.instances;
      expect({
        doc: root.style.getPropertyValue('--doc') !== '',
        observed: observer ? observer.nodes.size : 0,
      }).toEqual({ doc: true, observed: document.querySelectorAll('[data-reveal]').length });
    } finally {
      root.style.removeProperty('--doc');
    }
  });
});
