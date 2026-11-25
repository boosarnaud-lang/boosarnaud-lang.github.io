import { describe, expect, it, vi } from 'vitest';
import { act, render } from '@testing-library/react';
import { setMedia } from '../../test/media.js';
import { useMediaQuery } from './useMediaQuery.js';

const MQ_DARK = '(prefers-color-scheme: dark)';
const MQ_REDUCE = '(prefers-reduced-motion: reduce)';

function trackChangeListeners() {
  const active = new Set();
  const original = window.matchMedia;
  vi.spyOn(window, 'matchMedia').mockImplementation((query) => {
    const list = original(query);
    const add = list.addEventListener;
    const remove = list.removeEventListener;
    list.addEventListener = (type, listener) => {
      if (type === 'change') active.add(listener);
      add(type, listener);
    };
    list.removeEventListener = (type, listener) => {
      if (type === 'change') active.delete(listener);
      remove(type, listener);
    };
    return list;
  });
  return active;
}

describe('useMediaQuery', () => {
  it('re-renders on change and unsubscribes on unmount', () => {
    const active = trackChangeListeners();
    const renders = [];
    function Probe() {
      renders.push(useMediaQuery(MQ_DARK));
      return null;
    }

    const { unmount } = render(<Probe />);
    act(() => setMedia({ dark: true }));
    unmount();
    act(() => setMedia({ dark: false }));

    expect({ renders, listeners: active.size }).toEqual({ renders: [false, true], listeners: 0 });
  });

  it('returns false without subscribing when matchMedia is missing', () => {
    window.matchMedia = undefined;
    const renders = [];
    function Probe() {
      renders.push(useMediaQuery(MQ_DARK));
      return null;
    }

    render(<Probe />);

    expect(renders).toEqual([false]);
  });

  it('follows a changed query on its next change event', () => {
    const renders = [];
    function Probe({ query }) {
      renders.push(useMediaQuery(query));
      return null;
    }

    const { rerender } = render(<Probe query={MQ_DARK} />);
    rerender(<Probe query={MQ_REDUCE} />);
    act(() => setMedia({ reduce: true }));

    expect(renders).toEqual([false, false, true]);
  });
});
