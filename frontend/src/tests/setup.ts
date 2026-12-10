import '@testing-library/jest-dom/vitest';

// Mock IntersectionObserver for Framer Motion whileInView in jsdom
class MockIntersectionObserver implements IntersectionObserver {
  readonly root: Element | Document | null = null;
  readonly rootMargin: string = '';
  readonly thresholds: ReadonlyArray<number> = [];
  disconnect(): void {}
  observe(): void {}
  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }
  unobserve(): void {}
}

globalThis.IntersectionObserver = MockIntersectionObserver;

// Mock window.scrollTo for ScrollToTop in jsdom
window.scrollTo = () => {};
