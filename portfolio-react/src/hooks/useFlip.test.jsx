import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useRef } from 'react';
import { act } from '@testing-library/react';
import { setMedia } from '../../test/media.js';
import { renderWithProviders } from '../../test/render.jsx';
import { useFlip } from './useFlip.js';

const CARDS = [
  { id: 'c', type: 'freelance' },
  { id: 'a', type: 'personal' },
  { id: 'b', type: 'personal' },
];

const originalAnimate = Element.prototype.animate;
let animate;

function FlipList({ type }) {
  const listRef = useRef(null);
  useFlip(listRef, type);
  return (
    <ul ref={listRef}>
      {CARDS.map((card) => (
        <li key={card.id} hidden={!(type === 'all' || card.type === type)}>
          {card.id}
        </li>
      ))}
    </ul>
  );
}

// Each visible card sits 100 px below the previous visible one, so a filter change moves cards.
function stubSlotRects() {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function rect() {
    const visible = this.parentElement ? [...this.parentElement.children].filter((node) => !node.hidden) : [];
    const top = Math.max(0, visible.indexOf(this)) * 100;
    return { top, bottom: top + 80, left: 0, right: 300, width: 300, height: 80, x: 0, y: top };
  });
}

function changeFilter(from, to) {
  const view = renderWithProviders(<FlipList type={from} />);
  act(() => view.rerender(<FlipList type={to} />));
}

const TIMING = { duration: 640, easing: 'cubic-bezier(.16, 1, .3, 1)' };

const enter = (delay) => [
  [
    { opacity: 0, transform: 'translateY(16px) scale(.97)' },
    { opacity: 1, transform: 'none' },
  ],
  { ...TIMING, delay, fill: 'backwards' },
];

function animateCalls() {
  return animate.mock.calls.map((args, i) => [animate.mock.contexts[i].textContent, ...args]);
}

function revealedIds() {
  return [...document.querySelectorAll('li.in')].map((card) => card.textContent);
}

function keyframeKeys(keyframes) {
  const frames = Array.isArray(keyframes) ? keyframes : [keyframes];
  return frames.flatMap((frame) => Object.keys(frame));
}

function setMotionTokens(duration, easing) {
  document.documentElement.style.setProperty('--d-reveal', duration);
  document.documentElement.style.setProperty('--ease-out', easing);
}

function removeMotionTokens() {
  document.documentElement.style.removeProperty('--d-reveal');
  document.documentElement.style.removeProperty('--ease-out');
}

// No token stylesheet is loaded in jsdom, so without these the hook would never animate.
beforeEach(() => {
  animate = vi.fn(() => ({ cancel() {}, finished: Promise.resolve() }));
  Element.prototype.animate = animate;
  stubSlotRects();
  setMotionTokens('640ms', 'cubic-bezier(.16, 1, .3, 1)');
});

afterEach(() => {
  if (originalAnimate === undefined) delete Element.prototype.animate;
  else Element.prototype.animate = originalAnimate;
  removeMotionTokens();
});

