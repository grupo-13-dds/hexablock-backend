import { describe, expect, it } from 'vitest';

import { ListLevelsUseCase } from '../../../../src/application/levels/list-levels.use-case.js';
import {
  UpsertLevelUseCase,
  type UpsertLevelInput,
} from '../../../../src/application/levels/upsert-level.use-case.js';
import { Actor } from '../../../../src/application/shared/actor.js';
import {
  InvalidInputError,
  LevelOrderGapError,
} from '../../../../src/application/shared/application-error.js';
import { InvalidLevelError } from '../../../../src/domain/levels/level-definition.js';
import { PlayerId } from '../../../../src/domain/shared/player-id.js';
import { GameCatalog, GameHasNoLevelsError } from '../../../../src/domain/variants/game-catalog.js';
import { REGISTERED_VARIANTS } from '../../../../src/domain/variants/registered-variants.js';
import { FixedClock } from '../../../fakes/fake-services.js';
import { FIT_01_CONTENT } from '../../../fixtures/fit-levels.js';
import { InMemoryLevelRepository } from '../../../fakes/in-memory-repositories.js';

const ADMIN = Actor.player(PlayerId.of('admin-1'), 'ADMIN');
const MONDAY = new Date('2026-11-09T10:00:00Z');

function level(order: number, overrides: Partial<UpsertLevelInput> = {}): UpsertLevelInput {
  return {
    actor: ADMIN,
    gameId: 'fit',
    levelId: `fit-${String(order)}`,
    order,
    title: `Level ${String(order)}`,
    difficulty: 1,
    published: true,
    content: FIT_01_CONTENT,
    ...overrides,
  };
}

function setUp(): { upsert: UpsertLevelUseCase; list: ListLevelsUseCase } {
  const levels = new InMemoryLevelRepository();
  const catalog = new GameCatalog(REGISTERED_VARIANTS);
  return {
    upsert: new UpsertLevelUseCase(levels, catalog, new FixedClock(MONDAY)),
    list: new ListLevelsUseCase(levels, catalog),
  };
}

describe('UpsertLevelUseCase and ListLevelsUseCase', () => {
  it('should_give_each_change_the_next_revision_when_levels_are_upserted', async () => {
    // Arrange
    const { upsert } = setUp();
    await upsert.execute(level(1));
    await upsert.execute(level(2));

    // Act
    const changed = await upsert.execute(level(1, { title: 'Easier start' }));

    // Assert
    expect(changed).toMatchObject({
      levelId: 'fit-1',
      order: 1,
      title: 'Easier start',
      revision: 3,
    });
    expect(changed.updatedAt).toBe(MONDAY.toISOString());
  });

  it('should_reject_new_level_when_its_order_leaves_a_gap', async () => {
    // Arrange
    const { upsert, list } = setUp();
    await upsert.execute(level(1));

    // Act and Assert
    await expect(upsert.execute(level(3))).rejects.toThrow(LevelOrderGapError);
    expect((await list.execute({ gameId: 'fit', sinceRevision: 0 })).levels).toHaveLength(1);
  });

  it('should_reject_change_when_an_existing_level_moves_to_another_order', async () => {
    // Arrange
    const { upsert } = setUp();
    await upsert.execute(level(1));
    await upsert.execute(level(2));

    // Act and Assert
    await expect(upsert.execute(level(2, { levelId: 'fit-1' }))).rejects.toThrow(InvalidLevelError);
  });

  it('should_reject_level_and_save_nothing_when_fit_content_breaks_the_format', async () => {
    // Arrange
    const { upsert, list } = setUp();

    // Act and Assert
    await expect(upsert.execute(level(1, { content: { figure: [] } }))).rejects.toThrow(
      InvalidLevelError,
    );
    expect((await list.execute({ gameId: 'fit', sinceRevision: 0 })).levels).toHaveLength(0);
  });

  it('should_reject_level_when_game_has_no_levels', async () => {
    // Arrange
    const { upsert } = setUp();

    // Act and Assert
    await expect(upsert.execute(level(1, { gameId: 'lines' }))).rejects.toThrow(
      GameHasNoLevelsError,
    );
  });

  it('should_return_only_newer_levels_including_unpublished_when_since_revision_is_given', async () => {
    // Arrange
    const { upsert, list } = setUp();
    await upsert.execute(level(1));
    await upsert.execute(level(2));
    await upsert.execute(level(3));
    await upsert.execute(level(2, { published: false }));

    // Act
    const view = await list.execute({ gameId: 'fit', sinceRevision: 3 });

    // Assert
    expect(view.latestRevision).toBe(4);
    expect(view.levels.map((item) => [item.levelId, item.published])).toEqual([['fit-2', false]]);
  });

  it('should_return_every_level_in_order_when_since_revision_is_zero', async () => {
    // Arrange
    const { upsert, list } = setUp();
    await upsert.execute(level(1));
    await upsert.execute(level(2));

    // Act
    const view = await list.execute({ gameId: 'fit', sinceRevision: 0 });

    // Assert
    expect(view.levels.map((item) => item.order)).toEqual([1, 2]);
  });

  it('should_refuse_listing_when_game_has_no_levels', async () => {
    // Arrange
    const { list } = setUp();

    // Act and Assert
    await expect(list.execute({ gameId: 'merge', sinceRevision: 0 })).rejects.toThrow(
      GameHasNoLevelsError,
    );
  });

  it('should_refuse_listing_when_since_revision_is_negative', async () => {
    // Arrange
    const { list } = setUp();

    // Act and Assert
    await expect(list.execute({ gameId: 'fit', sinceRevision: -1 })).rejects.toThrow(
      InvalidInputError,
    );
  });
});
