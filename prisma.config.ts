// Prisma CLI settings (generate, migrate). Node does not load .env by itself: run the CLI through the
// npm scripts, which pass --env-file-if-exists=.env, or export DATABASE_URL in the shell.
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  // `prisma generate` needs no database, so a missing DATABASE_URL only fails the commands that connect.
  datasource: { url: process.env['DATABASE_URL'] ?? '' },
});
