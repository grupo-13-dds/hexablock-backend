import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import type { StoredBest } from '../fakes/in-memory-repositories.js';
import { TestApp } from '../support/test-app.js';

function linesBest(player: number, score: number): StoredBest {
  return {
    gameId: 'lines',
    levelId: null,
    row: {
      playerId: `player-${String(player)}`,
      username: `p${String(player)}`,
      metrics: { score },
      achievedAt: new Date('2026-11-21T12:00:00Z'),
    },
  };
}

describe('/api/v1/games/:gameId/leaderboard', () => {
  let testApp: TestApp;

  beforeAll(async () => {
    // 30 Lines players with scores 10, 20 … 300, read by the real use case and the real games.
    const bests = Array.from({ length: 30 }, (_, index) => linesBest(index + 1, (index + 1) * 10));
    testApp = await TestApp.start({ bests });
  });

  afterAll(async () => {
    await testApp.close();
  });

  it('should_return_the_top_20_when_no_limit_is_sent', async () => {
    // Arrange
    const server = testApp.server;

    // Act
    const response = await request(server).get('/api/v1/games/lines/leaderboard');

    // Assert
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ gameId: 'lines', levelId: null });
    expect(response.body).toHaveProperty('entries.length', 20);
    expect(response.body).toHaveProperty('entries.0', {
      position: 1,
      username: 'p30',
      metrics: { score: 300 },
      achievedAt: '2026-11-21T12:00:00.000Z',
    });
  });

  it('should_return_as_many_entries_as_asked_when_the_limit_is_sent', async () => {
    // Arrange
    const server = testApp.server;

    // Act
    const response = await request(server).get('/api/v1/games/lines/leaderboard?limit=3');

    // Assert
    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('entries.length', 3);
  });

  it.each(['101', 'abc', '0'])('should_answer_400_when_the_limit_is_%s', async (limit) => {
    // Arrange
    const server = testApp.server;

    // Act
    const response = await request(server).get(`/api/v1/games/lines/leaderboard?limit=${limit}`);

    // Assert
    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({ code: 'INVALID_INPUT' });
  });

  it('should_answer_200_with_no_entries_when_a_level_has_no_bests', async () => {
    // Arrange
    const server = testApp.server;

    // Act
    const response = await request(server).get('/api/v1/games/fit/levels/fit-3/leaderboard');

    // Assert
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ gameId: 'fit', levelId: 'fit-3', entries: [] });
  });

  it('should_answer_422_when_the_game_has_no_levels', async () => {
    // Arrange
    const server = testApp.server;

    // Act
    const response = await request(server).get('/api/v1/games/lines/levels/one/leaderboard');

    // Assert
    expect(response.status).toBe(422);
    expect(response.body).toMatchObject({ code: 'GAME_HAS_NO_LEVELS' });
  });

  it('should_answer_404_when_the_game_does_not_exist', async () => {
    // Arrange
    const server = testApp.server;

    // Act
    const response = await request(server).get('/api/v1/games/chess/leaderboard');

    // Assert
    expect(response.status).toBe(404);
    expect(response.body).toMatchObject({ code: 'UNKNOWN_GAME' });
  });
});
