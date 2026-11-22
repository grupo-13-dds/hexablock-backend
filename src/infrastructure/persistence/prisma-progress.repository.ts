import type { IProgressRepository } from '../../application/ports/i-progress-repository.js';
import { Progress } from '../../domain/progress/progress.js';
import type { GameId } from '../../domain/shared/game-id.js';
import type { PlayerId } from '../../domain/shared/player-id.js';
import type { PrismaClient } from './generated/client.js';
import { toMetricValues } from './stored-json.js';

/**
 * Progress in the `personal_bests` table, one row per stage. A progress is saved whole: its old rows
 * are replaced in one transaction, so a reader never sees half of a sync.
 */
export class PrismaProgressRepository implements IProgressRepository {
  constructor(private readonly db: PrismaClient) {}

  async find(playerId: PlayerId, gameId: GameId): Promise<Progress | null> {
    const rows = await this.db.personalBest.findMany({
      where: { playerId: playerId.toString(), gameId: gameId.toString() },
    });
    if (rows.length === 0) return null;
    return Progress.restore({
      playerId: playerId.toString(),
      gameId: gameId.toString(),
      bests: rows.map((row) => ({
        level: row.levelId,
        metrics: toMetricValues(row.metrics),
        achievedAt: row.achievedAt,
      })),
    });
  }

  async save(progress: Progress): Promise<void> {
    const { playerId, gameId, bests } = progress.toSnapshot();
    await this.db.$transaction([
      this.db.personalBest.deleteMany({ where: { playerId, gameId } }),
      this.db.personalBest.createMany({
        data: bests.map((best) => ({
          playerId,
          gameId,
          levelId: best.level,
          metrics: best.metrics,
          achievedAt: best.achievedAt,
        })),
      }),
    ]);
  }
}
