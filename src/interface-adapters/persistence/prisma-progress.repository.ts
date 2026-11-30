import type { IProgressRepository } from '../../application/ports/i-progress-repository.js';
import { ConcurrentUpdateError } from '../../application/shared/application-error.js';
import { Progress } from '../../domain/progress/progress.js';
import type { GameId } from '../../domain/shared/game-id.js';
import type { PlayerId } from '../../domain/shared/player-id.js';
import type { PrismaClient } from '../../infrastructure/persistence/generated/client.js';
import { isUniqueViolation } from './prisma-errors.js';
import { toMetricValues } from './stored-json.js';

/**
 * Progress in two tables: `progresses` holds its version, `personal_bests` one row per stage.
 * A save checks the version it read and replaces the old rows in one transaction, so a reader never
 * sees half of a sync, and of two syncs at once the second one gets `ConcurrentUpdateError`.
 *
 * Adapter pattern: adapts the generated `PrismaClient` (the adaptee) to the `IProgressRepository` port (the target).
 */
export class PrismaProgressRepository implements IProgressRepository {
  constructor(private readonly db: PrismaClient) {}

  async find(playerId: PlayerId, gameId: GameId): Promise<Progress | null> {
    const where = { playerId: playerId.toString(), gameId: gameId.toString() };
    const stored = await this.db.progress.findUnique({ where: { playerId_gameId: where } });
    if (stored === null) return null;
    const rows = await this.db.personalBest.findMany({ where });
    return Progress.restore({
      ...where,
      version: stored.version,
      bests: rows.map((row) => ({
        level: row.levelId,
        metrics: toMetricValues(row.metrics),
        achievedAt: row.achievedAt,
      })),
    });
  }

  async save(progress: Progress): Promise<void> {
    const { playerId, gameId, bests, version } = progress.toSnapshot();
    try {
      await this.db.$transaction(async (tx) => {
        if (version === 0) {
          // Never saved: a second sync that also read nothing breaks the primary key.
          await tx.progress.create({ data: { playerId, gameId, version: 1 } });
        } else {
          // The row lock makes a second sync wait, then find the version changed.
          const { count } = await tx.progress.updateMany({
            where: { playerId, gameId, version },
            data: { version: version + 1 },
          });
          if (count === 0) throw new ConcurrentUpdateError();
        }
        await tx.personalBest.deleteMany({ where: { playerId, gameId } });
        await tx.personalBest.createMany({
          data: bests.map((best) => ({
            playerId,
            gameId,
            levelId: best.level,
            metrics: best.metrics,
            achievedAt: best.achievedAt,
          })),
        });
      });
    } catch (error) {
      if (error instanceof Error && isUniqueViolation(error)) throw new ConcurrentUpdateError();
      throw error;
    }
  }
}
