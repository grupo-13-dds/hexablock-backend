import { describe, expect, it } from 'vitest';

import { GetProgressUseCase } from '../../../../src/application/progress/get-progress.use-case.js';
import { SyncProgressUseCase } from '../../../../src/application/progress/sync-progress.use-case.js';
import { Actor } from '../../../../src/application/shared/actor.js';
import { NotAuthenticatedError } from '../../../../src/application/shared/application-error.js';
import { HighScoreProgressModel } from '../../../../src/domain/progress/high-score-progress-model.js';
import { InvalidMarkError } from '../../../../src/domain/progress/mark.js';
import { MetricSchema } from '../../../../src/domain/progress/metric-schema.js';
import { asc, Ranking } from '../../../../src/domain/progress/ranking.js';
import { GameId } from '../../../../src/domain/shared/game-id.js';
import { PlayerId } from '../../../../src/domain/shared/player-id.js';
import {
  GameCatalog,
  GameHasNoLevelsError,
  UnknownGameError,
} from '../../../../src/domain/variants/game-catalog.js';
import { GameVariant } from '../../../../src/domain/variants/game-variant.js';
import { REGISTERED_VARIANTS } from '../../../../src/domain/variants/registered-variants.js';
import { FixedClock } from '../../../fakes/fake-services.js';
import { InMemoryProgressRepository } from '../../../fakes/in-memory-repositories.js';

const MONDAY = new Date('2026-11-09T10:00:00Z');
const PLAYER = Actor.player(PlayerId.of('player-1'), 'PLAYER');

function setUp(catalog = new GameCatalog(REGISTERED_VARIANTS)): {
  sync: SyncProgressUseCase;
  get: GetProgressUseCase;
  clock: FixedClock;
} {
  const progresses = new InMemoryProgressRepository();
  const clock = new FixedClock(MONDAY);
  return {
    sync: new SyncProgressUseCase(progresses, catalog, clock),
    get: new GetProgressUseCase(progresses, catalog),
    clock,
  };
}

describe('SyncProgressUseCase and GetProgressUseCase', () => {
  it('should_create_progress_when_player_syncs_for_the_first_time', async () => {
    // Arrange
    const { sync } = setUp();

    // Act
    const view = await sync.execute({
      actor: PLAYER,
      gameId: 'fit',
      marks: [{ levelId: 'fit-01', metrics: { stars: 2, elapsedMs: 30000 } }],
    });

    // Assert
    expect(view.gameId).toBe('fit');
    expect(view.improved).toEqual(['fit-01', null]);
    expect(view.bests).toContainEqual({
      levelId: null,
      metrics: { stars: 2, levels: 1 },
      achievedAt: MONDAY.toISOString(),
    });
  });

  it('should_return_merged_progress_when_client_sends_older_marks', async () => {
    // Arrange
    const { sync, clock } = setUp();
    await sync.execute({
      actor: PLAYER,
      gameId: 'lines',
      marks: [{ levelId: null, metrics: { score: 900 } }],
    });
    clock.advance(60_000);

    // Act
    const view = await sync.execute({
      actor: PLAYER,
      gameId: 'lines',
      marks: [{ levelId: null, metrics: { score: 400 } }],
    });

    // Assert
    expect(view.improved).toEqual([]);
    expect(view.bests).toEqual([
      { levelId: null, metrics: { score: 900 }, achievedAt: MONDAY.toISOString() },
    ]);
  });

  it('should_sync_and_keep_the_best_when_game_is_a_test_variant', async () => {
    // Arrange: a game that is none of the real ones, so nothing depends on a real game.
    const puzzle = new GameVariant(
      GameId.of('test-puzzle'),
      'Test puzzle',
      new HighScoreProgressModel(
        MetricSchema.of([{ metric: 'moves', min: 1 }]),
        Ranking.by(asc('moves')),
      ),
    );
    const { sync } = setUp(new GameCatalog({ withoutLevels: [puzzle], withLevels: [] }));

    // Act
    await sync.execute({
      actor: PLAYER,
      gameId: 'test-puzzle',
      marks: [{ levelId: null, metrics: { moves: 12 } }],
    });
    const view = await sync.execute({
      actor: PLAYER,
      gameId: 'test-puzzle',
      marks: [{ levelId: null, metrics: { moves: 7 } }],
    });

    // Assert
    expect(view.bests[0]?.metrics).toEqual({ moves: 7 });
  });

  it('should_fail_with_unknown_game_when_game_id_is_not_registered', async () => {
    // Arrange
    const { sync } = setUp();

    // Act and Assert
    await expect(sync.execute({ actor: PLAYER, gameId: 'chess', marks: [] })).rejects.toThrow(
      UnknownGameError,
    );
  });

  it('should_fail_with_game_has_no_levels_when_a_level_mark_is_sent_for_a_game_without_levels', async () => {
    // Arrange
    const { sync } = setUp();
    const levelMark = { levelId: 'lines-1', metrics: { score: 100 } };

    // Act and Assert
    await expect(
      sync.execute({ actor: PLAYER, gameId: 'lines', marks: [levelMark] }),
    ).rejects.toThrow(GameHasNoLevelsError);
  });

  it('should_reject_marks_when_they_break_the_game_schema', async () => {
    // Arrange
    const { sync, get } = setUp();

    // Act and Assert
    await expect(
      sync.execute({
        actor: PLAYER,
        gameId: 'fit',
        marks: [{ levelId: 'fit-01', metrics: { stars: 4 } }],
      }),
    ).rejects.toThrow(InvalidMarkError);
    expect((await get.execute({ actor: PLAYER, gameId: 'fit' })).bests).toEqual([]);
  });

  it('should_return_saved_progress_when_player_asks_for_it', async () => {
    // Arrange
    const { sync, get } = setUp();
    await sync.execute({
      actor: PLAYER,
      gameId: 'sort',
      marks: [{ levelId: 'sort-1', metrics: { completed: 1 } }],
    });

    // Act
    const view = await get.execute({ actor: PLAYER, gameId: 'sort' });

    // Assert
    expect(view.improved).toEqual([]);
    expect(view.bests.map((best) => best.levelId)).toEqual(['sort-1', null]);
  });

  it('should_throw_not_authenticated_when_actor_is_anonymous', async () => {
    // Arrange
    const { get } = setUp();

    // Act and Assert
    await expect(get.execute({ actor: Actor.anonymous(), gameId: 'fit' })).rejects.toThrow(
      NotAuthenticatedError,
    );
  });
});
