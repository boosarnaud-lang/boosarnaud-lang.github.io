import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { translations } from '../data/translations.js';
import { LanguageProvider, useLang } from './LanguageContext.jsx';

function LangProbe() {
  const { lang, toggleLang } = useLang();
  return (
    <button type="button" onClick={toggleLang}>
      {lang}
    </button>
  );
}

function renderLang() {
  render(
    <LanguageProvider>
      <LangProbe />
    </LanguageProvider>,
  );
  return screen.getByRole('button');
}

function blockStorageWrites() {
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('Storage is disabled', 'SecurityError');
  });
}

afterEach(() => {
  document.head.querySelector('meta[name="description"]')?.remove();
  document.title = '';
});

describe('LanguageProvider', () => {
  it('initialises from html lang', () => {
    document.documentElement.lang = 'fr';

    const toggle = renderLang();

    expect(toggle).toHaveTextContent('fr');
  });

  it('toggle switches and stores lang', async () => {
    const user = userEvent.setup();
    document.documentElement.lang = 'en';
    const toggle = renderLang();

    await user.click(toggle);

    expect(localStorage.getItem('lang')).toBe('fr');
  });

  it('toggle switches from fr back to en and stores it', async () => {
    const user = userEvent.setup();
    document.documentElement.lang = 'fr';
    const toggle = renderLang();

    await user.click(toggle);

    expect({ displayed: toggle.textContent, stored: localStorage.getItem('lang') }).toStrictEqual({
      displayed: 'en',
      stored: 'en',
    });
  });

  it('keeps html lang in sync', async () => {
    const user = userEvent.setup();
    document.documentElement.lang = 'en';
    const toggle = renderLang();

    await user.click(toggle);

    expect(document.documentElement.lang).toBe('fr');
  });

  it('updates title and meta description', async () => {
    const user = userEvent.setup();
    document.documentElement.lang = 'en';
    const meta = document.createElement('meta');
    meta.name = 'description';
    meta.content = 'index.html description';
    document.head.append(meta);
    const toggle = renderLang();

    await user.click(toggle);

    // Optional chaining keeps the failure an assertion until translations.js gains `meta`.
    expect({ title: document.title, description: meta.content }).toStrictEqual({
      title: translations.fr.meta?.title,
      description: translations.fr.meta?.description,
    });
  });

  it('still switches when setItem throws', async () => {
    const user = userEvent.setup();
    blockStorageWrites();
    document.documentElement.lang = 'en';
    const toggle = renderLang();

    await user.click(toggle);

    expect(toggle).toHaveTextContent('fr');
  });
});
