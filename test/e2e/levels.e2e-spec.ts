import 'reflect-metadata';

import type { Server } from 'node:http';

import type { INestApplication } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { AuthorizationUseCaseDecorator } from '../../src/application/aspects/authorization.use-case-decorator.js';
import { ListLevelsUseCase } from '../../src/application/levels/list-levels.use-case.js';
import { UpsertLevelUseCase } from '../../src/application/levels/upsert-level.use-case.js';
import type { AccessToken, ITokenService } from '../../src/application/ports/i-token-service.js';
import { Actor } from '../../src/application/shared/actor.js';
import { PlayerId } from '../../src/domain/shared/player-id.js';
import { GameCatalog } from '../../src/domain/variants/game-catalog.js';
import { REGISTERED_VARIANTS } from '../../src/domain/variants/registered-variants.js';
import { ActorGuard } from '../../src/interface-adapters/http/actor.guard.js';
import { ErrorResponseFilter } from '../../src/interface-adapters/http/error-response.filter.js';
import { LevelsController } from '../../src/interface-adapters/levels/levels.controller.js';
import { LIST_LEVELS, UPSERT_LEVEL } from '../../src/interface-adapters/levels/levels.tokens.js';
import { FixedClock, SpyLogger } from '../fakes/fake-services.js';
import { InMemoryLevelRepository } from '../fakes/in-memory-repositories.js';
import { LevelMother } from '../support/level-mother.js';

const ADMIN = 'Bearer admin-token';
const PLAYER = 'Bearer player-token';
const LEVEL = {
  order: 1,
  title: 'First steps',
  difficulty: 2,
  published: true,
  content: LevelMother.fitContent(),
};

const tokens: ITokenService = {
  issue(): AccessToken {
    throw new Error('not used');
  },
  verify(token: string): Actor {
    if (token === 'admin-token') return Actor.player(PlayerId.of('admin-1'), 'ADMIN');
    if (token === 'player-token') return Actor.player(PlayerId.of('player-1'), 'PLAYER');
    throw new Error('bad signature');
  },
};

describe('/api/v1/games/:gameId/levels', () => {
  let app: INestApplication<Server>;

  beforeEach(async () => {
    // Real use cases and games; upserting is wrapped in the authorization aspect for admins.
    const levels = new InMemoryLevelRepository();
    const catalog = new GameCatalog(REGISTERED_VARIANTS);
    const clock = new FixedClock(new Date('2026-11-21T12:00:00Z'));
    const moduleRef = await Test.createTestingModule({
      controllers: [LevelsController],
      providers: [
        { provide: APP_FILTER, useValue: new ErrorResponseFilter(new SpyLogger()) },
        { provide: APP_GUARD, useFactory: (): ActorGuard => new ActorGuard(tokens, clock) },
        { provide: LIST_LEVELS, useValue: new ListLevelsUseCase(levels, catalog) },
        {
          provide: UPSERT_LEVEL,
          useValue: new AuthorizationUseCaseDecorator(
            new UpsertLevelUseCase(levels, catalog, clock),
            'ADMIN',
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

  it('should_answer_200_with_the_level_when_an_admin_puts_a_new_one', async () => {
    // Arrange
    const server = app.getHttpServer();

    // Act
    const response = await request(server)
      .put('/api/v1/games/fit/levels/fit-1')
      .set('Authorization', ADMIN)
      .send(LEVEL);

    // Assert
    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      gameId: 'fit',
      levelId: 'fit-1',
      order: 1,
      title: 'First steps',
      difficulty: 2,
      published: true,
      revision: 1,
      updatedAt: '2026-11-21T12:00:00.000Z',
      content: LevelMother.fitContent(),
    });
  });

  it('should_list_only_the_newer_levels_when_since_revision_is_sent', async () => {
    // Arrange
    const server = app.getHttpServer();
    const put = (id: string, order: number): request.Test =>
      request(server)
        .put(`/api/v1/games/fit/levels/${id}`)
        .set('Authorization', ADMIN)
        .send({ ...LEVEL, order });
    await put('fit-1', 1);
    await put('fit-2', 2);

    // Act
    const all = await request(server).get('/api/v1/games/fit/levels');
    const newer = await request(server).get('/api/v1/games/fit/levels?sinceRevision=1');

    // Assert
    expect(all.status).toBe(200);
    expect(all.body).toMatchObject({
      gameId: 'fit',
      latestRevision: 2,
      levels: [{ levelId: 'fit-1' }, { levelId: 'fit-2' }],
    });
    expect(newer.body).toMatchObject({ latestRevision: 2, levels: [{ levelId: 'fit-2' }] });
    expect(newer.body).toHaveProperty('levels.length', 1);
  });

  it('should_answer_403_when_a_player_puts_a_level', async () => {
    // Arrange
    const server = app.getHttpServer();

    // Act
    const response = await request(server)
      .put('/api/v1/games/fit/levels/fit-1')
      .set('Authorization', PLAYER)
      .send(LEVEL);

    // Assert
    expect(response.status).toBe(403);
    expect(response.body).toMatchObject({ code: 'FORBIDDEN' });
  });

  it('should_answer_401_when_nobody_is_logged_in_and_puts_a_level', async () => {
    // Arrange
    const server = app.getHttpServer();

    // Act
    const response = await request(server).put('/api/v1/games/fit/levels/fit-1').send(LEVEL);

    // Assert
    expect(response.status).toBe(401);
  });

  it('should_answer_400_when_a_new_level_leaves_a_gap_in_the_order', async () => {
    // Arrange
    const server = app.getHttpServer();

    // Act
    const response = await request(server)
      .put('/api/v1/games/fit/levels/fit-3')
      .set('Authorization', ADMIN)
      .send({ ...LEVEL, order: 3 });

    // Assert
    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({ code: 'LEVEL_ORDER_GAP' });
  });

  it('should_answer_400_with_code_and_message_when_fit_content_breaks_the_format', async () => {
    // Arrange
    const server = app.getHttpServer();
    const pieces = [[[0, 0]], [[0, 0]]];

    // Act
    const response = await request(server)
      .put('/api/v1/games/fit/levels/fit-1')
      .set('Authorization', ADMIN)
      .send({ ...LEVEL, content: { ...LevelMother.fitContent(), pieces } });
    const listed = await request(server).get('/api/v1/games/fit/levels');

    // Assert
    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      code: 'INVALID_LEVEL',
      message: 'Invalid level: the pieces cover 2 cells but the figure has 5.',
    });
    expect(listed.body).toMatchObject({ latestRevision: 0, levels: [] });
  });

  it('should_answer_422_when_the_game_has_no_levels', async () => {
    // Arrange
    const server = app.getHttpServer();

    // Act
    const response = await request(server).get('/api/v1/games/lines/levels');

    // Assert
    expect(response.status).toBe(422);
    expect(response.body).toMatchObject({ code: 'GAME_HAS_NO_LEVELS' });
  });

  it('should_answer_422_when_an_admin_puts_a_level_in_a_game_without_levels', async () => {
    // Arrange
    const server = app.getHttpServer();

    // Act
    const response = await request(server)
      .put('/api/v1/games/merge/levels/merge-1')
      .set('Authorization', ADMIN)
      .send(LEVEL);

    // Assert
    expect(response.status).toBe(422);
    expect(response.body).toMatchObject({ code: 'GAME_HAS_NO_LEVELS' });
  });
});
