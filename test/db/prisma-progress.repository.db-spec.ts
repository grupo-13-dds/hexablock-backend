import { afterAll, beforeEach, describe, expect, it } from 'vitest';

import { ConcurrentUpdateError } from '../../src/application/shared/application-error.js';
import { Email } from '../../src/domain/identity/email.js';
import { Player } from '../../src/domain/identity/player.js';
import { Username } from '../../src/domain/identity/username.js';
import { Progress, type ProgressSnapshot } from '../../src/domain/progress/progress.js';
import { GameId } from '../../src/domain/shared/game-id.js';
import { PlayerId } from '../../src/domain/shared/player-id.js';
import { PrismaPlayerRepository } from '../../src/interface-adapters/persistence/prisma-player.repository.js';
import { PrismaProgressRepository } from '../../src/interface-adapters/persistence/prisma-progress.repository.js';
import { connect, emptyTables } from './database.js';

const NOW = new Date('2026-11-22T10:00:00Z');
const db = connect();
const progresses = new PrismaProgressRepository(db);

const SNAPSHOT: ProgressSnapshot = {
  playerId: 'p-1',
  gameId: 'fit',
  bests: [
    { level: '1', metrics: { stars: 3, elapsedMs: 21500 }, achievedAt: NOW },
    { level: null, metrics: { stars: 3, levels: 1 }, achievedAt: NOW },
  ],
  version: 0,
};

function byStage(snapshot: ProgressSnapshot | undefined): ProgressSnapshot['bests'] {
  return [...(snapshot?.bests ?? [])].sort((a, b) => (a.level ?? '').localeCompare(b.level ?? ''));
}

describe('PrismaProgressRepository', () => {
  beforeEach(async () => {
    await emptyTables(db);
    const player = Player.register(
      PlayerId.of('p-1'),
      Email.of('cesar@example.com'),
      Username.of('cesar'),
      'hash',
      NOW,
    );
    await new PrismaPlayerRepository(db).save(player);
  });

  afterAll(async () => {
    await db.$disconnect();
  });

  it('should_return_null_when_the_player_has_no_progress_in_the_game', async () => {
    // Act
    const found = await progresses.find(PlayerId.of('p-1'), GameId.of('fit'));

    // Assert
    expect(found).toBeNull();
  });

  it('should_find_every_best_when_a_progress_was_saved', async () => {
    // Arrange
    await progresses.save(Progress.restore(SNAPSHOT));

    // Act
    const found = await progresses.find(PlayerId.of('p-1'), GameId.of('fit'));

    // Assert
    expect(byStage(found?.toSnapshot())).toEqual(byStage(SNAPSHOT));
  });

  it('should_replace_the_old_bests_when_the_progress_is_saved_again', async () => {
    // Arrange
    await progresses.save(Progress.restore(SNAPSHOT));
    const changed: ProgressSnapshot = {
      ...SNAPSHOT,
      bests: [{ level: '2', metrics: { stars: 1 }, achievedAt: NOW }],
      version: 1,
    };

    // Act
    await progresses.save(Progress.restore(changed));

    // Assert
    const found = await progresses.find(PlayerId.of('p-1'), GameId.of('fit'));
    expect(found?.toSnapshot()).toEqual({ ...changed, version: 2 });
  });

  it('should_throw_concurrent_update_when_two_saves_read_the_same_version', async () => {
    // Arrange: both syncs read version 1.
    await progresses.save(Progress.restore(SNAPSHOT));
    const read = { ...SNAPSHOT, version: 1 };
    await progresses.save(Progress.restore(read));

    // Act + Assert
    await expect(progresses.save(Progress.restore(read))).rejects.toBeInstanceOf(
      ConcurrentUpdateError,
    );
  });

  it('should_throw_concurrent_update_when_two_first_saves_meet', async () => {
    // Arrange: both syncs found no progress.
    await progresses.save(Progress.restore(SNAPSHOT));

    // Act + Assert
    await expect(progresses.save(Progress.restore(SNAPSHOT))).rejects.toBeInstanceOf(
      ConcurrentUpdateError,
    );
  });

  it('should_keep_games_apart_when_the_same_player_has_progress_in_two', async () => {
    // Arrange
    await progresses.save(Progress.restore(SNAPSHOT));

    // Act
    const found = await progresses.find(PlayerId.of('p-1'), GameId.of('sort'));

    // Assert
    expect(found).toBeNull();
  });
});
