import { describe, expect, it } from 'vitest';

import { LevelCatalog, LevelOrderGapError } from '../../../../src/domain/levels/level-catalog.js';
import {
  InvalidLevelError,
  type LevelDraft,
} from '../../../../src/domain/levels/level-definition.js';
import { PendingLevelContentPolicy } from '../../../../src/domain/levels/pending-level-content-policy.js';
import { GameId } from '../../../../src/domain/shared/game-id.js';
import { LevelId } from '../../../../src/domain/shared/level-id.js';
import { LevelOrder } from '../../../../src/domain/shared/level-order.js';

const POLICY = new PendingLevelContentPolicy();
const MONDAY = new Date('2026-11-09T10:00:00Z');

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

function catalogWith(count: number): LevelCatalog {
  const catalog = LevelCatalog.empty(GameId.of('fit'));
  for (let n = 1; n <= count; n++) catalog.upsert(draft(n), MONDAY);
  return catalog;
}

describe('LevelCatalog', () => {
  it('should_assign_next_revision_when_level_is_upserted', () => {
    // Arrange
    const catalog = catalogWith(2);

    // Act
    const changed = catalog.upsert(draft(1, 'Easier start'), MONDAY);

    // Assert
    expect(catalog.latestRevision()).toBe(3);
    expect(changed).toMatchObject({
      levelId: 'fit-1',
      order: 1,
      title: 'Easier start',
      revision: 3,
    });
  });

  it('should_keep_its_levels_unchanged_when_a_returned_copy_is_modified', () => {
    // Arrange
    const catalog = catalogWith(1);
    const [copy] = catalog.changesSince(0);
    if (copy === undefined) throw new Error('fixture needs 1 level');

    // Act
    Object.assign(copy.content, { figure: 'tampered' });

    // Assert
    expect(catalog.toSnapshot().levels[0]?.content).toEqual({ figure: [[0, 0]] });
  });

  it('should_reject_level_when_order_leaves_a_gap', () => {
    // Arrange
    const catalog = catalogWith(2);

    // Act and Assert
    expect(() => catalog.upsert(draft(4), MONDAY)).toThrow(LevelOrderGapError);
    expect(catalog.latestRevision()).toBe(2);
  });

  it('should_reject_change_when_draft_moves_an_existing_level_to_another_order', () => {
    // Arrange
    const catalog = catalogWith(2);
    const moved: LevelDraft = { ...draft(1), order: LevelOrder.of(2) };

    // Act and Assert
    expect(() => catalog.upsert(moved, MONDAY)).toThrow(InvalidLevelError);
    expect(catalog.latestRevision()).toBe(2);
  });

  it('should_return_only_changed_levels_when_revision_is_given', () => {
    // Arrange
    const catalog = catalogWith(3);
    catalog.upsert(draft(2, 'Revised'), MONDAY);

    // Act
    const changes = catalog.changesSince(3);

    // Assert
    expect(changes.map((level) => level.levelId)).toEqual(['fit-2']);
  });

  it.each([
    ['', 1],
    ['x'.repeat(61), 1],
    ['Fine', 0],
    ['Fine', 6],
  ])('should_reject_level_when_title_is_%j_and_difficulty_is_%s', (title, difficulty) => {
    // Arrange
    const catalog = catalogWith(0);

    // Act and Assert
    expect(() => catalog.upsert(draft(1, title, difficulty), MONDAY)).toThrow(InvalidLevelError);
  });

  it('should_restore_equal_catalog_when_built_from_its_own_snapshot', () => {
    // Arrange
    const catalog = catalogWith(2);

    // Act
    const restored = LevelCatalog.restore(catalog.toSnapshot(), POLICY);

    // Assert
    expect(restored.toSnapshot()).toEqual(catalog.toSnapshot());
  });

  it('should_reject_snapshot_when_levels_have_a_gap_or_a_wrong_latest_revision', () => {
    // Arrange
    const snapshot = catalogWith(3).toSnapshot();
    const [first, , third] = snapshot.levels;
    if (first === undefined || third === undefined) throw new Error('fixture needs 3 levels');

    // Act and Assert
    expect(() => LevelCatalog.restore({ ...snapshot, levels: [first, third] }, POLICY)).toThrow(
      LevelOrderGapError,
    );
    expect(() => LevelCatalog.restore({ ...snapshot, latestRevision: 9 }, POLICY)).toThrow(
      InvalidLevelError,
    );
  });

  it('should_reject_snapshot_when_two_levels_share_an_id', () => {
    // Arrange
    const snapshot = catalogWith(2).toSnapshot();
    const [first, second] = snapshot.levels;
    if (first === undefined || second === undefined) throw new Error('fixture needs 2 levels');

    // Act and Assert
    expect(() =>
      LevelCatalog.restore(
        { ...snapshot, levels: [first, { ...second, levelId: first.levelId }] },
        POLICY,
      ),
    ).toThrow(InvalidLevelError);
  });
});
