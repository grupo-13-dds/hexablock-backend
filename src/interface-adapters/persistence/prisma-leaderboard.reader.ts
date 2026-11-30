import type {
  ILeaderboardReader,
  LeaderboardQuery,
  LeaderboardRow,
} from '../../application/ports/i-leaderboard-reader.js';
import type { PrismaClient } from '../../infrastructure/persistence/generated/client.js';
import { toMetricValues } from './stored-json.js';

/**
 * Reads the bests of every player in one stage of one game, with their usernames, unsorted.
 *
 * Adapter pattern: adapts the generated `PrismaClient` (the adaptee) to the `ILeaderboardReader` port (the target).
 */
export class PrismaLeaderboardReader implements ILeaderboardReader {
  constructor(private readonly db: PrismaClient) {}

  async bestsAt(query: LeaderboardQuery): Promise<readonly LeaderboardRow[]> {
    const rows = await this.db.personalBest.findMany({
      where: { gameId: query.gameId.toString(), levelId: query.stage.toSnapshot() },
      select: {
        playerId: true,
        metrics: true,
        achievedAt: true,
        player: { select: { username: true } },
      },
    });
    return rows.map((row) => ({
      playerId: row.playerId,
      username: row.player.username,
      metrics: toMetricValues(row.metrics),
      achievedAt: row.achievedAt,
    }));
  }
}
