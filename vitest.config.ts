import { defineConfig, configDefaults } from 'vitest/config';

export default defineConfig({
  test: {
    // The harness package uses the built-in node:test runner (see packages/harness).
    exclude: [...configDefaults.exclude, 'packages/harness/**', '**/dist/**'],
  },
});
