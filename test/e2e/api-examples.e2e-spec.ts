import 'reflect-metadata';

import { readdirSync } from 'node:fs';
import type { Server } from 'node:http';

import type { INestApplication } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import register from '../../docs/api-examples/01-register.json' with { type: 'json' };
import login from '../../docs/api-examples/02-login.json' with { type: 'json' };
import syncProgress from '../../docs/api-examples/03-sync-progress.json' with { type: 'json' };
import getProgress from '../../docs/api-examples/04-get-progress.json' with { type: 'json' };
import upsertLevel from '../../docs/api-examples/05-upsert-level.json' with { type: 'json' };
import listLevels from '../../docs/api-examples/06-list-levels.json' with { type: 'json' };
import leaderboard from '../../docs/api-examples/07-leaderboard.json' with { type: 'json' };
import levelLeaderboard from '../../docs/api-examples/08-level-leaderboard.json' with { type: 'json' };
import validation from '../../docs/api-examples/09-error-validation.json' with { type: 'json' };
import unauthenticated from '../../docs/api-examples/10-error-unauthenticated.json' with { type: 'json' };
import forbidden from '../../docs/api-examples/11-error-forbidden.json' with { type: 'json' };
import notFound from '../../docs/api-examples/12-error-not-found.json' with { type: 'json' };
import conflict from '../../docs/api-examples/13-error-conflict.json' with { type: 'json' };
import unsupported from '../../docs/api-examples/14-error-unsupported.json' with { type: 'json' };
import routeNotFound from '../../docs/api-examples/15-error-route-not-found.json' with { type: 'json' };
import { AuthorizationUseCaseDecorator } from '../../src/application/aspects/authorization.use-case-decorator.js';
import { LoginUseCase } from '../../src/application/identity/login.use-case.js';
import { RegisterPlayerUseCase } from '../../src/application/identity/register-player.use-case.js';
import { GetLeaderboardUseCase } from '../../src/application/leaderboard/get-leaderboard.use-case.js';
import { ListLevelsUseCase } from '../../src/application/levels/list-levels.use-case.js';
import { UpsertLevelUseCase } from '../../src/application/levels/upsert-level.use-case.js';
import type { AccessToken, ITokenService } from '../../src/application/ports/i-token-service.js';
import { GetProgressUseCase } from '../../src/application/progress/get-progress.use-case.js';
import { SyncProgressUseCase } from '../../src/application/progress/sync-progress.use-case.js';
import { Actor } from '../../src/application/shared/actor.js';
import type { JsonValue } from '../../src/domain/levels/json.js';
import { PlayerId } from '../../src/domain/shared/player-id.js';
import { GameCatalog } from '../../src/domain/variants/game-catalog.js';
import { REGISTERED_VARIANTS } from '../../src/domain/variants/registered-variants.js';
import { ActorGuard } from '../../src/interface-adapters/http/actor.guard.js';
import { ErrorResponseFilter } from '../../src/interface-adapters/http/error-response.filter.js';
import { AuthController } from '../../src/interface-adapters/identity/auth.controller.js';
import { LOGIN, REGISTER_PLAYER } from '../../src/interface-adapters/identity/identity.tokens.js';
import { LeaderboardController } from '../../src/interface-adapters/leaderboard/leaderboard.controller.js';
import { GET_LEADERBOARD } from '../../src/interface-adapters/leaderboard/leaderboard.tokens.js';
import { LevelsController } from '../../src/interface-adapters/levels/levels.controller.js';
import { LIST_LEVELS, UPSERT_LEVEL } from '../../src/interface-adapters/levels/levels.tokens.js';
import { ProgressController } from '../../src/interface-adapters/progress/progress.controller.js';
import {
  GET_PROGRESS,
  SYNC_PROGRESS,
} from '../../src/interface-adapters/progress/progress.tokens.js';
import {
  FakePasswordHasher,
  FixedClock,
  SequentialIdGenerator,
  SpyLogger,
} from '../fakes/fake-services.js';
import {
  InMemoryLeaderboardReader,
  InMemoryLevelRepository,
  InMemoryPlayerRepository,
  InMemoryProgressRepository,
  type StoredBest,
} from '../fakes/in-memory-repositories.js';

/** One file of docs/api-examples: a request and the exact response the API gives. */
interface IApiExample {
  readonly title: string;
  readonly request: {
    readonly method: string;
    readonly path: string;
    readonly headers?: Readonly<Record<string, string>>;
    readonly body?: JsonValue;
  };
  readonly response: { readonly status: number; readonly body: JsonValue };
}

