import type { Server } from 'node:http';

import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { ActorMother } from '../support/actor-mother.js';
import { TestApp } from '../support/test-app.js';

/** Sends `marks` to the sync endpoint of `gameId` with the `session` header. */
function syncMarks(
  server: Server,
  session: string,
  gameId: string,
  marks: readonly object[],
): request.Test {
  return request(server)
    .post(`/api/v1/games/${gameId}/progress/sync`)
    .set('Authorization', session)
    .send({ marks });
}

/** Reads the saved progress in `gameId` of the `session` header's player. */
function readProgress(server: Server, session: string, gameId: string): request.Test {
  return request(server).get(`/api/v1/games/${gameId}/progress`).set('Authorization', session);
}

// The HTTP contract of progress: status codes, body shape and sessions. What counts as a better
// mark is tested in test/unit/progress/; here only one save-and-restore per kind of game remains.
describe('/api/v1/games/:gameId/progress', () => {
  let testApp: TestApp;
  let session: string;

  beforeEach(async () => {
    testApp = await TestApp.start();
    session = testApp.sessionFor(ActorMother.player());
  });

  afterEach(async () => {
    await testApp.close();
  });

  it('should_answer_200_with_the_merged_progress_when_a_player_syncs', async () => {
    // Act
    const response = await syncMarks(testApp.server, session, 'lines', [
      { metrics: { score: 900 } },
      { metrics: { score: 700 } },
    ]);

    // Assert
    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      gameId: 'lines',
      bests: [{ levelId: null, metrics: { score: 900 }, achievedAt: '2026-11-21T12:00:00.000Z' }],
      improved: [null],
    });
  });

  it('should_return_the_saved_progress_when_the_player_reads_it_after_a_sync', async () => {
    // Arrange
    await syncMarks(testApp.server, session, 'lines', [{ metrics: { score: 900 } }]);

    // Act
    const response = await readProgress(testApp.server, session, 'lines');

    // Assert
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      gameId: 'lines',
      bests: [{ levelId: null, metrics: { score: 900 } }],
      improved: [],
    });
  });

  it('should_answer_401_when_there_is_no_session', async () => {
    // Act
    const response = await request(testApp.server).get('/api/v1/games/lines/progress');

    // Assert
    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      code: 'NOT_AUTHENTICATED',
      message: 'This action needs a session.',
    });
  });

  it('should_answer_404_when_the_game_does_not_exist', async () => {
    // Act
    const response = await readProgress(testApp.server, session, 'chess');

    // Assert
    expect(response.status).toBe(404);
    expect(response.body).toMatchObject({ code: 'UNKNOWN_GAME' });
  });

  it('should_answer_400_and_save_nothing_when_a_sync_carries_more_than_100_marks', async () => {
    // Arrange
    const marks = Array.from({ length: 101 }, () => ({ metrics: { score: 1 } }));

    // Act
    const response = await syncMarks(testApp.server, session, 'lines', marks);

    // Assert
    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      code: 'INVALID_INPUT',
      message: 'Invalid input: "marks" can hold at most 100 marks.',
    });
    expect(testApp.progresses.saveCount()).toBe(0);
  });

  it('should_answer_400_and_save_nothing_when_a_metric_is_not_a_whole_number', async () => {
    // Act
    const response = await syncMarks(testApp.server, session, 'lines', [
      { metrics: { score: 1.5 } },
    ]);

    // Assert
    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({ code: 'INVALID_MARK' });
    expect(testApp.progresses.saveCount()).toBe(0);
  });

  describe('Hexa Merge (high score)', () => {
    it('should_restore_the_highest_score_when_the_player_reads_after_two_syncs', async () => {
      // Arrange
      await syncMarks(testApp.server, session, 'merge', [
        { metrics: { score: 300 } },
        { metrics: { score: 1200 } },
      ]);
      testApp.clock.advance(60_000);
      const second = await syncMarks(testApp.server, session, 'merge', [
        { metrics: { score: 800 } },
      ]);

      // Act
      const response = await readProgress(testApp.server, session, 'merge');

      // Assert: the best keeps the time of the first sync, a minute before the second.
      expect(second.status).toBe(200);
      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        gameId: 'merge',
        bests: [
          { levelId: null, metrics: { score: 1200 }, achievedAt: '2026-11-21T12:00:00.000Z' },
        ],
        improved: [],
      });
    });

    it('should_answer_422_and_save_nothing_when_a_merge_mark_names_a_level', async () => {
      // Act
      const response = await syncMarks(testApp.server, session, 'merge', [
        { levelId: 'level-1', metrics: { score: 10 } },
      ]);

      // Assert
      expect(response.status).toBe(422);
      expect(response.body).toMatchObject({ code: 'GAME_HAS_NO_LEVELS' });
      expect(testApp.progresses.saveCount()).toBe(0);
    });
  });

  describe('Hexa Fit (stars per level)', () => {
    it('should_restore_each_level_best_and_the_overall_when_the_player_reads_after_syncs', async () => {
      // Arrange: fit-01 improves on time with equal stars; fit-02 gets a worse mark that is ignored.
      await syncMarks(testApp.server, session, 'fit', [
        { levelId: 'fit-01', metrics: { stars: 2, elapsedMs: 40000 } },
        { levelId: 'fit-02', metrics: { stars: 3 } },
      ]);
      await syncMarks(testApp.server, session, 'fit', [
        { levelId: 'fit-01', metrics: { stars: 2, elapsedMs: 30000 } },
        { levelId: 'fit-02', metrics: { stars: 1, elapsedMs: 5000 } },
      ]);

      // Act
      const response = await readProgress(testApp.server, session, 'fit');

      // Assert
      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('bests.length', 3);
      expect(response.body).toMatchObject({ gameId: 'fit', improved: [] });
      expect(response.body).toHaveProperty(
        'bests',
        expect.arrayContaining([
          expect.objectContaining({ levelId: 'fit-01', metrics: { stars: 2, elapsedMs: 30000 } }),
          expect.objectContaining({ levelId: 'fit-02', metrics: { stars: 3 } }),
          expect.objectContaining({ levelId: null, metrics: { stars: 5, levels: 2 } }),
        ]),
      );
    });

    it('should_answer_422_and_save_nothing_when_a_fit_mark_has_no_level', async () => {
      // Arrange: the overall mark of Fit is computed by the server, never sent.

      // Act
      const response = await syncMarks(testApp.server, session, 'fit', [{ metrics: { stars: 3 } }]);

      // Assert
      expect(response.status).toBe(422);
      expect(response.body).toMatchObject({ code: 'STAGE_NOT_SUPPORTED' });
      expect(testApp.progresses.saveCount()).toBe(0);
    });

    it('should_answer_400_and_save_nothing_when_a_fit_mark_has_more_than_3_stars', async () => {
      // Act
      const response = await syncMarks(testApp.server, session, 'fit', [
        { levelId: 'fit-01', metrics: { stars: 2 } },
        { levelId: 'fit-02', metrics: { stars: 4 } },
      ]);

      // Assert
      expect(response.status).toBe(400);
      expect(response.body).toMatchObject({ code: 'INVALID_MARK' });
      expect(testApp.progresses.saveCount()).toBe(0);
    });
  });
});