describe('useFlip', () => {
  it('does nothing under reduced motion', () => {
    localStorage.setItem('motion', 'off');

    changeFilter('personal', 'all');

    expect(animate).not.toHaveBeenCalled();
  });

  it('animates transform and opacity only', () => {
    changeFilter('personal', 'all');

    const keys = animate.mock.calls.flatMap(([keyframes]) => keyframeKeys(keyframes));
    expect(animate).toHaveBeenCalled();
    expect(keys.filter((key) => key !== 'transform' && key !== 'opacity')).toEqual([]);
  });

  it('takes duration and easing from the motion tokens', () => {
    setMotionTokens('123ms', 'linear');

    changeFilter('personal', 'all');

    const timings = animate.mock.calls.map(([, options]) => [options.duration, options.easing]);
    expect(timings).toEqual([
      [123, 'linear'],
      [123, 'linear'],
      [123, 'linear'],
    ]);
  });

  it('reads motion tokens whose computed value keeps surrounding whitespace', () => {
    vi.spyOn(window, 'getComputedStyle').mockReturnValue({
      getPropertyValue: (name) => ({ '--d-reveal': ' 123ms ', '--ease-out': ' linear ' })[name] ?? '',
    });

    changeFilter('personal', 'all');

    expect(animate.mock.calls.map(([, options]) => [options.duration, options.easing])).toEqual([
      [123, 'linear'],
      [123, 'linear'],
      [123, 'linear'],
    ]);
  });

  it('does nothing without the motion tokens', () => {
    removeMotionTokens();

    changeFilter('personal', 'all');

    expect(animate).not.toHaveBeenCalled();
  });

  it('does nothing without the easing token', () => {
    document.documentElement.style.removeProperty('--ease-out');

    changeFilter('personal', 'all');

    expect(animate).not.toHaveBeenCalled();
  });

  it('does nothing with a zero duration', () => {
    setMotionTokens('0ms', 'cubic-bezier(.16, 1, .3, 1)');

    changeFilter('personal', 'all');

    expect(animate).not.toHaveBeenCalled();
  });

  it('does nothing when the duration is not in milliseconds', () => {
    setMotionTokens('.64s', 'cubic-bezier(.16, 1, .3, 1)');

    changeFilter('personal', 'all');

    expect(animate).not.toHaveBeenCalled();
  });

  it('a filter change adds in to every shown card', () => {
    changeFilter('all', 'personal');

    expect(revealedIds()).toEqual(['a', 'b']);
  });

  it('adds in under reduced motion too', () => {
    localStorage.setItem('motion', 'off');

    changeFilter('all', 'personal');

    expect(revealedIds()).toEqual(['a', 'b']);
  });

  it('a motion change adds no in', () => {
    renderWithProviders(<FlipList type="all" />);

    act(() => setMedia({ reduce: true }));

    expect(revealedIds()).toEqual([]);
  });

  it('adds no in at mount', () => {
    renderWithProviders(<FlipList type="personal" />);

    expect(revealedIds()).toEqual([]);
  });

  it('moves the kept cards from their old slot', () => {
    changeFilter('personal', 'all');

    expect(animateCalls().filter(([id]) => id !== 'c')).toEqual([
      ['a', [{ transform: 'translate(0px, -100px)' }, { transform: 'none' }], TIMING],
      ['b', [{ transform: 'translate(0px, -100px)' }, { transform: 'none' }], TIMING],
    ]);
  });

  it('fades the new cards in, staggered by 60 ms', () => {
    changeFilter('freelance', 'all');

    expect(animateCalls()).toEqual([
      ['a', ...enter(60)],
      ['b', ...enter(120)],
    ]);
  });

  it('a card the filter hides takes no stagger slot', () => {
    changeFilter('freelance', 'personal');

    expect(animate.mock.calls.map(([, options], i) => [animate.mock.contexts[i].textContent, options.delay])).toEqual([
      ['a', 0],
      ['b', 60],
    ]);
  });

  it('a card moving across columns starts from its old column', () => {
    // Two columns 320 px apart, rows 100 px apart.
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function rect() {
      const i = Math.max(0, [...this.parentElement.children].filter((node) => !node.hidden).indexOf(this));
      const left = (i % 2) * 320;
      const top = Math.floor(i / 2) * 100;
      return { top, bottom: top + 80, left, right: left + 300, width: 300, height: 80, x: left, y: top };
    });

    changeFilter('personal', 'all');

    // a goes from slot 0 (0, 0) to slot 1 (320, 0); b from slot 1 (320, 0) to slot 2 (0, 100).
    expect(animate.mock.calls.slice(1).map(([keyframes]) => keyframes[0].transform)).toEqual([
      'translate(-320px, 0px)',
      'translate(320px, -100px)',
    ]);
  });

  it('a shift of half a pixel or less is not animated', () => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function rect() {
      const visible = [...this.parentElement.children].filter((node) => !node.hidden);
      const top = visible.indexOf(this) * 0.5;
      return { top, bottom: top + 80, left: 0, right: 300, width: 300, height: 80, x: 0, y: top };
    });

    changeFilter('personal', 'all');

    expect(animate.mock.contexts.map((card) => card.textContent)).toEqual(['c']);
  });

  it('the cards the new filter hides stay hidden after the measurement', () => {
    changeFilter('all', 'personal');

    expect([...document.querySelectorAll('li')].map((card) => card.hidden)).toEqual([true, false, false]);
  });

  it('does nothing and raises nothing without Web Animations', () => {
    delete Element.prototype.animate;

    changeFilter('personal', 'all');

    expect([...document.querySelectorAll('li')].map((card) => card.hidden)).toEqual([false, false, false]);
  });
});
