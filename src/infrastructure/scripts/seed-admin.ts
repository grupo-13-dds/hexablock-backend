// Entry point of `npm run db:seed-admin`: makes the account in ADMIN_EMAIL an admin.
// It runs from dist/, so build first; npm passes .env through --env-file-if-exists.
import { PrismaPlayerRepository } from '../../interface-adapters/persistence/prisma-player.repository.js';
import { createPrismaClient } from '../persistence/prisma-client.js';
import { promoteToAdmin } from './promote-to-admin.js';

async function seedAdmin(): Promise<void> {
  const url = process.env['DATABASE_URL'] ?? '';
  const email = process.env['ADMIN_EMAIL'] ?? '';
  if (url === '' || email === '') throw new Error('Set DATABASE_URL and ADMIN_EMAIL.');
  const db = createPrismaClient(url);
  try {
    await promoteToAdmin(new PrismaPlayerRepository(db), email);
    process.stdout.write(`${email} is now an admin.\n`);
  } finally {
    await db.$disconnect();
  }
}

try {
  await seedAdmin();
} catch (error) {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
}
