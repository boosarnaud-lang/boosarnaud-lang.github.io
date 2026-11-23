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
});
