import { describe, expect, it, vi } from 'vitest';
import { act, render } from '@testing-library/react';
import { useScrollEngine } from './useScrollEngine.js';

function installFrameQueue() {
  const queue = [];
  vi.stubGlobal('requestAnimationFrame', (callback) => {
    queue.push(callback);
    return queue.length;
  });
  vi.stubGlobal('cancelAnimationFrame', () => {});
  return function flushFrames() {
    for (let frames = 0; queue.length > 0 && frames < 500; frames += 1) {
      queue.shift()(performance.now());
    }
  };
}

function stubTop(id, top, height = 600) {
  document.getElementById(id).getBoundingClientRect = () => ({
    top,
    bottom: top + height,
    left: 0,
    right: 1024,
    width: 1024,
    height,
    x: 0,
    y: top,
  });
}

function Engine({ reduced, lang = 'fr', children }) {
  useScrollEngine(reduced, null, lang);
  return children;
}

function readScene() {
  const section = document.getElementById('identification');
  return {
    word: section.querySelector('[data-s="st"]').textContent,
    lit: [...section.querySelectorAll('[data-on].on')].map((node) => node.dataset.on),
    done: section.classList.contains('is-done'),
  };
}

// Pin progress exactly 0.5: -top / (height - vh) = vh / (3vh - vh).
function settleHalfway(flushFrames) {
  const vh = window.innerHeight;
  stubTop('identification', -vh, 3 * vh);
  act(() => {
    window.dispatchEvent(new Event('scroll'));
    flushFrames();
  });
}

function NavPage() {
  return (
    <>
      <nav>
        <a href="#identification" data-nav="identification">Identification</a>
        <a href="#chaine" data-nav="chaine">Chaîne</a>
        <a href="#expertise" data-nav="expertise">Expertise</a>
      </nav>
      <nav>
        <a href="#chaine" data-nav="chaine">Chaîne (menu)</a>
      </nav>
      <section id="haut" data-section="haut" />
      <section id="identification" data-section="identification" />
      <section id="chaine" data-section="chaine" />
      <section id="expertise" data-section="expertise" />
    </>
  );
}

function ScenePage({ received = 'reçu', read = 'lu' }) {
  return (
    <>
      <section id="haut" data-section="haut" />
      <section id="identification" className="pin" data-pin data-section="identification">
        <article className="card idcard" data-on="0">
          <span data-s="st" data-received={received} data-read={read}>
            {received}
          </span>
        </article>
        <span className="beam" data-range=".12,.24" />
        <article className="card veh" data-on=".2">
          <div data-on=".24" />
          <div data-on=".44" />
        </article>
        <article className="card parts" data-on=".54">
          <b data-count=".6,.86" data-target="42">0</b>
        </article>
        <span className="pill pill--result" data-on=".9" />
      </section>
      <section id="chaine" data-cross data-section="chaine">
        <ul>
          <li data-on=".04" />
          <li data-on=".62" />
          <li data-on=".8" />
        </ul>
      </section>
    </>
  );
}

describe('useScrollEngine', () => {
  it('marks the current link from section tops', () => {
    const flushFrames = installFrameQueue();
    render(
      <Engine reduced={false}>
        <NavPage />
      </Engine>,
    );
    const vh = window.innerHeight;
    stubTop('haut', -2 * vh);
    stubTop('identification', -vh);
    stubTop('chaine', 0.4 * vh);
    stubTop('expertise', 0.4 * vh + 1);

    act(() => {
      window.dispatchEvent(new Event('scroll'));
      flushFrames();
    });

    const marks = [...document.querySelectorAll('[data-nav]')].map((link) => [
      link.textContent,
      link.getAttribute('aria-current'),
    ]);
    expect(marks).toEqual([
      ['Identification', null],
      ['Chaîne', 'true'],
      ['Expertise', null],
      ['Chaîne (menu)', 'true'],
    ]);
  });

  it('reduced motion sets every scene final', () => {
    const flushFrames = installFrameQueue();
    document.documentElement.classList.add('rm');
    render(
      <Engine reduced>
        <ScenePage />
      </Engine>,
    );

    act(() => {
      window.dispatchEvent(new Event('scroll'));
      flushFrames();
    });

    const unlit = [...document.querySelectorAll('[data-on]')].filter((node) => !node.classList.contains('on'));
    expect(unlit.map((node) => node.dataset.on)).toEqual([]);
    expect(document.getElementById('identification')).toHaveClass('is-done');
  });

  it("status word comes from the scene's data-read attribute", () => {
    const flushFrames = installFrameQueue();
    render(
      <Engine reduced>
        <ScenePage received="received" read="read" />
      </Engine>,
    );

    act(() => {
      window.dispatchEvent(new Event('scroll'));
      flushFrames();
    });

    expect(document.querySelector('[data-s="st"]').textContent).toBe('read');
  });

  it('language change re-applies the status word', () => {
    const flushFrames = installFrameQueue();
    const { rerender } = render(
      <Engine reduced lang="fr">
        <ScenePage received="reçu" read="lu" />
      </Engine>,
    );
    act(() => flushFrames());

    act(() => {
      rerender(
        <Engine reduced lang="en">
          <ScenePage received="received" read="read" />
        </Engine>,
      );
    });

    expect(document.querySelector('[data-s="st"]').textContent).toBe('read');
  });

  it("re-collecting keeps a settled scene's progress", () => {
    const flushFrames = installFrameQueue();
    const { rerender } = render(
      <Engine reduced={false} lang="fr">
        <ScenePage received="reçu" read="lu" />
      </Engine>,
    );
    settleHalfway(flushFrames);

    act(() => {
      rerender(
        <Engine reduced={false} lang="en">
          <ScenePage received="received" read="read" />
        </Engine>,
      );
    });

    const { word, lit } = readScene();
    expect({ word, lit }).toEqual({ word: 'read', lit: ['0', '.2', '.24', '.44'] });
  });

  it('turning motion off sets the scene final without scrolling', () => {
    const flushFrames = installFrameQueue();
    const { rerender } = render(
      <Engine reduced={false} lang="fr">
        <ScenePage received="reçu" read="lu" />
      </Engine>,
    );
    settleHalfway(flushFrames);

    act(() => {
      rerender(
        <Engine reduced lang="fr">
          <ScenePage received="reçu" read="lu" />
        </Engine>,
      );
    });

    expect(readScene()).toEqual({ word: 'lu', lit: ['0', '.2', '.24', '.44', '.54', '.9'], done: true });
  });

  it('turning motion off reads section tops before writing the scene', () => {
    const flushFrames = installFrameQueue();
    const { rerender } = render(
      <Engine reduced={false} lang="fr">
        <ScenePage received="reçu" read="lu" />
      </Engine>,
    );
    settleHalfway(flushFrames);
    const section = document.getElementById('identification');
    const rect = section.getBoundingClientRect();
    const seen = [];
    section.getBoundingClientRect = function recordingRect() {
      seen.push(this.classList.contains('is-done'));
      return rect;
    };

    act(() => {
      rerender(
        <Engine reduced lang="fr">
          <ScenePage received="reçu" read="lu" />
        </Engine>,
      );
    });

    expect(seen).toEqual([false]);
  });
});
