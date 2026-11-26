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

// A frame queue that counts requests and honours cancelAnimationFrame.
function installCountingFrames() {
  const queue = new Map();
  let next = 0;
  let requests = 0;
  vi.stubGlobal('requestAnimationFrame', (callback) => {
    next += 1;
    requests += 1;
    queue.set(next, callback);
    return next;
  });
  vi.stubGlobal('cancelAnimationFrame', (id) => queue.delete(id));
  return {
    pending: () => queue.size,
    requests: () => requests,
    flush() {
      for (let frames = 0; queue.size > 0 && frames < 500; frames += 1) {
        const [id, callback] = queue.entries().next().value;
        queue.delete(id);
        callback(performance.now());
      }
    },
  };
}

function TrackPage() {
  return (
    <>
      <section id="haut" data-section="haut" />
      <section id="identification" data-pin data-section="identification">
        <article className="idcard" data-on="0">
          <span data-s="st" data-received="reçu" data-read="lu">
            reçu
          </span>
        </article>
        <span className="beam" data-range=".4,.6" />
        <b data-count=".4,.6" data-target="42">
          0
        </b>
        <span className="pill" data-on=".9" />
      </section>
      <section id="chaine" data-cross data-section="chaine" />
    </>
  );
}

// Pin progress p: -top / (height - vh) with height - vh = 1000. Stubbed on the prototype so it holds at mount.
function pinAt(p) {
  const top = -1000 * p;
  const height = window.innerHeight + 1000;
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function rect() {
    if (this.id !== 'identification') return { top: 5000, bottom: 5600, left: 0, right: 1024, width: 1024, height: 600, x: 0, y: 5000 };
    return { top, bottom: top + height, left: 0, right: 1024, width: 1024, height, x: 0, y: top };
  });
}

function readTrack() {
  const section = document.getElementById('identification');
  const card = section.querySelector('.idcard');
  return {
    lit: [...section.querySelectorAll('[data-on].on')].map((node) => node.dataset.on),
    t: section.querySelector('[data-range]').style.getPropertyValue('--t'),
    count: section.querySelector('[data-count]').textContent,
    scan: card.style.getPropertyValue('--scan'),
    read: card.classList.contains('read'),
    word: section.querySelector('[data-s="st"]').textContent,
    done: section.classList.contains('is-done'),
  };
}

// A `document.fonts` whose `ready` settles when the test says so; the caller deletes it in `finally`.
function stubFonts() {
  let resolve;
  const ready = new Promise((settle) => {
    resolve = settle;
  });
  Object.defineProperty(document, 'fonts', { configurable: true, value: { ready } });
  return {
    async settle() {
      resolve();
      await ready;
    },
  };
}

function scrollTo(p, frames, type = 'scroll') {
  pinAt(p);
  act(() => {
    window.dispatchEvent(new Event(type));
    frames.flush();
  });
}

