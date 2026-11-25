// Vitest browser environment emulation: attach same-site Origin to simulate real browser fetch
const originalFetch = globalThis.fetch;

globalThis.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
  const options = init || {};
  const headers = new Headers(options.headers || {});
  
  // Emulate browser behavior: JavaScript fetch from browser page attaches same-site Origin
  if (!headers.has('Origin') && !headers.has('origin')) {
    headers.set('Origin', 'http://localhost:3001');
  }

  return originalFetch(input, {
    ...options,
    headers
  });
};
