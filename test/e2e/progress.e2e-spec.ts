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

  beforeEach(async () => {
    // Real use cases and the real games, wrapped in the authorization aspect, over in-memory ports.
    const progresses = new InMemoryProgressRepository();
    const catalog = new GameCatalog(REGISTERED_VARIANTS);
    const clock = new FixedClock(new Date('2026-11-21T12:00:00Z'));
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
});
