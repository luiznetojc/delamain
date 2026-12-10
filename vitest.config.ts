import { defineConfig, configDefaults } from 'vitest/config';

export default defineConfig({
  test: {
    // The harness uses node:test (packages/harness); evals/ holds hidden acceptance tests
    // that only run inside agent workspaces (evals/quality/run.mjs).
    exclude: [...configDefaults.exclude, 'packages/harness/**', '**/dist/**', 'packages/cli/release/**', 'evals/**'],
  },
});
