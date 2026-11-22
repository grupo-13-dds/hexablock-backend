import { describe, expect, it } from 'vitest';

import { AuthorizationUseCaseDecorator } from '../../../../src/application/aspects/authorization.use-case-decorator.js';
import { LoggingUseCaseDecorator } from '../../../../src/application/aspects/logging.use-case-decorator.js';
import { Actor } from '../../../../src/application/shared/actor.js';
import {
  ForbiddenError,
  NotAuthenticatedError,
} from '../../../../src/application/shared/application-error.js';
import type { IActorRequest } from '../../../../src/application/shared/i-actor-request.js';
import type { IUseCase } from '../../../../src/application/shared/i-use-case.js';
import { UnknownGameError } from '../../../../src/domain/variants/game-catalog.js';
import { GameId } from '../../../../src/domain/shared/game-id.js';
import { PlayerId } from '../../../../src/domain/shared/player-id.js';
import { FixedClock, SpyLogger } from '../../../fakes/fake-services.js';

const PLAYER = Actor.player(PlayerId.of('player-1'), 'PLAYER');
const ADMIN = Actor.player(PlayerId.of('admin-1'), 'ADMIN');

/** A use case that counts its calls, takes 25 ms on the fake clock and can be told to fail. */
class CountingUseCase implements IUseCase<IActorRequest, string> {
  calls = 0;

  constructor(
    private readonly clock: FixedClock,
    private readonly failure: Error | null = null,
  ) {}

  execute(): Promise<string> {
    this.calls += 1;
    this.clock.advance(25);
    if (this.failure !== null) return Promise.reject(this.failure);
    return Promise.resolve('done');
  }
}

describe('AuthorizationUseCaseDecorator', () => {
  it('should_throw_not_authenticated_when_actor_is_anonymous', async () => {
    // Arrange
    const inner = new CountingUseCase(new FixedClock(new Date('2026-11-21T10:00:00Z')));
    const aspect = new AuthorizationUseCaseDecorator(inner, 'PLAYER');

    // Act and Assert
    await expect(aspect.execute({ actor: Actor.anonymous() })).rejects.toThrow(
      NotAuthenticatedError,
    );
    expect(inner.calls).toBe(0);
  });

  it('should_not_call_inner_use_case_when_actor_lacks_required_role', async () => {
    // Arrange
    const inner = new CountingUseCase(new FixedClock(new Date('2026-11-21T10:00:00Z')));
    const aspect = new AuthorizationUseCaseDecorator(inner, 'ADMIN');

    // Act and Assert
    await expect(aspect.execute({ actor: PLAYER })).rejects.toThrow(ForbiddenError);
    expect(inner.calls).toBe(0);
  });

  it('should_call_inner_use_case_when_actor_has_required_role', async () => {
    // Arrange
    const inner = new CountingUseCase(new FixedClock(new Date('2026-11-21T10:00:00Z')));
    const aspect = new AuthorizationUseCaseDecorator(inner, 'ADMIN');

    // Act
    const output = await aspect.execute({ actor: ADMIN });

    // Assert
    expect(output).toBe('done');
    expect(inner.calls).toBe(1);
  });
});

describe('LoggingUseCaseDecorator', () => {
  it('should_log_name_and_duration_when_inner_use_case_succeeds', async () => {
    // Arrange
    const clock = new FixedClock(new Date('2026-11-21T10:00:00Z'));
    const logger = new SpyLogger();
    const aspect = new LoggingUseCaseDecorator(new CountingUseCase(clock), 'Sync', logger, clock);

    // Act
    await aspect.execute({ actor: PLAYER });

    // Assert
    expect(logger.entries).toEqual([
      { level: 'info', event: 'use-case.succeeded', fields: { useCase: 'Sync', durationMs: 25 } },
    ]);
  });

  it('should_warn_with_duration_and_code_when_inner_use_case_refuses', async () => {
    // Arrange
    const clock = new FixedClock(new Date('2026-11-21T10:00:00Z'));
    const logger = new SpyLogger();
    const failure = new UnknownGameError(GameId.of('chess'));
    const aspect = new LoggingUseCaseDecorator(
      new CountingUseCase(clock, failure),
      'Sync',
      logger,
      clock,
    );

    // Act and Assert
    await expect(aspect.execute({ actor: PLAYER })).rejects.toBe(failure);
    expect(logger.entries).toEqual([
      {
        level: 'warn',
        event: 'use-case.rejected',
        fields: { useCase: 'Sync', durationMs: 25, code: 'UNKNOWN_GAME' },
      },
    ]);
  });

  it('should_log_unexpected_code_when_inner_use_case_throws_a_plain_error', async () => {
    // Arrange
    const clock = new FixedClock(new Date('2026-11-21T10:00:00Z'));
    const logger = new SpyLogger();
    const aspect = new LoggingUseCaseDecorator(
      new CountingUseCase(clock, new Error('disk full')),
      'Sync',
      logger,
      clock,
    );

    // Act and Assert
    await expect(aspect.execute({ actor: PLAYER })).rejects.toThrow('disk full');
    expect(logger.entries[0]).toMatchObject({ level: 'error', fields: { code: 'UNEXPECTED' } });
  });

  it('should_log_rejected_attempts_when_logging_wraps_authorization', async () => {
    // Arrange: logging outside, so it also records the requests that authorization refuses.
    const clock = new FixedClock(new Date('2026-11-21T10:00:00Z'));
    const logger = new SpyLogger();
    const inner = new CountingUseCase(clock);
    const chain = new LoggingUseCaseDecorator(
      new AuthorizationUseCaseDecorator(inner, 'ADMIN'),
      'UpsertLevel',
      logger,
      clock,
    );

    // Act and Assert
    await expect(chain.execute({ actor: PLAYER })).rejects.toThrow(ForbiddenError);
    expect(inner.calls).toBe(0);
    expect(logger.entries[0]?.fields).toMatchObject({ useCase: 'UpsertLevel', code: 'FORBIDDEN' });
  });
});
