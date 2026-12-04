import { type DynamicModule, Module, type Provider } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { ThrottlerModule } from '@nestjs/throttler';

import { AuthorizationUseCaseDecorator } from '../application/aspects/authorization.use-case-decorator.js';
import { LoggingUseCaseDecorator } from '../application/aspects/logging.use-case-decorator.js';
import { RetryOnConflictUseCaseDecorator } from '../application/aspects/retry-on-conflict.use-case-decorator.js';
import { LoginUseCase } from '../application/identity/login.use-case.js';
import { RegisterPlayerUseCase } from '../application/identity/register-player.use-case.js';
import { GetLeaderboardUseCase } from '../application/leaderboard/get-leaderboard.use-case.js';
import { ListLevelsUseCase } from '../application/levels/list-levels.use-case.js';
import { UpsertLevelUseCase } from '../application/levels/upsert-level.use-case.js';
import type { IClock } from '../application/ports/i-clock.js';
import type { ILogger } from '../application/ports/i-logger.js';
import { GetProgressUseCase } from '../application/progress/get-progress.use-case.js';
import { SyncProgressUseCase } from '../application/progress/sync-progress.use-case.js';
import type { IUseCase } from '../application/shared/i-use-case.js';
import { GameCatalog } from '../domain/variants/game-catalog.js';
import { REGISTERED_VARIANTS } from '../domain/variants/registered-variants.js';
import { HealthController } from '../interface-adapters/health.controller.js';
import { ActorGuard } from '../interface-adapters/http/actor.guard.js';
import { ErrorResponseFilter } from '../interface-adapters/http/error-response.filter.js';
import { AUTH_RATE_LIMIT, AuthController } from '../interface-adapters/identity/auth.controller.js';
import { LOGIN, REGISTER_PLAYER } from '../interface-adapters/identity/identity.tokens.js';
import { LeaderboardController } from '../interface-adapters/leaderboard/leaderboard.controller.js';
import { GET_LEADERBOARD } from '../interface-adapters/leaderboard/leaderboard.tokens.js';
import { LevelsController } from '../interface-adapters/levels/levels.controller.js';
import { LIST_LEVELS, UPSERT_LEVEL } from '../interface-adapters/levels/levels.tokens.js';
import { PrismaLeaderboardReader } from '../interface-adapters/persistence/prisma-leaderboard.reader.js';
import { PrismaLevelRepository } from '../interface-adapters/persistence/prisma-level.repository.js';
import { PrismaPlayerRepository } from '../interface-adapters/persistence/prisma-player.repository.js';
import { PrismaProgressRepository } from '../interface-adapters/persistence/prisma-progress.repository.js';
import { ProgressController } from '../interface-adapters/progress/progress.controller.js';
import { GET_PROGRESS, SYNC_PROGRESS } from '../interface-adapters/progress/progress.tokens.js';
import type { AppConfig } from './config.js';
import { DatabaseConnection } from './persistence/database-connection.js';
import { createPrismaClient } from './persistence/prisma-client.js';
import { BcryptPasswordHasher } from './security/bcrypt-password-hasher.js';
import { JwtTokenService } from './security/jwt-token-service.js';
import { JsonLineLogger } from './system/json-line-logger.js';
import { SystemClock } from './system/system-clock.js';
import { UuidIdGenerator } from './system/uuid-id-generator.js';

/**
 * Composition root: the only place that wires the layers together. It builds each port's real
 * implementation once, wraps every use case in the logging aspect (and the authorization aspect
 * when it needs a session), and hands them to the controllers through their injection tokens.
 */
@Module({})
export class AppModule {
  static register(config: AppConfig): DynamicModule {
    const clock = new SystemClock();
    const logger = new JsonLineLogger();
    const tokens = new JwtTokenService(config.jwtSecret);
    const hasher = new BcryptPasswordHasher();
    const database = new DatabaseConnection(createPrismaClient(config.databaseUrl));
    const players = new PrismaPlayerRepository(database.client);
    const progresses = new PrismaProgressRepository(database.client);
    const levels = new PrismaLevelRepository(database.client);
    const catalog = new GameCatalog(REGISTERED_VARIANTS);

    const useCases: Provider[] = [
      logged(
        REGISTER_PLAYER,
        'RegisterPlayer',
        new RegisterPlayerUseCase(players, hasher, new UuidIdGenerator(), tokens, clock),
      ),
      logged(LOGIN, 'Login', new LoginUseCase(players, hasher, tokens, clock)),
      logged(
        GET_PROGRESS,
        'GetProgress',
        new AuthorizationUseCaseDecorator(new GetProgressUseCase(progresses, catalog), 'PLAYER'),
      ),
      logged(
        SYNC_PROGRESS,
        'SyncProgress',
        // Retried when another sync of the same player saved first; repeating a sync is safe.
        new RetryOnConflictUseCaseDecorator(
          new AuthorizationUseCaseDecorator(
            new SyncProgressUseCase(progresses, catalog, clock),
            'PLAYER',
          ),
        ),
      ),
      logged(
        GET_LEADERBOARD,
        'GetLeaderboard',
        new GetLeaderboardUseCase(new PrismaLeaderboardReader(database.client), catalog),
      ),
      logged(LIST_LEVELS, 'ListLevels', new ListLevelsUseCase(levels, catalog)),
      logged(
        UPSERT_LEVEL,
        'UpsertLevel',
        new AuthorizationUseCaseDecorator(new UpsertLevelUseCase(levels, catalog, clock), 'ADMIN'),
      ),
    ];

    return {
      module: AppModule,
      // Counts calls per IP in memory: right while one instance runs (see the README, Deployment).
      imports: [ThrottlerModule.forRoot([AUTH_RATE_LIMIT])],
      controllers: [
        HealthController,
        AuthController,
        ProgressController,
        LeaderboardController,
        LevelsController,
      ],
      providers: [
        { provide: APP_FILTER, useValue: new ErrorResponseFilter(logger) },
        { provide: APP_GUARD, useFactory: (): ActorGuard => new ActorGuard(tokens, clock) },
        { provide: DatabaseConnection, useValue: database },
        ...useCases,
      ],
    };

    /** The provider of `token`: `useCase` wrapped in the logging aspect, under the name `name`. */
    function logged<TInput, TOutput>(
      token: symbol,
      name: string,
      useCase: IUseCase<TInput, TOutput>,
    ): Provider {
      return { provide: token, useValue: withLogging(useCase, name, logger, clock) };
    }
  }
}

function withLogging<TInput, TOutput>(
  useCase: IUseCase<TInput, TOutput>,
  name: string,
  logger: ILogger,
  clock: IClock,
): IUseCase<TInput, TOutput> {
  return new LoggingUseCaseDecorator(useCase, name, logger, clock);
}
