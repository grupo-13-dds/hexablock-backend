import 'reflect-metadata';

import type { Server } from 'node:http';

import { Controller, Get } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import type { AccessToken, ITokenService } from '../../src/application/ports/i-token-service.js';
import { Actor } from '../../src/application/shared/actor.js';
import { ForbiddenError } from '../../src/application/shared/application-error.js';
import { PlayerId } from '../../src/domain/shared/player-id.js';
import { ActorGuard } from '../../src/interface-adapters/http/actor.guard.js';
import { ErrorResponseFilter } from '../../src/interface-adapters/http/error-response.filter.js';
import { RequestActor } from '../../src/interface-adapters/http/request-actor.decorator.js';
import { FixedClock, SpyLogger } from '../fakes/fake-services.js';

const tokens: ITokenService = {
  issue(): AccessToken {
    throw new Error('not used');
  },
  verify(token: string): Actor {
    if (token !== 'good-token') throw new Error('bad signature');
    return Actor.player(PlayerId.of('player-1'), 'PLAYER');
  },
};

/** Test-only endpoints: one echoes who is asking, one needs an admin. */
@Controller('probe')
class ProbeController {
  @Get('who')
  who(@RequestActor() actor: Actor): { authenticated: boolean } {
    return { authenticated: actor.isAuthenticated() };
  }

  @Get('admin')
  admin(@RequestActor() actor: Actor): { ok: true } {
    if (!actor.can('ADMIN')) throw new ForbiddenError('ADMIN');
    return { ok: true };
  }
}

describe('Actor over HTTP', () => {
  let app: INestApplication<Server>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [ProbeController],
      providers: [
        { provide: APP_FILTER, useValue: new ErrorResponseFilter(new SpyLogger()) },
        {
          provide: APP_GUARD,
          useFactory: (): ActorGuard =>
            new ActorGuard(tokens, new FixedClock(new Date('2026-11-21T12:00:00Z'))),
        },
      ],
    }).compile();
    app = moduleRef.createNestApplication<INestApplication<Server>>();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('should_reach_the_controller_as_anonymous_when_there_is_no_token', async () => {
    // Arrange
    const server = app.getHttpServer();

    // Act
    const response = await request(server).get('/probe/who');

    // Assert
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ authenticated: false });
  });

  it('should_reach_the_controller_as_the_player_when_the_token_is_valid', async () => {
    // Arrange
    const server = app.getHttpServer();

    // Act
    const response = await request(server)
      .get('/probe/who')
      .set('Authorization', 'Bearer good-token');

    // Assert
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ authenticated: true });
  });

  it('should_answer_401_with_code_and_message_when_the_token_is_invalid', async () => {
    // Arrange
    const server = app.getHttpServer();

    // Act
    const response = await request(server)
      .get('/probe/who')
      .set('Authorization', 'Bearer forged-token');

    // Assert
    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      code: 'NOT_AUTHENTICATED',
      message: 'This action needs a session.',
    });
  });

  it('should_answer_403_when_a_player_calls_an_admin_endpoint', async () => {
    // Arrange
    const server = app.getHttpServer();

    // Act
    const response = await request(server)
      .get('/probe/admin')
      .set('Authorization', 'Bearer good-token');

    // Assert
    expect(response.status).toBe(403);
    expect(response.body).toEqual({
      code: 'FORBIDDEN',
      message: 'This action needs the role ADMIN.',
    });
  });
});
