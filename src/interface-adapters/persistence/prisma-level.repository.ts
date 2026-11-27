import type { ILevelRepository } from '../../application/ports/i-level-repository.js';
import { LevelConflictError } from '../../application/shared/application-error.js';
import type { ILevelContentPolicy } from '../../domain/levels/i-level-content-policy.js';
import { LevelDefinition } from '../../domain/levels/level-definition.js';
import type { GameId } from '../../domain/shared/game-id.js';
import type { PrismaClient } from '../../infrastructure/persistence/generated/client.js';
import { isUniqueViolation } from './prisma-errors.js';
import { toJsonObject } from './stored-json.js';

/**
 * Levels in the `levels` table. Its keys keep `(gameId, levelId)`, `(gameId, order)` and
 * `(gameId, revision)` unique, so of two admins saving at once only one write succeeds; the other
 * gets `LevelConflictError`.
 *
 * Adapter pattern: adapts the generated `PrismaClient` (the adaptee) to the `ILevelRepository` port (the target).
 */
export class PrismaLevelRepository implements ILevelRepository {
  constructor(private readonly db: PrismaClient) {}

  async findByGame(
    gameId: GameId,
    policy: ILevelContentPolicy,
  ): Promise<readonly LevelDefinition[]> {
    const rows = await this.db.level.findMany({
      where: { gameId: gameId.toString() },
      orderBy: { order: 'asc' },
    });
    return rows.map((row) =>
      LevelDefinition.restore({ ...row, content: toJsonObject(row.content) }, policy),
    );
  }

  async nextRevision(gameId: GameId): Promise<number> {
    const result = await this.db.level.aggregate({
      where: { gameId: gameId.toString() },
      _max: { revision: true },
    });
    return (result._max.revision ?? 0) + 1;
  }

  async save(level: LevelDefinition): Promise<void> {
    const snapshot = level.toSnapshot();
    try {
      await this.db.level.upsert({
        where: { gameId_levelId: { gameId: snapshot.gameId, levelId: snapshot.levelId } },
        create: snapshot,
        update: snapshot,
      });
    } catch (error) {
      if (error instanceof Error && isUniqueViolation(error)) throw new LevelConflictError();
      throw error;
    }
  }
}
