import { defineConfig } from 'vitest/config';

// Database tests: the Prisma repositories against a real PostgreSQL (DATABASE_URL, migrated).
// The files share one database and empty its tables, so they run one after the other.
export default defineConfig({
  test: {
    include: ['test/db/**/*.db-spec.ts'],
    fileParallelism: false,
  },
});