describe('useScrollEngine on a pinned track', () => {
  it('writes ranges, counters, scan and read state at mount', () => {
    const frames = installCountingFrames();
    pinAt(0.5);

    render(
      <Engine reduced={false}>
        <TrackPage />
      </Engine>,
    );
    act(() => frames.flush());

    expect(readTrack()).toEqual({ lit: ['0'], t: '0.500', count: '21', scan: '1.000', read: true, word: 'lu', done: false });
  });

  it('a progress exactly at a threshold counts as reached', () => {
    const frames = installCountingFrames();
    pinAt(0);
    render(
      <Engine reduced={false}>
        <TrackPage />
      </Engine>,
    );
    act(() => frames.flush());
    const start = readTrack();
    scrollTo(0.06, frames);
    const scanning = readTrack();
    scrollTo(0.12, frames);
    const read = readTrack();
    scrollTo(0.9, frames);
    const done = readTrack();

    expect({
      start: [start.lit, start.scan, start.read, start.word],
      scanning: [scanning.scan, scanning.read],
      read: [read.read, read.word],
      done: [done.lit, done.done],
    }).toEqual({
      start: [['0'], '0.000', false, 'reçu'],
      scanning: ['0.500', false],
      read: [true, 'lu'],
      done: [['0', '.9'], true],
    });
  });

  it('a cross scene takes no pin state', () => {
    const frames = installCountingFrames();
    render(
      <Engine reduced>
        <TrackPage />
      </Engine>,
    );
    act(() => frames.flush());

    expect(document.getElementById('chaine').classList.contains('is-done')).toBe(false);
  });

  it('writes the document and hero progress', () => {
    const frames = installCountingFrames();
    const vh = window.innerHeight;
    vi.stubGlobal('scrollY', vh / 2);
    Object.defineProperty(document.documentElement, 'scrollHeight', { configurable: true, value: 3 * vh });
    try {
      render(
        <Engine reduced={false}>
          <TrackPage />
        </Engine>,
      );
      act(() => frames.flush());

      expect([
        document.documentElement.style.getPropertyValue('--doc'),
        document.getElementById('haut').style.getPropertyValue('--hp'),
      ]).toEqual(['0.2500', '0.500']);
    } finally {
      delete document.documentElement.scrollHeight;
      document.documentElement.style.removeProperty('--doc');
    }
  });

  it('requests one frame per burst of events and none once settled', () => {
    const frames = installCountingFrames();
    pinAt(0.5);
    render(
      <Engine reduced={false}>
        <TrackPage />
      </Engine>,
    );
    const atMount = frames.requests();
    act(() => {
      window.dispatchEvent(new Event('scroll'));
      window.dispatchEvent(new Event('scroll'));
    });
    const afterBurst = frames.requests();
    act(() => frames.flush());

    expect({ atMount, afterBurst, pending: frames.pending() }).toEqual({ atMount: 1, afterBurst: 1, pending: 0 });
  });

  it('listens to scroll passively', () => {
    installCountingFrames();
    const add = vi.spyOn(window, 'addEventListener');

    render(
      <Engine reduced={false}>
        <TrackPage />
      </Engine>,
    );

    expect(add.mock.calls.filter(([type]) => type === 'scroll').map(([, , options]) => options)).toEqual([
      { passive: true },
    ]);
  });

  it('a resize re-measures the scene', () => {
    const frames = installCountingFrames();
    pinAt(0);
    render(
      <Engine reduced={false}>
        <TrackPage />
      </Engine>,
    );
    act(() => frames.flush());

    scrollTo(0.5, frames, 'resize');

    expect(readTrack().count).toBe('21');
  });

  it('a frame still pending when motion turns off does not undo the final scene', () => {
    const frames = installCountingFrames();
    pinAt(0);
    const { rerender } = render(
      <Engine reduced={false}>
        <TrackPage />
      </Engine>,
    );
    act(() => frames.flush());
    pinAt(0.5);
    act(() => window.dispatchEvent(new Event('scroll')));

    act(() =>
      rerender(
        <Engine reduced>
          <TrackPage />
        </Engine>,
      ),
    );
    act(() => frames.flush());

    expect(readTrack()).toEqual({ lit: ['0', '.9'], t: '1.000', count: '42', scan: '1.000', read: true, word: 'lu', done: true });
  });

  it.each(['scroll', 'resize'])('a %s after motion turns off does not undo the final scene', (type) => {
    const frames = installCountingFrames();
    pinAt(0.5);
    const { rerender } = render(
      <Engine reduced={false}>
        <TrackPage />
      </Engine>,
    );
    act(() => frames.flush());

    act(() =>
      rerender(
        <Engine reduced>
          <TrackPage />
        </Engine>,
      ),
    );
    act(() => {
      window.dispatchEvent(new Event(type));
      frames.flush();
    });

    expect(readTrack()).toEqual({ lit: ['0', '.9'], t: '1.000', count: '42', scan: '1.000', read: true, word: 'lu', done: true });
  });

  it('a font load runs a frame without scroll or resize', async () => {
    const frames = installCountingFrames();
    const fonts = stubFonts();
    try {
      pinAt(0);
      render(
        <Engine reduced={false}>
          <TrackPage />
        </Engine>,
      );
      act(() => frames.flush());
      // Stands for the `static` the font measure of usePinFit adds when the content outgrows the stage.
      document.getElementById('identification').classList.add('static');

      await act(async () => fonts.settle());
      act(() => frames.flush());

      expect(readTrack()).toEqual({ lit: ['0', '.9'], t: '1.000', count: '42', scan: '1.000', read: true, word: 'lu', done: true });
    } finally {
      delete document.fonts;
    }
  });

  it('a font load that settles after unmount requests no frame', async () => {
    const frames = installCountingFrames();
    const fonts = stubFonts();
    try {
      pinAt(0);
      const { unmount } = render(
        <Engine reduced={false}>
          <TrackPage />
        </Engine>,
      );
      act(() => frames.flush());
      unmount();
      const before = frames.requests();

      await act(async () => fonts.settle());

      expect(frames.requests()).toBe(before);
    } finally {
      delete document.fonts;
    }
  });
});
