import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { Email } from '../../src/domain/identity/email.js';
import { Player } from '../../src/domain/identity/player.js';
import { Username } from '../../src/domain/identity/username.js';
import { Progress } from '../../src/domain/progress/progress.js';
import { Stage } from '../../src/domain/progress/stage.js';
import { GameId } from '../../src/domain/shared/game-id.js';
import { LevelId } from '../../src/domain/shared/level-id.js';
import { PlayerId } from '../../src/domain/shared/player-id.js';
import { PrismaLeaderboardReader } from '../../src/interface-adapters/persistence/prisma-leaderboard.reader.js';
import { PrismaPlayerRepository } from '../../src/interface-adapters/persistence/prisma-player.repository.js';
import { PrismaProgressRepository } from '../../src/interface-adapters/persistence/prisma-progress.repository.js';
import { connect, emptyTables } from './database.js';

const NOW = new Date('2026-11-22T10:00:00Z');
const db = connect();
const reader = new PrismaLeaderboardReader(db);

describe('PrismaLeaderboardReader', () => {
  beforeAll(async () => {
    await emptyTables(db);
    const players = new PrismaPlayerRepository(db);
    const progresses = new PrismaProgressRepository(db);
    for (const [id, name] of [
      ['p-1', 'cesar'],
      ['p-2', 'ana'],
    ] as const) {
      await players.save(
        Player.register(
          PlayerId.of(id),
          Email.of(`${name}@example.com`),
          Username.of(name),
          'h',
          NOW,
        ),
      );
    }
    await progresses.save(
      Progress.restore({
        playerId: 'p-1',
        gameId: 'fit',
        bests: [
          { level: '1', metrics: { stars: 3 }, achievedAt: NOW },
          { level: null, metrics: { stars: 3, levels: 1 }, achievedAt: NOW },
        ],
        version: 0,
      }),
    );
    await progresses.save(
      Progress.restore({
        playerId: 'p-2',
        gameId: 'lines',
        bests: [{ level: null, metrics: { score: 900 }, achievedAt: NOW }],
        version: 0,
      }),
    );
  });

  afterAll(async () => {
    await db.$disconnect();
  });

  it('should_return_the_overall_bests_of_the_game_when_stage_is_overall', async () => {
    // Act
    const rows = await reader.bestsAt({ gameId: GameId.of('lines'), stage: Stage.overall() });

    // Assert
    expect(rows).toEqual([
      { playerId: 'p-2', username: 'ana', metrics: { score: 900 }, achievedAt: NOW },
    ]);
  });

  it('should_return_only_the_bests_of_that_level_when_stage_is_a_level', async () => {
    // Act
    const rows = await reader.bestsAt({
      gameId: GameId.of('fit'),
      stage: Stage.level(LevelId.of('1')),
    });

    // Assert
    expect(rows).toEqual([
      { playerId: 'p-1', username: 'cesar', metrics: { stars: 3 }, achievedAt: NOW },
    ]);
  });

  it('should_return_no_rows_when_nobody_played_the_stage', async () => {
    // Act
    const rows = await reader.bestsAt({
      gameId: GameId.of('fit'),
      stage: Stage.level(LevelId.of('9')),
    });

    // Assert
    expect(rows).toEqual([]);
  });
});
