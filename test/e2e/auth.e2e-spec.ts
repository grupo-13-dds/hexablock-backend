import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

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
});
