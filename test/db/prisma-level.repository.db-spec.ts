import { afterAll, beforeEach, describe, expect, it } from 'vitest';

import { LevelConflictError } from '../../src/application/shared/application-error.js';
import { LevelDefinition } from '../../src/domain/levels/level-definition.js';
import { PendingLevelContentPolicy } from '../../src/domain/levels/pending-level-content-policy.js';
import { GameId } from '../../src/domain/shared/game-id.js';
import { LevelId } from '../../src/domain/shared/level-id.js';
import { LevelOrder } from '../../src/domain/shared/level-order.js';
import { PrismaLevelRepository } from '../../src/interface-adapters/persistence/prisma-level.repository.js';
import { connect, emptyTables } from './database.js';

const NOW = new Date('2026-11-22T10:00:00Z');
const FIT = GameId.of('fit');
const policy = new PendingLevelContentPolicy();
const db = connect();
const levels = new PrismaLevelRepository(db);

function level(id: string, order: number, revision: number): LevelDefinition {
  const draft = {
    id: LevelId.of(id),
    order: LevelOrder.of(order),
    title: `Level ${id}`,
    difficulty: 2,
    published: true,
    content: policy.parse({
      grid: [
        [1, 0],
        [0, 1],
      ],
    }),
  };
  return LevelDefinition.create(FIT, draft, revision, NOW);
}

describe('PrismaLevelRepository', () => {
  beforeEach(async () => {
    await emptyTables(db);
  });

  afterAll(async () => {
    await db.$disconnect();
  });

  it('should_return_the_levels_of_the_game_in_order_when_they_were_saved', async () => {
    // Arrange
    await levels.save(level('b', 2, 2));
    await levels.save(level('a', 1, 1));

    // Act
    const found = await levels.findByGame(FIT, policy);

    // Assert
    expect(found.map((item) => item.toSnapshot())).toEqual([
      level('a', 1, 1).toSnapshot(),
      level('b', 2, 2).toSnapshot(),
    ]);
  });

  it('should_give_revision_1_when_the_game_has_no_levels', async () => {
    // Act + Assert
    expect(await levels.nextRevision(FIT)).toBe(1);
  });

  it('should_give_one_more_than_the_highest_revision_when_the_game_has_levels', async () => {
    // Arrange
    await levels.save(level('a', 1, 4));

    // Act + Assert
    expect(await levels.nextRevision(FIT)).toBe(5);
  });

  it('should_replace_the_level_when_one_with_the_same_id_is_saved', async () => {
    // Arrange
    await levels.save(level('a', 1, 1));

    // Act
    await levels.save(level('a', 1, 2));

    // Assert
    const found = await levels.findByGame(FIT, policy);
    expect(found.map((item) => item.toSnapshot().revision)).toEqual([2]);
  });

  it('should_throw_level_conflict_and_keep_the_saved_level_when_another_level_takes_the_same_order', async () => {
    // Arrange
    await levels.save(level('a', 1, 1));

    // Act + Assert
    await expect(levels.save(level('b', 1, 2))).rejects.toBeInstanceOf(LevelConflictError);
    const kept = await levels.findByGame(FIT, policy);
    expect(kept.map((item) => [item.toSnapshot().levelId, item.toSnapshot().revision])).toEqual([
      ['a', 1],
    ]);
  });

  it('should_throw_level_conflict_and_keep_the_saved_level_when_another_level_takes_the_same_revision', async () => {
    // Arrange
    await levels.save(level('a', 1, 1));

    // Act + Assert
    await expect(levels.save(level('b', 2, 1))).rejects.toBeInstanceOf(LevelConflictError);
    const kept = await levels.findByGame(FIT, policy);
    expect(kept.map((item) => [item.toSnapshot().levelId, item.toSnapshot().revision])).toEqual([
      ['a', 1],
    ]);
  });
});
