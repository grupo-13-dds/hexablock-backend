import 'reflect-metadata';

import type { Server } from 'node:http';

import type { INestApplication } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { AuthorizationUseCaseDecorator } from '../../src/application/aspects/authorization.use-case-decorator.js';
import type { AccessToken, ITokenService } from '../../src/application/ports/i-token-service.js';
import { GetProgressUseCase } from '../../src/application/progress/get-progress.use-case.js';
import { SyncProgressUseCase } from '../../src/application/progress/sync-progress.use-case.js';
import { Actor } from '../../src/application/shared/actor.js';
import { PlayerId } from '../../src/domain/shared/player-id.js';
import { GameCatalog } from '../../src/domain/variants/game-catalog.js';
import { REGISTERED_VARIANTS } from '../../src/domain/variants/registered-variants.js';
import { ActorGuard } from '../../src/interface-adapters/http/actor.guard.js';
import { ErrorResponseFilter } from '../../src/interface-adapters/http/error-response.filter.js';
import { ProgressController } from '../../src/interface-adapters/progress/progress.controller.js';
import {
  GET_PROGRESS,
  SYNC_PROGRESS,
} from '../../src/interface-adapters/progress/progress.tokens.js';
import { FixedClock, SpyLogger } from '../fakes/fake-services.js';
import { InMemoryProgressRepository } from '../fakes/in-memory-repositories.js';

const TOKEN = 'Bearer ana-token';

/** Sends `marks` to the sync endpoint of `gameId` with ana's session. */
function syncMarks(server: Server, gameId: string, marks: readonly object[]): request.Test {
  return request(server)
    .post(`/api/v1/games/${gameId}/progress/sync`)
    .set('Authorization', TOKEN)
    .send({ marks });
}

/** Reads ana's saved progress in `gameId`. */
function readProgress(server: Server, gameId: string): request.Test {
  return request(server).get(`/api/v1/games/${gameId}/progress`).set('Authorization', TOKEN);
}

const tokens: ITokenService = {
  issue(): AccessToken {
    throw new Error('not used');
  },
  verify(token: string): Actor {
    if (token !== 'ana-token') throw new Error('bad signature');
    return Actor.player(PlayerId.of('player-1'), 'PLAYER');
  },
};

