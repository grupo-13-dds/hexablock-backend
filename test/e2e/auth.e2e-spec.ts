import 'reflect-metadata';

import type { Server } from 'node:http';

import type { INestApplication } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { beforeEach, afterEach, describe, expect, it } from 'vitest';

import { LoginUseCase } from '../../src/application/identity/login.use-case.js';
import { RegisterPlayerUseCase } from '../../src/application/identity/register-player.use-case.js';
import { AuthController } from '../../src/interface-adapters/identity/auth.controller.js';
import { LOGIN, REGISTER_PLAYER } from '../../src/interface-adapters/identity/identity.tokens.js';
import { ErrorResponseFilter } from '../../src/interface-adapters/http/error-response.filter.js';
import {
  FakePasswordHasher,
  FakeTokenService,
  FixedClock,
  SequentialIdGenerator,
  SpyLogger,
} from '../fakes/fake-services.js';
import { InMemoryPlayerRepository } from '../fakes/in-memory-repositories.js';

const ANA = { email: 'ana@example.com', username: 'ana', password: 'secret-123' };

describe('POST /api/v1/auth', () => {
  let app: INestApplication<Server>;

  beforeEach(async () => {
    // Real use cases over in-memory ports: only HTTP is new here.
    const players = new InMemoryPlayerRepository();
    const hasher = new FakePasswordHasher();
    const tokens = new FakeTokenService();
    const clock = new FixedClock(new Date('2026-11-21T12:00:00Z'));
    const moduleRef = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        { provide: APP_FILTER, useValue: new ErrorResponseFilter(new SpyLogger()) },
        {
          provide: REGISTER_PLAYER,
          useValue: new RegisterPlayerUseCase(
            players,
            hasher,
            new SequentialIdGenerator(),
            tokens,
            clock,
          ),
        },
        { provide: LOGIN, useValue: new LoginUseCase(players, hasher, tokens, clock) },
      ],
    }).compile();
    app = moduleRef.createNestApplication<INestApplication<Server>>();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('should_answer_201_with_a_session_when_a_new_player_registers', async () => {
    // Arrange
    const server = app.getHttpServer();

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

  it('should_answer_409_when_the_email_is_already_registered', async () => {
    // Arrange
    const server = app.getHttpServer();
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
  });

  it('should_answer_400_when_a_field_is_not_text', async () => {
    // Arrange
    const server = app.getHttpServer();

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
  });

  it('should_answer_400_when_the_body_is_an_array', async () => {
    // Arrange
    const server = app.getHttpServer();

    // Act
    const response = await request(server).post('/api/v1/auth/register').send([ANA]);

    // Assert
    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({ code: 'INVALID_INPUT' });
  });

  it('should_answer_400_when_the_password_is_too_short', async () => {
    // Arrange
    const server = app.getHttpServer();

    // Act
    const response = await request(server)
      .post('/api/v1/auth/register')
      .send({ ...ANA, password: 'short' });

    // Assert
    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({ code: 'WEAK_PASSWORD' });
  });

  it('should_answer_200_with_a_session_when_the_password_is_right', async () => {
    // Arrange
    const server = app.getHttpServer();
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
    const server = app.getHttpServer();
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
