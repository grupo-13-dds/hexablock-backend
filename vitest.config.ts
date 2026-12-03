import { defineConfig } from 'vitest/config';

// Unit tests: no network, no database. Grouped by behavior under test/unit/ (AGENTS.md, "Tests").
export default defineConfig({
  test: {
    include: ['test/unit/**/*.spec.ts'],
    coverage: {
      provider: 'v8',
      // The threshold applies to the layers that hold the business logic.
      include: ['src/domain/**/*.ts', 'src/application/**/*.ts'],
      reporter: ['text', 'lcov'],
      thresholds: { lines: 80, functions: 80, branches: 80, statements: 80 },
    },
  },
});
