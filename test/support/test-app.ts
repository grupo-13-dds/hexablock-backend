import 'reflect-metadata';

import type { Server } from 'node:http';

import type { INestApplication } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { ThrottlerModule } from '@nestjs/throttler';

import { AuthorizationUseCaseDecorator } from '../../src/application/aspects/authorization.use-case-decorator.js';
import { LoginUseCase } from '../../src/application/identity/login.use-case.js';
import { RegisterPlayerUseCase } from '../../src/application/identity/register-player.use-case.js';
import { GetLeaderboardUseCase } from '../../src/application/leaderboard/get-leaderboard.use-case.js';
import { ListLevelsUseCase } from '../../src/application/levels/list-levels.use-case.js';
import { UpsertLevelUseCase } from '../../src/application/levels/upsert-level.use-case.js';
import { GetProgressUseCase } from '../../src/application/progress/get-progress.use-case.js';
import { SyncProgressUseCase } from '../../src/application/progress/sync-progress.use-case.js';
import type { Actor } from '../../src/application/shared/actor.js';
import { ActorGuard } from '../../src/interface-adapters/http/actor.guard.js';
import { ErrorResponseFilter } from '../../src/interface-adapters/http/error-response.filter.js';
import {
  AUTH_RATE_LIMIT,
  AuthController,
} from '../../src/interface-adapters/identity/auth.controller.js';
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
  FakeTokenService,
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
import { GameCatalogMother } from './game-catalog-mother.js';

export interface TestAppOptions {
  /** The bests the leaderboard reads; the in-memory leaderboard does not read synced progress. */
  readonly bests?: readonly StoredBest[];
  /** Where the fake clock starts. */
  readonly now?: Date;
}

/**
 * The whole HTTP API for end-to-end tests: every controller, the guard and the error filter, over
 * the real use cases, the real games and in-memory ports. It is the only place that wires them, so
 * a new dependency changes this file and not every e2e test. The ports stay reachable, so a test can
 * check what was saved.
 */
export class TestApp {
  private constructor(
    private readonly app: INestApplication<Server>,
    readonly players: InMemoryPlayerRepository,
    readonly progresses: InMemoryProgressRepository,
    readonly levels: InMemoryLevelRepository,
    readonly tokens: FakeTokenService,
    readonly clock: FixedClock,
  ) {}

  static async start(options: TestAppOptions = {}): Promise<TestApp> {
    const players = new InMemoryPlayerRepository();
    const progresses = new InMemoryProgressRepository();
    const levels = new InMemoryLevelRepository();
    const tokens = new FakeTokenService();
    const clock = new FixedClock(options.now ?? new Date('2026-11-21T12:00:00Z'));
    const hasher = new FakePasswordHasher();
    const catalog = GameCatalogMother.registered();
    const moduleRef = await Test.createTestingModule({
      imports: [ThrottlerModule.forRoot([AUTH_RATE_LIMIT])],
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
          useValue: new GetLeaderboardUseCase(
            new InMemoryLeaderboardReader(options.bests ?? []),
            catalog,
          ),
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
    const app = moduleRef.createNestApplication<NestExpressApplication>();
    app.set('trust proxy', 1); // as in src/infrastructure/main.ts
    await app.init();
    return new TestApp(app, players, progresses, levels, tokens, clock);
  }

  get server(): Server {
    return this.app.getHttpServer();
  }

  /** The `Authorization` header of a session for `actor`. */
  sessionFor(actor: Actor): string {
    const token = `session-of-${actor.playerId().toString()}`;
    this.tokens.accept(token, actor);
    return `Bearer ${token}`;
  }

  async close(): Promise<void> {
    await this.app.close();
  }
}
