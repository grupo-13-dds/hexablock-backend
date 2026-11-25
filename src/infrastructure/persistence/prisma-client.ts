import { PrismaPg } from '@prisma/adapter-pg';

import { PrismaClient } from './generated/client.js';

/** A Prisma client that talks to PostgreSQL through the `pg` driver adapter. */
export function createPrismaClient(connectionString: string): PrismaClient {
  return new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
}
