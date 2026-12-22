import '@testing-library/jest-dom/vitest';

const isBrowser = typeof window !== 'undefined' && typeof document !== 'undefined';

// jsdom lacks matchMedia, which the theme provider uses.
if (isBrowser && !window.matchMedia) {
  window.matchMedia = (query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  });
}

// Provide a no-op ResizeObserver for chart/flow components under jsdom.
if (!globalThis.ResizeObserver) {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}
