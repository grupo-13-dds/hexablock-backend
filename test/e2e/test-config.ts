import type { AppConfig } from '../../src/infrastructure/config.js';

/**
 * Config for tests that start the real AppModule without a database. Prisma connects on the first
 * query only, so tests that stop before the database never use this URL. One test in
 * app-module.e2e-spec.ts relies on it being unreachable, to get a 500.
 */
export const TEST_CONFIG: AppConfig = {
  port: 0,
  databaseUrl: 'postgresql://unused:unused@127.0.0.1:1/unused',
  jwtSecret: 'a-test-secret-that-is-long-enough-for-hs256',
};
