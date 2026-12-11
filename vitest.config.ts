import { defineConfig } from 'vitest/config';

// Unit tests: no network, no database. Grouped by behavior under test/unit/ (AGENTS.md, "Tests").
export default defineConfig({
  test: {
    include: ['test/unit/**/*.spec.ts'],
    coverage: {
      provider: 'v8',
      // The report shows all of src/; the generated Prisma client is not our code.
      include: ['src/**/*.ts'],
      exclude: ['src/infrastructure/persistence/generated/**'],
      reporter: ['text', 'lcov'],
      // The floor applies only to the layers that hold the business logic.
      thresholds: {
        'src/domain/**/*.ts': { lines: 80, functions: 80, branches: 80, statements: 80 },
        'src/application/**/*.ts': { lines: 80, functions: 80, branches: 80, statements: 80 },
      },
    },
  },
});
