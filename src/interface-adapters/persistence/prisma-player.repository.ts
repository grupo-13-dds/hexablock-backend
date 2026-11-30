import type { IPlayerRepository } from '../../application/ports/i-player-repository.js';
import {
  EmailAlreadyRegisteredError,
  UsernameTakenError,
} from '../../application/shared/application-error.js';
import type { Email } from '../../domain/identity/email.js';
import { Player } from '../../domain/identity/player.js';
import type { Username } from '../../domain/identity/username.js';
import type { PrismaClient } from '../../infrastructure/persistence/generated/client.js';
import { isUniqueViolation } from './prisma-errors.js';

/**
 * Player accounts in the `players` table. Its unique indexes reject a second email or username.
 *
 * Adapter pattern: adapts the generated `PrismaClient` (the adaptee) to the `IPlayerRepository` port (the target).
 */
export class PrismaPlayerRepository implements IPlayerRepository {
  constructor(private readonly db: PrismaClient) {}

  async findByEmail(email: Email): Promise<Player | null> {
    const row = await this.db.player.findUnique({ where: { email: email.toString() } });
    return row === null ? null : Player.restore(row);
  }

  async existsByUsername(username: Username): Promise<boolean> {
    return (await this.db.player.count({ where: { username: username.toString() } })) > 0;
  }

  async save(player: Player): Promise<void> {
    const snapshot = player.toSnapshot();
    try {
      await this.db.player.upsert({
        where: { id: snapshot.id },
        create: snapshot,
        update: { role: snapshot.role, passwordHash: snapshot.passwordHash },
      });
    } catch (error) {
      if (!(error instanceof Error) || !isUniqueViolation(error)) throw error;
      // Another registration with the same email or username won the race; say which one.
      const emailTaken = await this.db.player.count({
        where: { email: snapshot.email, id: { not: snapshot.id } },
      });
      throw emailTaken > 0 ? new EmailAlreadyRegisteredError() : new UsernameTakenError();
    }
  }
}
