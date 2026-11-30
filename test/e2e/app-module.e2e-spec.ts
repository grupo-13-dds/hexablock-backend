import 'reflect-metadata';

import type { Server } from 'node:http';

import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { Actor } from '../../src/application/shared/actor.js';
import { PlayerId } from '../../src/domain/shared/player-id.js';
import { AppModule } from '../../src/infrastructure/app.module.js';
import { JwtTokenService } from '../../src/infrastructure/security/jwt-token-service.js';
import { TEST_CONFIG } from './test-config.js';

// The real composition root. Every request here but the last is refused before any use case reads
// the database, so no PostgreSQL is needed. The last one relies on TEST_CONFIG's URL being
// unreachable. The full flow over a real database is in test/db/app.db-spec.ts.
describe('AppModule wiring', () => {
  let app: INestApplication<Server>;
  const playerToken = new JwtTokenService(TEST_CONFIG.jwtSecret).issue(
    Actor.player(PlayerId.of('p-1'), 'PLAYER'),
    new Date(),
  ).value;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule.register(TEST_CONFIG)],
    }).compile();
    app = moduleRef.createNestApplication<INestApplication<Server>>();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('should_answer_401_when_progress_is_asked_without_a_session', async () => {
    // Act
    const response = await request(app.getHttpServer()).get('/api/v1/games/lines/progress');

    // Assert
    expect(response.status).toBe(401);
    expect(response.body).toMatchObject({ code: 'NOT_AUTHENTICATED' });
  });

  it('should_answer_401_when_the_token_is_not_signed_with_the_secret', async () => {
    // Arrange
    const forged = new JwtTokenService('another-secret-that-is-long-enough-too').issue(
      Actor.player(PlayerId.of('p-1'), 'ADMIN'),
      new Date(),
    ).value;

    // Act
    const response = await request(app.getHttpServer())
      .get('/api/v1/games/lines/progress')
      .set('Authorization', `Bearer ${forged}`);

    // Assert
    expect(response.status).toBe(401);
  });

  it('should_answer_403_when_a_player_saves_a_level', async () => {
    // Act
    const response = await request(app.getHttpServer())
      .put('/api/v1/games/fit/levels/fit-1')
      .set('Authorization', `Bearer ${playerToken}`)
      .send({ order: 1, title: 'First steps', difficulty: 2, published: true, content: {} });

    // Assert
    expect(response.status).toBe(403);
    expect(response.body).toMatchObject({ code: 'FORBIDDEN' });
  });

  it('should_answer_404_when_the_game_does_not_exist', async () => {
    // Act
    const response = await request(app.getHttpServer()).get('/api/v1/games/chess/leaderboard');

    // Assert
    expect(response.status).toBe(404);
    expect(response.body).toMatchObject({ code: 'UNKNOWN_GAME' });
  });

  it('should_answer_400_when_the_registration_email_is_invalid', async () => {
    // Act
    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({ email: 'not-an-email', username: 'ana', password: 'secret-123' });

    // Assert
    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({ code: 'INVALID_EMAIL' });
  });

  it('should_answer_400_with_code_and_message_when_the_body_is_malformed_json', async () => {
    // Arrange
    const cutOffJson = '{"email": "ana@example.com",';

    // Act
    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .set('Content-Type', 'application/json')
      .send(cutOffJson);

    // Assert
    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      code: 'MALFORMED_REQUEST',
      message: 'The request could not be read.',
    });
  });

  it('should_answer_404_with_code_and_message_when_no_route_matches', async () => {
    // Arrange
    const unknownPath = '/api/v1/nowhere';

    // Act
    const response = await request(app.getHttpServer()).get(unknownPath);

    // Assert
    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      code: 'ROUTE_NOT_FOUND',
      message: 'No endpoint answers this method and path.',
    });
  });

  it('should_answer_500_without_internals_when_the_database_cannot_be_reached', async () => {
    // Arrange: the leaderboard needs no session, so its use case reaches the unreachable database.
    const publicPath = '/api/v1/games/lines/leaderboard';

    // Act
    const response = await request(app.getHttpServer()).get(publicPath);

    // Assert
    expect(response.status).toBe(500);
    expect(response.body).toEqual({
      code: 'INTERNAL_ERROR',
      message: 'Something went wrong on the server. Try again later.',
    });
    expect(response.text).not.toContain(TEST_CONFIG.databaseUrl);
  });
});