describe('/api/v1/games/:gameId/progress', () => {
  let app: INestApplication<Server>;
  let clock: FixedClock;

  beforeEach(async () => {
    // Real use cases and the real games, wrapped in the authorization aspect, over in-memory ports.
    const progresses = new InMemoryProgressRepository();
    const catalog = new GameCatalog(REGISTERED_VARIANTS);
    clock = new FixedClock(new Date('2026-11-21T12:00:00Z'));
    const moduleRef = await Test.createTestingModule({
      controllers: [ProgressController],
      providers: [
        { provide: APP_FILTER, useValue: new ErrorResponseFilter(new SpyLogger()) },
        { provide: APP_GUARD, useFactory: (): ActorGuard => new ActorGuard(tokens, clock) },
        {
          provide: GET_PROGRESS,
          useValue: new AuthorizationUseCaseDecorator(
            new GetProgressUseCase(progresses, catalog),
            'PLAYER',
          ),
        },
        {
          provide: SYNC_PROGRESS,
          useValue: new AuthorizationUseCaseDecorator(
            new SyncProgressUseCase(progresses, catalog, clock),
            'PLAYER',
          ),
        },
      ],
    }).compile();
    app = moduleRef.createNestApplication<INestApplication<Server>>();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('should_answer_200_with_the_merged_progress_when_a_player_syncs', async () => {
    // Arrange
    const server = app.getHttpServer();

    // Act
    const response = await request(server)
      .post('/api/v1/games/lines/progress/sync')
      .set('Authorization', TOKEN)
      .send({ marks: [{ metrics: { score: 900 } }, { metrics: { score: 700 } }] });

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
    const server = app.getHttpServer();
    await request(server)
      .post('/api/v1/games/lines/progress/sync')
      .set('Authorization', TOKEN)
      .send({ marks: [{ metrics: { score: 900 } }] });

    // Act
    const response = await request(server)
      .get('/api/v1/games/lines/progress')
      .set('Authorization', TOKEN);

    // Assert
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      gameId: 'lines',
      bests: [{ levelId: null, metrics: { score: 900 } }],
      improved: [],
    });
  });

  it('should_answer_401_when_there_is_no_session', async () => {
    // Arrange
    const server = app.getHttpServer();

    // Act
    const response = await request(server).get('/api/v1/games/lines/progress');

    // Assert
    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      code: 'NOT_AUTHENTICATED',
      message: 'This action needs a session.',
    });
  });

  it('should_answer_404_when_the_game_does_not_exist', async () => {
    // Arrange
    const server = app.getHttpServer();

    // Act
    const response = await request(server)
      .get('/api/v1/games/chess/progress')
      .set('Authorization', TOKEN);

    // Assert
    expect(response.status).toBe(404);
    expect(response.body).toMatchObject({ code: 'UNKNOWN_GAME' });
  });

  it('should_answer_400_when_a_sync_carries_more_than_100_marks', async () => {
    // Arrange
    const server = app.getHttpServer();
    const marks = Array.from({ length: 101 }, () => ({ metrics: { score: 1 } }));

    // Act
    const response = await request(server)
      .post('/api/v1/games/lines/progress/sync')
      .set('Authorization', TOKEN)
      .send({ marks });

    // Assert
    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      code: 'INVALID_INPUT',
      message: 'Invalid input: "marks" can hold at most 100 marks.',
    });
  });

  it('should_answer_400_when_a_metric_is_not_a_whole_number', async () => {
    // Arrange
    const server = app.getHttpServer();

    // Act
    const response = await request(server)
      .post('/api/v1/games/lines/progress/sync')
      .set('Authorization', TOKEN)
      .send({ marks: [{ metrics: { score: 1.5 } }] });

    // Assert
    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({ code: 'INVALID_MARK' });
  });

  describe('Hexa Merge (high score)', () => {
    it('should_restore_the_highest_score_when_the_player_reads_after_two_syncs', async () => {
      // Arrange
      const server = app.getHttpServer();
      await syncMarks(server, 'merge', [{ metrics: { score: 300 } }, { metrics: { score: 1200 } }]);
      clock.advance(60_000);
      const second = await syncMarks(server, 'merge', [{ metrics: { score: 800 } }]);

      // Act
      const response = await readProgress(server, 'merge');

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

    it('should_report_no_improvement_when_the_same_score_is_synced_again', async () => {
      // Arrange: the client re-sends everything it has on every app open, so a repeat must be harmless.
      const server = app.getHttpServer();
      await syncMarks(server, 'merge', [{ metrics: { score: 1200 } }]);

      // Act
      const response = await syncMarks(server, 'merge', [{ metrics: { score: 1200 } }]);

      // Assert
      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        gameId: 'merge',
        bests: [{ levelId: null, metrics: { score: 1200 } }],
        improved: [],
      });
    });

    it('should_answer_422_when_a_merge_mark_names_a_level', async () => {
      // Arrange
      const server = app.getHttpServer();

      // Act
      const response = await syncMarks(server, 'merge', [
        { levelId: 'level-1', metrics: { score: 10 } },
      ]);

      // Assert
      expect(response.status).toBe(422);
      expect(response.body).toMatchObject({ code: 'GAME_HAS_NO_LEVELS' });
    });

    it('should_keep_merge_and_lines_apart_when_the_player_syncs_both', async () => {
      // Arrange
      const server = app.getHttpServer();
      await syncMarks(server, 'lines', [{ metrics: { score: 900 } }]);
      await syncMarks(server, 'merge', [{ metrics: { score: 50 } }]);

      // Act
      const lines = await readProgress(server, 'lines');
      const merge = await readProgress(server, 'merge');

      // Assert
      expect(lines.body).toMatchObject({ bests: [{ metrics: { score: 900 } }] });
      expect(merge.body).toMatchObject({ bests: [{ metrics: { score: 50 } }] });
    });
  });

  describe('Hexa Fit (stars per level)', () => {
    it('should_restore_each_level_best_and_the_overall_when_the_player_reads_after_syncs', async () => {
      // Arrange: fit-01 improves on time with equal stars; fit-02 gets a worse mark that is ignored.
      const server = app.getHttpServer();
      await syncMarks(server, 'fit', [
        { levelId: 'fit-01', metrics: { stars: 2, elapsedMs: 40000 } },
        { levelId: 'fit-02', metrics: { stars: 3 } },
      ]);
      await syncMarks(server, 'fit', [
        { levelId: 'fit-01', metrics: { stars: 2, elapsedMs: 30000 } },
        { levelId: 'fit-02', metrics: { stars: 1, elapsedMs: 5000 } },
      ]);

      // Act
      const response = await readProgress(server, 'fit');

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

    it('should_report_the_level_and_the_overall_as_improved_when_a_level_gets_more_stars', async () => {
      // Arrange
      const server = app.getHttpServer();
      await syncMarks(server, 'fit', [{ levelId: 'fit-01', metrics: { stars: 1 } }]);

      // Act
      const response = await syncMarks(server, 'fit', [
        { levelId: 'fit-01', metrics: { stars: 3 } },
      ]);

      // Assert
      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({ improved: ['fit-01', null] });
    });

    it('should_report_no_improvement_when_the_same_fit_marks_are_synced_again', async () => {
      // Arrange
      const server = app.getHttpServer();
      const marks = [{ levelId: 'fit-01', metrics: { stars: 2, elapsedMs: 30000 } }];
      await syncMarks(server, 'fit', marks);

      // Act
      const response = await syncMarks(server, 'fit', marks);

      // Assert
      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({ improved: [] });
    });

    it('should_answer_422_when_a_fit_mark_has_no_level', async () => {
      // Arrange: the overall mark of Fit is computed by the server, never sent.
      const server = app.getHttpServer();

      // Act
      const response = await syncMarks(server, 'fit', [{ metrics: { stars: 3 } }]);

      // Assert
      expect(response.status).toBe(422);
      expect(response.body).toMatchObject({ code: 'STAGE_NOT_SUPPORTED' });
    });

    it('should_answer_400_and_save_nothing_when_a_fit_mark_has_more_than_3_stars', async () => {
      // Arrange
      const server = app.getHttpServer();

      // Act
      const response = await syncMarks(server, 'fit', [
        { levelId: 'fit-01', metrics: { stars: 2 } },
        { levelId: 'fit-02', metrics: { stars: 4 } },
      ]);
      const saved = await readProgress(server, 'fit');

      // Assert
      expect(response.status).toBe(400);
      expect(response.body).toMatchObject({ code: 'INVALID_MARK' });
      expect(saved.body).toMatchObject({ bests: [] });
    });
  });
});
