import type { OnModuleDestroy } from '@nestjs/common';

import type { PrismaClient } from './generated/client.js';

/** Holds the one Prisma client of the app and closes it when Nest shuts the app down. */
export class DatabaseConnection implements OnModuleDestroy {
  constructor(readonly client: PrismaClient) {}

  async onModuleDestroy(): Promise<void> {
    await this.client.$disconnect();
  }
}
