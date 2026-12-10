import type { Server } from 'node:http';

import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { ActorMother } from '../support/actor-mother.js';
import { TestApp } from '../support/test-app.js';

const ANA = { email: 'ana@example.com', username: 'ana', password: 'secret-123' };

describe('POST /api/v1/auth', () => {
  let testApp: TestApp;

  beforeEach(async () => {
    testApp = await TestApp.start();
  });

  afterEach(async () => {
    await testApp.close();
  });

  it('should_answer_201_with_a_session_when_a_new_player_registers', async () => {
    // Arrange
    const server = testApp.server;

    // Act
    const response = await request(server).post('/api/v1/auth/register').send(ANA);

    // Assert
    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      accessToken: 'token-for-player-1',
      expiresAt: '2026-11-21T13:00:00.000Z',
      player: { id: 'player-1', username: 'ana', role: 'PLAYER' },
    });
  });

  it('should_answer_409_and_save_nothing_more_when_the_email_is_already_registered', async () => {
    // Arrange
    const server = testApp.server;
    await request(server).post('/api/v1/auth/register').send(ANA);

    // Act
    const response = await request(server)
      .post('/api/v1/auth/register')
      .send({ ...ANA, username: 'ana2' });

    // Assert
    expect(response.status).toBe(409);
    expect(response.body).toEqual({
      code: 'EMAIL_ALREADY_REGISTERED',
      message: 'This email is already registered.',
    });
    expect(testApp.players.saveCount()).toBe(1);
  });

  it('should_answer_400_and_save_nothing_when_a_field_is_not_text', async () => {
    // Arrange
    const server = testApp.server;

    // Act
    const response = await request(server)
      .post('/api/v1/auth/register')
      .send({ ...ANA, email: 123 });

    // Assert
    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      code: 'INVALID_INPUT',
      message: 'Invalid input: "email" must be text.',
    });
    expect(testApp.players.saveCount()).toBe(0);
  });

  it('should_answer_400_and_save_nothing_when_the_body_is_an_array', async () => {
    // Arrange
    const server = testApp.server;

    // Act
    const response = await request(server).post('/api/v1/auth/register').send([ANA]);

    // Assert
    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({ code: 'INVALID_INPUT' });
    expect(testApp.players.saveCount()).toBe(0);
  });

  it('should_answer_400_and_save_nothing_when_the_password_is_too_short', async () => {
    // Arrange
    const server = testApp.server;

    // Act
    const response = await request(server)
      .post('/api/v1/auth/register')
      .send({ ...ANA, password: 'short' });

    // Assert
    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({ code: 'WEAK_PASSWORD' });
    expect(testApp.players.saveCount()).toBe(0);
  });

  it('should_answer_200_with_a_session_when_the_password_is_right', async () => {
    // Arrange
    const server = testApp.server;
    await request(server).post('/api/v1/auth/register').send(ANA);

    // Act
    const response = await request(server)
      .post('/api/v1/auth/login')
      .send({ email: ANA.email, password: ANA.password });

    // Assert
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      accessToken: 'token-for-player-1',
      player: { id: 'player-1', username: 'ana', role: 'PLAYER' },
    });
  });

  it('should_answer_401_when_the_password_is_wrong', async () => {
    // Arrange
    const server = testApp.server;
    await request(server).post('/api/v1/auth/register').send(ANA);

    // Act
    const response = await request(server)
      .post('/api/v1/auth/login')
      .send({ email: ANA.email, password: 'wrong-password' });

    // Assert
    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      code: 'INVALID_CREDENTIALS',
      message: 'The email or the password is wrong.',
    });
  });

  it('should_answer_429_when_login_is_called_more_than_ten_times_in_a_minute', async () => {
    // Arrange
    const server = testApp.server;
    await tryLogins(server, 10); // the limit; register is counted apart

    // Act
    const response = await request(server).post('/api/v1/auth/login').send(ANA);

    // Assert
    expect(response.status).toBe(429);
    expect(response.body).toEqual({
      code: 'TOO_MANY_REQUESTS',
      message: 'Too many requests. Wait a minute and try again.',
    });
  });

  it('should_not_limit_progress_sync_when_login_was_limited', async () => {
    // Arrange
    const server = testApp.server;
    await tryLogins(server, 11); // the 11th answered 429
    const session = testApp.sessionFor(ActorMother.player());

    // Act
    const response = await request(server)
      .post('/api/v1/games/lines/progress/sync')
      .set('Authorization', session)
      .send({ marks: [{ metrics: { score: 900 } }] });

    // Assert
    expect(response.status).toBe(200);
  });

  it('should_limit_each_player_apart_when_they_come_through_the_same_proxy', async () => {
    // Arrange
    const server = testApp.server;
    await request(server).post('/api/v1/auth/register').send(ANA);
    for (let call = 0; call < 11; call++) {
      await logInFrom(server, { 'CF-Connecting-IP': '203.0.113.10' });
    }

    // Act
    const response = await logInFrom(server, { 'CF-Connecting-IP': '203.0.113.20' });

    // Assert
    expect(response.status).toBe(200);
  });

  it('should_keep_the_limit_when_x_forwarded_for_is_forged', async () => {
    // Arrange
    const server = testApp.server;
    await request(server).post('/api/v1/auth/register').send(ANA);
    for (let call = 0; call < 10; call++) {
      await logInFrom(server, {
        'CF-Connecting-IP': '203.0.113.10',
        'X-Forwarded-For': `198.51.100.${String(call)}`,
      });
    }

    // Act
    const response = await logInFrom(server, {
      'CF-Connecting-IP': '203.0.113.10',
      'X-Forwarded-For': '198.51.100.99',
    });

    // Assert
    expect(response.status).toBe(429);
  });

  it('should_keep_the_limit_when_x_forwarded_for_is_forged_without_the_client_ip_header', async () => {
    // Arrange
    const server = testApp.server;
    await request(server).post('/api/v1/auth/register').send(ANA);
    for (let call = 0; call < 10; call++) {
      await logInFrom(server, { 'X-Forwarded-For': `198.51.100.${String(call)}` });
    }

    // Act
    const response = await logInFrom(server, { 'X-Forwarded-For': '198.51.100.99' });

    // Assert
    expect(response.status).toBe(429);
  });

  it('should_count_the_connection_when_the_client_ip_header_is_empty', async () => {
    // Arrange
    const server = testApp.server;
    await request(server).post('/api/v1/auth/register').send(ANA);
    for (let call = 0; call < 10; call++) {
      await logInFrom(server, { 'CF-Connecting-IP': '' });
    }

    // Act
    const response = await logInFrom(server, {});

    // Assert
    expect(response.status).toBe(429);
  });

  /** Logs ANA in with `headers`, as the proxies in front of the API would send them. */
  function logInFrom(server: Server, headers: Record<string, string>): request.Test {
    return request(server).post('/api/v1/auth/login').set(headers).send(ANA);
  }

  /** Registers ANA, then logs in `times` times, one call after the other. */
  async function tryLogins(server: Server, times: number): Promise<void> {
    await request(server).post('/api/v1/auth/register').send(ANA);
    for (let call = 0; call < times; call++) {
      await request(server).post('/api/v1/auth/login').send(ANA);
    }
  }
});
