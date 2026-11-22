// Shared setup of the database tests: one Prisma client on DATABASE_URL, and a way to start each test empty.
import { createPrismaClient } from '../../src/infrastructure/persistence/prisma-client.js';
import type { PrismaClient } from '../../src/infrastructure/persistence/generated/client.js';

export function connect(): PrismaClient {
  const url = process.env['DATABASE_URL'];
  if (url === undefined || url.length === 0) {
    throw new Error('DATABASE_URL is not set: start PostgreSQL and copy .env.example to .env.');
  }
  return createPrismaClient(url);
}

export async function emptyTables(db: PrismaClient): Promise<void> {
  await db.$executeRawUnsafe(
    'TRUNCATE TABLE personal_bests, progresses, levels, players RESTART IDENTITY CASCADE',
  );
}