/** In file order: each example runs on the state the ones before it left. */
const EXAMPLES: Readonly<Record<string, IApiExample>> = {
  '01-register': register,
  '02-login': login,
  '03-sync-progress': syncProgress,
  '04-get-progress': getProgress,
  '05-upsert-level': upsertLevel,
  '06-list-levels': listLevels,
  '07-leaderboard': leaderboard,
  '08-level-leaderboard': levelLeaderboard,
  '09-error-validation': validation,
  '10-error-unauthenticated': unauthenticated,
  '11-error-forbidden': forbidden,
  '12-error-not-found': notFound,
  '13-error-conflict': conflict,
  '14-error-unsupported': unsupported,
  '15-error-route-not-found': routeNotFound,
};

const NOW = new Date('2026-11-21T12:00:00Z');
const ONE_HOUR_MS = 3_600_000;
const SEEDED_AT = new Date('2026-11-20T18:00:00Z');

/** Tokens look like `token-for-<player id>`; `admin-token` is a fixed admin. */
const tokens: ITokenService = {
  issue(actor: Actor, now: Date): AccessToken {
    return {
      value: `token-for-${actor.playerId().toString()}`,
      expiresAt: new Date(now.getTime() + ONE_HOUR_MS),
    };
  },
  verify(token: string): Actor {
    if (token === 'admin-token') return Actor.player(PlayerId.of('admin-1'), 'ADMIN');
    if (token.startsWith('token-for-')) {
      return Actor.player(PlayerId.of(token.slice('token-for-'.length)), 'PLAYER');
    }
    throw new Error('bad signature');
  },
};

/** The in-memory leaderboard does not read the synced progress, so its rows are seeded. */
const SEEDED_BESTS: readonly StoredBest[] = [
  seeded('lines', null, 'player-1', 'ana', { score: 900 }),
  seeded('lines', null, 'player-2', 'ben', { score: 700 }),
  seeded('fit', 'fit-1', 'player-1', 'ana', { stars: 3, elapsedMs: 40000 }),
  seeded('fit', 'fit-1', 'player-2', 'ben', { stars: 2, elapsedMs: 55000 }),
];

function seeded(
  gameId: string,
  levelId: string | null,
  playerId: string,
  username: string,
  metrics: Readonly<Record<string, number>>,
): StoredBest {
  return { gameId, levelId, row: { playerId, username, metrics, achievedAt: SEEDED_AT } };
}

function send(server: Server, example: IApiExample): request.Test {
  const { method, path, headers, body } = example.request;
  let call: request.Test;
  if (method === 'GET') call = request(server).get(path);
  else if (method === 'POST') call = request(server).post(path);
  else if (method === 'PUT') call = request(server).put(path);
  else throw new Error(`Unsupported method ${method} in an example`);
  for (const [name, value] of Object.entries(headers ?? {})) call = call.set(name, value);
  return typeof body === 'object' && body !== null ? call.send(body) : call;
}

describe('docs/api-examples', () => {
  let app: INestApplication<Server>;

  beforeAll(async () => {
    // Every controller, wired like the composition root will be, over real use cases and in-memory ports.
    const players = new InMemoryPlayerRepository();
    const progresses = new InMemoryProgressRepository();
    const levels = new InMemoryLevelRepository();
    const hasher = new FakePasswordHasher();
    const catalog = new GameCatalog(REGISTERED_VARIANTS);
    const clock = new FixedClock(NOW);
    const moduleRef = await Test.createTestingModule({
      controllers: [AuthController, ProgressController, LeaderboardController, LevelsController],
      providers: [
        { provide: APP_FILTER, useValue: new ErrorResponseFilter(new SpyLogger()) },
        { provide: APP_GUARD, useFactory: (): ActorGuard => new ActorGuard(tokens, clock) },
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
        {
          provide: SYNC_PROGRESS,
          useValue: new AuthorizationUseCaseDecorator(
            new SyncProgressUseCase(progresses, catalog, clock),
            'PLAYER',
          ),
        },
        {
          provide: GET_PROGRESS,
          useValue: new AuthorizationUseCaseDecorator(
            new GetProgressUseCase(progresses, catalog),
            'PLAYER',
          ),
        },
        {
          provide: GET_LEADERBOARD,
          useValue: new GetLeaderboardUseCase(new InMemoryLeaderboardReader(SEEDED_BESTS), catalog),
        },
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

  afterAll(async () => {
    await app.close();
  });

  it('should_test_every_example_when_a_file_is_added_to_the_folder', () => {
    // Arrange
    const folder = new URL('../../docs/api-examples/', import.meta.url);

    // Act
    const files = readdirSync(folder).filter((file) => file.endsWith('.json'));

    // Assert
    expect(files.map((file) => file.replace(/\.json$/, '')).sort()).toEqual(
      Object.keys(EXAMPLES).sort(),
    );
  });

  it.each(Object.entries(EXAMPLES))(
    'should_answer_as_documented_when_running_%s',
    async (_name, example) => {
      // Arrange
      const server = app.getHttpServer();

      // Act
      const response = await send(server, example);

      // Assert
      expect(response.status).toBe(example.response.status);
      expect(response.body).toEqual(example.response.body);
    },
  );
});
