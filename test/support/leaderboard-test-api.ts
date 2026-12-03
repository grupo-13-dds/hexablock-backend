import { expect } from 'vitest';

import { GetLeaderboardUseCase } from '../../src/application/leaderboard/get-leaderboard.use-case.js';
import type { LeaderboardView } from '../../src/application/leaderboard/leaderboard.view.js';
import type { MetricValues } from '../../src/domain/progress/metric-name.js';
import { InMemoryLeaderboardReader, type StoredBest } from '../fakes/in-memory-repositories.js';
import { GameCatalogMother } from './game-catalog-mother.js';

/** One player's saved best. `day` is the day of November it was achieved (1 by default). */
export interface PlayerBest {
  readonly player: string;
  readonly metrics: MetricValues;
  readonly day?: number;
}

type ErrorType = new (...args: never[]) => Error;

/**
 * Testing API for the leaderboard (GetLeaderboardUseCase).
 * It is the only place that knows how the use case and its reader are built. `given...` sets the
 * saved bests, `when...` asks for one leaderboard and keeps its answer or its error, `then...` checks them.
 */
export class LeaderboardTestApi {
  private readonly bests: StoredBest[] = [];
  private answer: LeaderboardView | null = null;
  private failure: Error | null = null;

  /** Bests saved in `gameId`, overall (`levelId` = `null`) or in one level. */
  givenTheBests(gameId: string, levelId: string | null, ...bests: readonly PlayerBest[]): this {
    for (const best of bests) {
      this.bests.push({
        gameId,
        levelId,
        row: {
          playerId: best.player,
          username: best.player,
          metrics: best.metrics,
          achievedAt: new Date(Date.UTC(2026, 10, best.day ?? 1, 10)),
        },
      });
    }
    return this;
  }

  async whenSomeoneAsksForTheLeaderboard(
    gameId: string,
    levelId: string | null,
    limit = 10,
  ): Promise<this> {
    const leaderboard = new GetLeaderboardUseCase(
      new InMemoryLeaderboardReader(this.bests),
      GameCatalogMother.registered(),
    );
    try {
      this.answer = await leaderboard.execute({ gameId, levelId, limit });
    } catch (error) {
      if (!(error instanceof Error)) throw error;
      this.failure = error;
    }
    return this;
  }

  /** The players in the answer, from position 1 down. */
  thenTheTopIs(...players: readonly string[]): this {
    const entries = this.answered().entries.map((entry) => [entry.position, entry.username]);
    expect(entries).toEqual(players.map((player, index) => [index + 1, player]));
    return this;
  }

  thenItFailsWith(errorType: ErrorType): this {
    expect(this.failure).toBeInstanceOf(errorType);
    return this;
  }

  private answered(): LeaderboardView {
    if (this.answer === null) {
      throw new Error(`The request gave no answer: ${this.failure?.message ?? 'it never ran'}`);
    }
    return this.answer;
  }
}
