import { describe, expect, it } from 'vitest';

import { GetLeaderboardUseCase } from '../../../../src/application/leaderboard/get-leaderboard.use-case.js';
import { InvalidInputError } from '../../../../src/application/shared/application-error.js';
import {
  GameCatalog,
  GameHasNoLevelsError,
  UnknownGameError,
} from '../../../../src/domain/variants/game-catalog.js';
import { REGISTERED_VARIANTS } from '../../../../src/domain/variants/registered-variants.js';
import {
  InMemoryLeaderboardReader,
  type StoredBest,
} from '../../../fakes/in-memory-repositories.js';

const EARLY = new Date('2026-11-01T10:00:00Z');
const LATE = new Date('2026-11-02T10:00:00Z');

function best(
  gameId: string,
  levelId: string | null,
  playerId: string,
  metrics: Readonly<Record<string, number>>,
  achievedAt: Date,
): StoredBest {
  return { gameId, levelId, row: { playerId, username: playerId, metrics, achievedAt } };
}

function leaderboard(bests: readonly StoredBest[]): GetLeaderboardUseCase {
  return new GetLeaderboardUseCase(
    new InMemoryLeaderboardReader(bests),
    new GameCatalog(REGISTERED_VARIANTS),
  );
}

describe('GetLeaderboardUseCase', () => {
  it('should_rank_with_variant_criteria_when_leaderboard_is_requested', async () => {
    // Arrange: in a Fit level, more stars first, then less time.
    const useCase = leaderboard([
      best('fit', 'fit-01', 'ana', { stars: 2, elapsedMs: 10000 }, EARLY),
      best('fit', 'fit-01', 'bea', { stars: 3, elapsedMs: 50000 }, EARLY),
      best('fit', 'fit-01', 'cai', { stars: 3, elapsedMs: 20000 }, EARLY),
      best('fit', 'fit-02', 'dan', { stars: 3, elapsedMs: 1000 }, EARLY),
    ]);

    // Act
    const view = await useCase.execute({ gameId: 'fit', levelId: 'fit-01', limit: 10 });

    // Assert
    expect(view.entries.map((entry) => [entry.position, entry.username])).toEqual([
      [1, 'cai'],
      [2, 'bea'],
      [3, 'ana'],
    ]);
  });

  it('should_put_first_who_achieved_it_first_when_marks_tie', async () => {
    // Arrange
    const useCase = leaderboard([
      best('lines', null, 'late', { score: 500 }, LATE),
      best('lines', null, 'early', { score: 500 }, EARLY),
      best('lines', null, 'zed', { score: 500 }, EARLY),
    ]);

    // Act
    const view = await useCase.execute({ gameId: 'lines', levelId: null, limit: 10 });

    // Assert: same mark and same time fall back to the player id, so the order never changes.
    expect(view.entries.map((entry) => entry.username)).toEqual(['early', 'zed', 'late']);
  });

  it('should_return_only_the_top_when_limit_is_smaller_than_the_players', async () => {
    // Arrange
    const useCase = leaderboard([
      best('merge', null, 'a', { score: 1 }, EARLY),
      best('merge', null, 'b', { score: 3 }, EARLY),
      best('merge', null, 'c', { score: 2 }, EARLY),
    ]);

    // Act
    const view = await useCase.execute({ gameId: 'merge', levelId: null, limit: 2 });

    // Assert
    expect(view.entries.map((entry) => entry.username)).toEqual(['b', 'c']);
    expect(view.entries[0]?.achievedAt).toBe(EARLY.toISOString());
  });

  it('should_fail_with_game_has_no_levels_when_level_leaderboard_is_requested_for_a_game_without_levels', async () => {
    // Arrange
    const useCase = leaderboard([]);

    // Act and Assert
    await expect(useCase.execute({ gameId: 'lines', levelId: 'x', limit: 10 })).rejects.toThrow(
      GameHasNoLevelsError,
    );
  });

  it('should_fail_with_unknown_game_when_the_game_does_not_exist_and_the_level_id_is_invalid', async () => {
    // Arrange
    const useCase = leaderboard([]);

    // Act and Assert
    await expect(useCase.execute({ gameId: 'chess', levelId: '', limit: 10 })).rejects.toThrow(
      UnknownGameError,
    );
  });

  it.each([0, -1, 2.5])('should_reject_request_when_limit_is_%s', async (limit) => {
    // Arrange
    const useCase = leaderboard([]);

    // Act and Assert
    await expect(useCase.execute({ gameId: 'lines', levelId: null, limit })).rejects.toThrow(
      InvalidInputError,
    );
  });
});
