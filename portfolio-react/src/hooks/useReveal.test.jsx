import { afterEach, describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { useReveal } from './useReveal.js';

const ObserverStub = window.IntersectionObserver;

function RevealPage() {
  useReveal();
  return (
    <>
      <header data-reveal>head</header>
      <article data-reveal>tile</article>
      <article data-reveal>card</article>
    </>
  );
}

afterEach(() => {
  window.IntersectionObserver = ObserverStub;
});

describe('useReveal', () => {
  it('reveals everything without IntersectionObserver', () => {
    delete window.IntersectionObserver;

    render(<RevealPage />);

    const hidden = [...document.querySelectorAll('[data-reveal]')].filter((node) => !node.classList.contains('in'));
    expect(hidden.map((node) => node.textContent)).toEqual([]);
  });

  it('observes every reveal node with a 10 % bottom margin', () => {
    render(<RevealPage />);

    const [observer] = ObserverStub.instances;
    expect({
      count: ObserverStub.instances.length,
      rootMargin: observer.options.rootMargin,
      observed: [...observer.nodes].map((node) => node.textContent),
      revealed: document.querySelectorAll('.in').length,
    }).toEqual({ count: 1, rootMargin: '0px 0px -10% 0px', observed: ['head', 'tile', 'card'], revealed: 0 });
  });

  it('reveals an intersecting node once and stops observing it, leaving the others', () => {
    render(<RevealPage />);
    const [observer] = ObserverStub.instances;
    const [head, tile] = document.querySelectorAll('[data-reveal]');

    observer.trigger([
      { isIntersecting: false, target: tile },
      { isIntersecting: true, target: head },
    ]);

    expect({
      revealed: [...document.querySelectorAll('.in')].map((node) => node.textContent),
      observed: [...observer.nodes].map((node) => node.textContent),
    }).toEqual({ revealed: ['head'], observed: ['tile', 'card'] });
  });

  it('stops observing on unmount', () => {
    const { unmount } = render(<RevealPage />);
    const [observer] = ObserverStub.instances;

    unmount();

    expect(observer.nodes.size).toBe(0);
  });
});
