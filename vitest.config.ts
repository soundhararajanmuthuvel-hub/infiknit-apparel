import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    setupFiles: ['./packages/shared/test/setup.ts'],
    testTimeout: 20000
  }
});
