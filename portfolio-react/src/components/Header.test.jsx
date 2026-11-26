import { describe, expect, it } from 'vitest';
import { act, fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { setMedia } from '../../test/media.js';
import { renderWithProviders } from '../../test/render.jsx';
import Header from './Header.jsx';

function renderFrenchHeader() {
  document.documentElement.lang = 'fr';
  renderWithProviders(<Header />);
}

function menuButton() {
  return screen.getByRole('button', { name: 'Menu' });
}

async function openMenu(user) {
  await user.click(menuButton());
  return screen.getByRole('navigation', { name: 'Sections (menu)' });
}

function linkTargets(nav) {
  return within(nav)
    .getAllByRole('link')
    .map((link) => [link.textContent, link.getAttribute('href')]);
}

function pressedStates(name) {
  return screen.getAllByRole('button', { name }).map((button) => button.getAttribute('aria-pressed'));
}

describe('Header', () => {
  it('renders six desktop links with 9.18 labels and targets', () => {
    renderFrenchHeader();

    const nav = screen.getByRole('navigation', { name: 'Sections' });

    expect(linkTargets(nav)).toEqual([
      ['Identification', '#identification'],
      ["De la source à l'usage", '#chaine'],
      ['Expertise', '#expertise'],
      ['Parcours', '#parcours'],
      ['Projets', '#projets'],
      ['À propos', '#apropos'],
    ]);
  });

  it('renders six desktop links with the English 9.18 labels', () => {
    document.documentElement.lang = 'en';
    renderWithProviders(<Header />);

    const nav = screen.getByRole('navigation', { name: 'Sections' });

    expect(linkTargets(nav)).toEqual([
      ['Identification', '#identification'],
      ['From source to use', '#chaine'],
      ['Expertise', '#expertise'],
      ['Career', '#parcours'],
      ['Projects', '#projets'],
      ['About', '#apropos'],
    ]);
  });

  it('renders seven menu links including Contact', async () => {
    const user = userEvent.setup();
    renderFrenchHeader();

    const nav = await openMenu(user);

    expect(linkTargets(nav)).toEqual([
      ['Identification', '#identification'],
      ["De la source à l'usage", '#chaine'],
      ['Expertise', '#expertise'],
      ['Parcours', '#parcours'],
      ['Projets', '#projets'],
      ['À propos', '#apropos'],
      ['Contact', '#contact'],
    ]);
  });

  it('Contact button carries no data-nav', () => {
    renderFrenchHeader();

    const contact = screen.getByRole('link', { name: 'Contact' });

    expect(contact).toHaveAttribute('href', '#contact');
    expect(contact).not.toHaveAttribute('data-nav');
  });

  it('monogram links to #haut with its accessible name', () => {
    renderFrenchHeader();

    const monogram = screen.getByRole('link', { name: 'Arnaud Boos, retour en haut' });

    expect(monogram).toHaveAttribute('href', '#haut');
  });

  it('Menu button toggles aria-expanded and the panel', async () => {
    const user = userEvent.setup();
    renderFrenchHeader();
    const button = menuButton();
    const panel = document.getElementById('menu');
    const states = [[button.getAttribute('aria-expanded'), panel.hidden]];

    await user.click(button);
    states.push([button.getAttribute('aria-expanded'), panel.hidden]);
    await user.click(button);
    states.push([button.getAttribute('aria-expanded'), panel.hidden]);

    expect(button).toHaveAttribute('aria-controls', 'menu');
    expect(states).toEqual([
      ['false', true],
      ['true', false],
      ['false', true],
    ]);
  });

  it('Escape closes the menu and focuses the Menu button', async () => {
    const user = userEvent.setup();
    renderFrenchHeader();
    const nav = await openMenu(user);
    within(nav).getAllByRole('link')[0].focus();

    await user.keyboard('{Escape}');

    expect(menuButton()).toHaveAttribute('aria-expanded', 'false');
    expect(menuButton()).toHaveFocus();
  });

  it('Escape with focus on the Menu button closes the menu', async () => {
    const user = userEvent.setup();
    renderFrenchHeader();
    const button = menuButton();
    button.focus();

    await user.keyboard('{Enter}');
    await user.keyboard('{Escape}');

    expect({
      expanded: button.getAttribute('aria-expanded'),
      hidden: document.getElementById('menu').hidden,
      focused: document.activeElement === button,
    }).toEqual({ expanded: 'false', hidden: true, focused: true });
  });

  it('Escape with focus on the page body closes the menu', async () => {
    const user = userEvent.setup();
    renderFrenchHeader();
    const button = menuButton();

    await user.click(button);
    document.activeElement.blur();
    await user.keyboard('{Escape}');

    expect({
      expanded: button.getAttribute('aria-expanded'),
      hidden: document.getElementById('menu').hidden,
      focused: document.activeElement === button,
    }).toEqual({ expanded: 'false', hidden: true, focused: true });
  });

  it('Escape with the menu closed leaves the focus where it is', async () => {
    const user = userEvent.setup();
    renderFrenchHeader();
    const contact = screen.getByRole('link', { name: 'Contact' });
    contact.focus();

    await user.keyboard('{Escape}');

    expect(contact).toHaveFocus();
  });

  it('a key other than Escape leaves the menu open', async () => {
    const user = userEvent.setup();
    renderFrenchHeader();
    await openMenu(user);

    await user.keyboard('a');

    expect(menuButton()).toHaveAttribute('aria-expanded', 'true');
  });

  it('link click closes the menu without preventing navigation', async () => {
    const user = userEvent.setup();
    renderFrenchHeader();
    const nav = await openMenu(user);
    const link = within(nav).getByRole('link', { name: 'Parcours' });

    const notPrevented = fireEvent.click(link);

    expect(notPrevented).toBe(true);
    expect(menuButton()).toHaveAttribute('aria-expanded', 'false');
  });

  it('crossing 1120 px closes the menu', async () => {
    const user = userEvent.setup();
    renderFrenchHeader();
    await openMenu(user);

    act(() => setMedia({ minWidth1120: true }));

    expect(menuButton()).toHaveAttribute('aria-expanded', 'false');
  });

  it('both theme toggles share aria-pressed', async () => {
    const user = userEvent.setup();
    renderFrenchHeader();
    await openMenu(user);
    const before = pressedStates('Thème sombre');

    await user.click(screen.getAllByRole('button', { name: 'Thème sombre' })[0]);

    expect([before, pressedStates('Thème sombre')]).toEqual([
      ['false', 'false'],
      ['true', 'true'],
    ]);
  });

  it('both theme toggles follow a live system theme change', async () => {
    const user = userEvent.setup();
    renderFrenchHeader();
    await openMenu(user);
    const before = pressedStates('Thème sombre');

    act(() => setMedia({ dark: true }));

    expect([before, pressedStates('Thème sombre')]).toEqual([
      ['false', 'false'],
      ['true', 'true'],
    ]);
  });

  it('both motion toggles follow a live system reduce change in disabled and title', async () => {
    const user = userEvent.setup();
    renderFrenchHeader();
    await openMenu(user);
    const read = () =>
      screen.getAllByRole('button', { name: 'Réduire les animations' }).map((toggle) => [toggle.disabled, toggle.title]);
    const reads = [read()];

    act(() => setMedia({ reduce: true }));
    reads.push(read());
    act(() => setMedia({ reduce: false }));
    reads.push(read());

    expect(reads).toEqual([
      [
        [false, 'Réduire les animations'],
        [false, 'Réduire les animations'],
      ],
      [
        [true, 'Animations réduites par le système'],
        [true, 'Animations réduites par le système'],
      ],
      [
        [false, 'Réduire les animations'],
        [false, 'Réduire les animations'],
      ],
    ]);
  });

  it('language button label shows the target and its name contains it', () => {
    renderFrenchHeader();

    const button = screen.getByRole('button', { name: 'EN, English version' });
    const visible = button.querySelector('[aria-hidden="true"]');

    expect(visible).toHaveTextContent(/^EN$/);
    expect(button.querySelector('.sr-only')).toHaveAttribute('lang', 'en');
  });

  it('language button shows FR in English', () => {
    document.documentElement.lang = 'en';
    renderWithProviders(<Header />);

    const button = screen.getByRole('button', { name: 'FR, version française' });

    expect(button.querySelector('[aria-hidden="true"]')).toHaveTextContent(/^FR$/);
    expect(button.querySelector('.sr-only')).toHaveAttribute('lang', 'fr');
  });
});

describe('MotionProvider', () => {
  it('system reduce disables both toggles with the explanatory title', async () => {
    const user = userEvent.setup();
    setMedia({ reduce: true });
    renderFrenchHeader();
    await openMenu(user);

    const toggles = screen.getAllByRole('button', { name: 'Réduire les animations' });

    expect(toggles.map((toggle) => [toggle.disabled, toggle.title])).toEqual([
      [true, 'Animations réduites par le système'],
      [true, 'Animations réduites par le système'],
    ]);
  });

  it('live system change applies without reload', async () => {
    const user = userEvent.setup();
    renderFrenchHeader();
    await openMenu(user);
    const before = pressedStates('Réduire les animations');

    act(() => setMedia({ reduce: true }));

    expect([before, pressedStates('Réduire les animations')]).toEqual([
      ['false', 'false'],
      ['true', 'true'],
    ]);
  });
});
