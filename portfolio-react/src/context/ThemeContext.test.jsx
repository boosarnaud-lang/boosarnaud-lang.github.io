import { describe, expect, it, vi } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { setMedia } from '../../test/media.js';
import { ThemeProvider, useTheme } from './ThemeContext.jsx';

function ThemeProbe() {
  const { isDark, toggleTheme } = useTheme();
  return (
    <button type="button" aria-pressed={isDark} onClick={toggleTheme}>
      theme
    </button>
  );
}

function renderTheme() {
  render(
    <ThemeProvider>
      <ThemeProbe />
    </ThemeProvider>,
  );
  return screen.getByRole('button', { name: 'theme' });
}

function blockStorageWrites() {
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('Storage is disabled', 'SecurityError');
  });
}

describe('ThemeProvider', () => {
  it('writes nothing on first visit', () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    setMedia({ dark: true });

    renderTheme();

    expect(setItem).not.toHaveBeenCalled();
  });

  it('sets no data-theme on first visit', () => {
    renderTheme();

    expect(document.documentElement).not.toHaveAttribute('data-theme');
  });

  it('follows a live system change while no choice', () => {
    const toggle = renderTheme();

    act(() => setMedia({ dark: true }));

    expect(toggle).toHaveAttribute('aria-pressed', 'true');
  });

  it('toggle applies the opposite of the displayed theme after a live system change', async () => {
    const user = userEvent.setup();
    setMedia({ dark: true });
    const toggle = renderTheme();
    act(() => setMedia({ dark: false }));

    await user.click(toggle);

    expect(localStorage.getItem('theme')).toBe('dark');
  });

  it('toggle applies light when a live system change made the theme dark', async () => {
    const user = userEvent.setup();
    const toggle = renderTheme();
    act(() => setMedia({ dark: true }));

    await user.click(toggle);

    expect(localStorage.getItem('theme')).toBe('light');
  });

  it('toggle sets data-theme to the applied theme', async () => {
    const user = userEvent.setup();
    setMedia({ dark: true });
    const toggle = renderTheme();

    await user.click(toggle);

    expect(document.documentElement.dataset.theme).toBe('light');
  });

  it('ignores system changes after a click', async () => {
    const user = userEvent.setup();
    const toggle = renderTheme();
    await user.click(toggle);

    act(() => setMedia({ dark: true }));
    act(() => setMedia({ dark: false }));

    expect(toggle).toHaveAttribute('aria-pressed', 'true');
  });

  it('keeps the choice for the visit when setItem throws', async () => {
    const user = userEvent.setup();
    blockStorageWrites();
    const toggle = renderTheme();

    await user.click(toggle);

    expect(toggle).toHaveAttribute('aria-pressed', 'true');
  });

  it('initialises light from data-theme under a dark system', () => {
    document.documentElement.dataset.theme = 'light';
    setMedia({ dark: true });

    const toggle = renderTheme();

    expect(toggle).toHaveAttribute('aria-pressed', 'false');
  });

  it('initialises dark from data-theme under a light system', () => {
    document.documentElement.dataset.theme = 'dark';

    const toggle = renderTheme();

    expect(toggle).toHaveAttribute('aria-pressed', 'true');
  });
});
