import { defineConfig } from 'vitest/config';

// End-to-end tests: start the Nest app and call it over HTTP.
export default defineConfig({
  test: {
    include: ['test/e2e/**/*.e2e-spec.ts'],
  },
});
