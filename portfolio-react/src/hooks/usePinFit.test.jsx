import { describe, expect, it, vi } from 'vitest';
import { useRef } from 'react';
import { act, fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { setMedia } from '../../test/media.js';
import { useIdentify } from '../context/IdentifyContext.jsx';
import { useLang } from '../context/LanguageContext.jsx';
import { renderWithProviders } from '../../test/render.jsx';
import { usePinFit } from './usePinFit.js';

function PinnedScene() {
  const ref = useRef(null);
  usePinFit(ref);
  return (
    <section ref={ref} id="identification" className="pin" data-pin aria-label="scene">
      <div className="pin__stage">
        <div className="pin__inner">content</div>
      </div>
    </section>
  );
}

function ResultScene() {
  const ref = useRef(null);
  const { result, setResult } = useIdentify();
  usePinFit(ref);
  const doubleParts = () => setResult({ ...result, parts: [...result.parts, ...result.parts] });
  return (
    <section ref={ref} id="identification" className="pin" data-pin aria-label="scene">
      <div className="pin__stage">
        <div className="pin__inner" data-h={100 * result.parts.length}>
          <button type="button" onClick={doubleParts}>
            change
          </button>
        </div>
      </div>
    </section>
  );
}

function LangScene() {
  const ref = useRef(null);
  const { lang, toggleLang } = useLang();
  usePinFit(ref);
  return (
    <section ref={ref} id="identification" className="pin" data-pin aria-label="scene">
      <div className="pin__stage">
        <div className="pin__inner" data-h={lang === 'fr' ? 800 : 400}>
          <button type="button" onClick={toggleLang}>
            change
          </button>
        </div>
      </div>
    </section>
  );
}

// Available height 500 (jsdom computes stage padding as 0); content height comes from `data-h`.
function stubSceneHeights() {
  vi.stubGlobal('innerHeight', 900);
  vi.spyOn(Element.prototype, 'clientHeight', 'get').mockImplementation(function clientHeight() {
    return this.classList.contains('pin__stage') ? 500 : 0;
  });
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function offsetHeight() {
    return Number(this.dataset.h ?? 0);
  });
}

async function staticBeforeAndAfterClick(scene) {
  const user = userEvent.setup();
  renderWithProviders(scene);
  const section = screen.getByRole('region', { name: 'scene' });
  const before = section.classList.contains('static');
  await user.click(screen.getByRole('button', { name: 'change' }));
  return [before, section.classList.contains('static')];
}

describe('usePinFit', () => {
  it('makes the scene static at 540 px height', () => {
    vi.stubGlobal('innerHeight', 540);

    renderWithProviders(<PinnedScene />);

    expect(screen.getByRole('region', { name: 'scene' })).toHaveClass('static');
  });

  it('re-measures when the identification result changes', async () => {
    stubSceneHeights();

    expect(await staticBeforeAndAfterClick(<ResultScene />)).toEqual([false, true]);
  });

  it('re-measures when the language changes', async () => {
    stubSceneHeights();

    expect(await staticBeforeAndAfterClick(<LangScene />)).toEqual([false, true]);
  });

  it('makes the scene static under reduced motion even when the content fits', () => {
    stubSceneHeights();
    setMedia({ reduce: true });

    renderWithProviders(<PinnedScene />);

    expect(screen.getByRole('region', { name: 'scene' })).toHaveClass('static');
  });

  it('removes static before measuring the stage on resize', () => {
    // A static scene's stage is 300 px high, a pinned one 500 px; the content needs 400 px.
    vi.stubGlobal('innerHeight', 540);
    vi.spyOn(Element.prototype, 'clientHeight', 'get').mockImplementation(function clientHeight() {
      if (!this.classList.contains('pin__stage')) return 0;
      return this.closest('.pin').classList.contains('static') ? 300 : 500;
    });
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function offsetHeight() {
      return this.classList.contains('pin__inner') ? 400 : 0;
    });
    renderWithProviders(<PinnedScene />);
    const section = screen.getByRole('region', { name: 'scene' });
    const before = section.classList.contains('static');

    vi.stubGlobal('innerHeight', 900);
    fireEvent(window, new Event('resize'));

    expect([before, section.classList.contains('static')]).toEqual([true, false]);
  });

  it('subtracts the stage padding from the available height', () => {
    stubSceneHeights();
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function offsetHeight() {
      return this.classList.contains('pin__inner') ? 450 : 0;
    });
    const computed = window.getComputedStyle;
    vi.spyOn(window, 'getComputedStyle').mockImplementation((element) =>
      element.classList.contains('pin__stage') ? { paddingTop: '50px', paddingBottom: '30px' } : computed(element),
    );

    renderWithProviders(<PinnedScene />);

    // 500 - 50 - 30 = 420 px available for 450 px of content.
    expect(screen.getByRole('region', { name: 'scene' })).toHaveClass('static');
  });

  it('a font load that settles after a motion change does not undo the reduced static', async () => {
    stubSceneHeights();
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function offsetHeight() {
      return this.classList.contains('pin__inner') ? 400 : 0;
    });
    // Each measurement pass gets its own font promise; only the first one, from before the change, settles.
    const loads = [];
    Object.defineProperty(document, 'fonts', {
      configurable: true,
      value: {
        get ready() {
          let resolve;
          const ready = new Promise((settle) => {
            resolve = settle;
          });
          loads.push({ ready, resolve });
          return ready;
        },
      },
    });
    try {
      renderWithProviders(<PinnedScene />);
      const section = screen.getByRole('region', { name: 'scene' });

      act(() => setMedia({ reduce: true }));
      await act(async () => {
        loads[0].resolve();
        await loads[0].ready;
      });

      expect(section).toHaveClass('static');
    } finally {
      delete document.fonts;
    }
  });
});
