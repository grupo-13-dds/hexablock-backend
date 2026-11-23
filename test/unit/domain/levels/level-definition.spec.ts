import { describe, expect, it } from 'vitest';

import {
  InvalidLevelError,
  LevelDefinition,
  type LevelDraft,
} from '../../../../src/domain/levels/level-definition.js';
import { PendingLevelContentPolicy } from '../../../../src/domain/levels/pending-level-content-policy.js';
import { GameId } from '../../../../src/domain/shared/game-id.js';
import { LevelId } from '../../../../src/domain/shared/level-id.js';
import { LevelOrder } from '../../../../src/domain/shared/level-order.js';

const POLICY = new PendingLevelContentPolicy();
const FIT = GameId.of('fit');
const MONDAY = new Date('2026-11-09T10:00:00Z');
const TUESDAY = new Date('2026-11-10T10:00:00Z');

function draft(order: number, title = `Level ${String(order)}`, difficulty = 1): LevelDraft {
  return {
    id: LevelId.of(`fit-${String(order)}`),
    order: LevelOrder.of(order),
    title,
    difficulty,
    published: true,
    content: POLICY.parse({ figure: [[0, 0]] }),
  };
}

describe('LevelDefinition', () => {
  it('should_keep_game_id_order_and_revision_when_level_is_created', () => {
    // Arrange
    const values = draft(1, '  First steps  ');

    // Act
    const level = LevelDefinition.create(FIT, values, 1, MONDAY);

    // Assert
    expect(level.toSnapshot()).toMatchObject({
      gameId: 'fit',
      levelId: 'fit-1',
      order: 1,
      title: 'First steps',
      revision: 1,
      updatedAt: MONDAY,
    });
  });

  it('should_take_new_data_and_revision_when_level_is_revised', () => {
    // Arrange
    const level = LevelDefinition.create(FIT, draft(1), 1, MONDAY);

    // Act
    level.revise(draft(1, 'Easier start', 2), 5, TUESDAY);

    // Assert
    expect(level.toSnapshot()).toMatchObject({
      title: 'Easier start',
      difficulty: 2,
      revision: 5,
      updatedAt: TUESDAY,
    });
  });

  it('should_reject_revision_when_draft_changes_the_id_or_the_order', () => {
    // Arrange
    const level = LevelDefinition.create(FIT, draft(1), 1, MONDAY);
    const otherId: LevelDraft = { ...draft(1), id: LevelId.of('fit-9') };
    const otherOrder: LevelDraft = { ...draft(1), order: LevelOrder.of(2) };

    // Act and Assert
    expect(() => {
      level.revise(otherId, 2, TUESDAY);
    }).toThrow(InvalidLevelError);
    expect(() => {
      level.revise(otherOrder, 2, TUESDAY);
    }).toThrow(InvalidLevelError);
    expect(level.toSnapshot().revision).toBe(1);
  });

  it.each([
    ['', 1, 1],
    ['x'.repeat(61), 1, 1],
    ['Fine', 0, 1],
    ['Fine', 6, 1],
    ['Fine', 1, 0],
  ])(
    'should_reject_level_when_title_is_%j_difficulty_is_%s_and_revision_is_%s',
    (title, difficulty, revision) => {
      // Arrange, Act and Assert
      expect(() =>
        LevelDefinition.create(FIT, draft(1, title, difficulty), revision, MONDAY),
      ).toThrow(InvalidLevelError);
    },
  );

  it('should_tell_it_changed_when_its_revision_is_newer', () => {
    // Arrange
    const level = LevelDefinition.create(FIT, draft(1), 4, MONDAY);

    // Act
    const changed = level.wasChangedAfter(3);

    // Assert
    expect(changed).toBe(true);
    expect(level.wasChangedAfter(4)).toBe(false);
  });

  it('should_keep_its_content_unchanged_when_a_snapshot_is_modified', () => {
    // Arrange
    const level = LevelDefinition.create(FIT, draft(1), 1, MONDAY);
    const copy = level.toSnapshot();

    // Act
    Object.assign(copy.content, { figure: 'tampered' });

    // Assert
    expect(level.toSnapshot().content).toEqual({ figure: [[0, 0]] });
  });

  it('should_restore_equal_level_when_built_from_its_own_snapshot', () => {
    // Arrange
    const level = LevelDefinition.create(FIT, draft(2), 3, MONDAY);

    // Act
    const restored = LevelDefinition.restore(level.toSnapshot(), POLICY);

    // Assert
    expect(restored.toSnapshot()).toEqual(level.toSnapshot());
  });
});
