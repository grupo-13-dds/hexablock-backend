import type { MetricValues } from '../../domain/progress/metric-name.js';
import type { Stage } from '../../domain/progress/stage.js';
import type { GameId } from '../../domain/shared/game-id.js';

/** Which bests to read: one game, and one stage of it (overall or one level). */
export interface LeaderboardQuery {
  readonly gameId: GameId;
  readonly stage: Stage;
}

/** One player's best in the asked stage, as stored. Plain data, no behavior. */
export interface LeaderboardRow {
  readonly playerId: string;
  readonly username: string;
  readonly metrics: MetricValues;
  readonly achievedAt: Date;
}

/**
 * Reads the bests of many players at once. Read only: a leaderboard is a query across players.
 * It returns the rows unsorted; the use case orders them with the game's ranking, so the rule
 * of "better" lives in one place.
 */
export interface ILeaderboardReader {
  bestsAt(query: LeaderboardQuery): Promise<readonly LeaderboardRow[]>;
}
