import '@testing-library/jest-dom/vitest';
import { afterEach, vi } from 'vitest';
import { installMedia } from './media.js';
import { cleanup } from '@testing-library/react';

// Also runs before `// @vitest-environment node` files, where no DOM global exists.
if (typeof window !== 'undefined') {
  // RTL sets this flag and registers its cleanup only when Vitest globals are on; they are off here.
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  window.scrollTo = vi.fn();
  Element.prototype.scrollIntoView = vi.fn();

  class IntersectionObserverStub {
    static instances = [];

    constructor(callback, options = {}) {
      this.callback = callback;
      this.options = options;
      this.nodes = new Set();
      IntersectionObserverStub.instances.push(this);
    }

    observe(node) {
      this.nodes.add(node);
    }

    unobserve(node) {
      this.nodes.delete(node);
    }

    disconnect() {
      this.nodes.clear();
    }

    takeRecords() {
      return [];
    }

    trigger(entries) {
      this.callback(entries, this);
    }
  }

  window.IntersectionObserver = IntersectionObserverStub;
  installMedia(window);

  afterEach(() => {
    cleanup();
    installMedia(window);
    localStorage.clear();
    const root = document.documentElement;
    root.removeAttribute('lang');
    root.removeAttribute('data-theme');
    root.removeAttribute('class');
    window.scrollTo.mockClear();
    Element.prototype.scrollIntoView.mockClear();
    IntersectionObserverStub.instances.length = 0;
  });
}
