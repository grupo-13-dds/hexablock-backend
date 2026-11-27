import { describe, expect, it } from 'vitest';

import { LoggingUseCaseDecorator } from '../../../../src/application/aspects/logging.use-case-decorator.js';
import { RetryOnConflictUseCaseDecorator } from '../../../../src/application/aspects/retry-on-conflict.use-case-decorator.js';
import {
  ConcurrentUpdateError,
  NotAuthenticatedError,
} from '../../../../src/application/shared/application-error.js';
import type { IUseCase } from '../../../../src/application/shared/i-use-case.js';
import { FixedClock, SpyLogger } from '../../../fakes/fake-services.js';

/** Fails with the given errors, one per call, then answers 'done'. */
class FlakyUseCase implements IUseCase<string, string> {
  calls = 0;

  constructor(private readonly failures: readonly Error[]) {}

  execute(): Promise<string> {
    const failure = this.failures[this.calls];
    this.calls += 1;
    return failure === undefined ? Promise.resolve('done') : Promise.reject(failure);
  }
}

describe('RetryOnConflictUseCaseDecorator', () => {
  it('should_run_once_when_the_use_case_succeeds', async () => {
    // Arrange
    const inner = new FlakyUseCase([]);

    // Act
    const result = await new RetryOnConflictUseCaseDecorator(inner).execute('input');

    // Assert
    expect(result).toBe('done');
    expect(inner.calls).toBe(1);
  });

  it('should_run_again_when_another_save_came_first', async () => {
    // Arrange
    const inner = new FlakyUseCase([new ConcurrentUpdateError(), new ConcurrentUpdateError()]);

    // Act
    const result = await new RetryOnConflictUseCaseDecorator(inner).execute('input');

    // Assert
    expect(result).toBe('done');
    expect(inner.calls).toBe(3);
  });

  it('should_throw_the_conflict_when_every_attempt_loses', async () => {
    // Arrange
    const inner = new FlakyUseCase([
      new ConcurrentUpdateError(),
      new ConcurrentUpdateError(),
      new ConcurrentUpdateError(),
    ]);

    // Act + Assert
    await expect(
      new RetryOnConflictUseCaseDecorator(inner).execute('input'),
    ).rejects.toBeInstanceOf(ConcurrentUpdateError);
    expect(inner.calls).toBe(3);
  });

  it('should_not_retry_when_the_error_is_not_a_conflict', async () => {
    // Arrange
    const inner = new FlakyUseCase([new NotAuthenticatedError()]);

    // Act + Assert
    await expect(
      new RetryOnConflictUseCaseDecorator(inner).execute('input'),
    ).rejects.toBeInstanceOf(NotAuthenticatedError);
    expect(inner.calls).toBe(1);
  });

  it('should_log_one_success_when_logging_wraps_a_retry_that_recovers', async () => {
    // Arrange: logging outside retry, as app.module.ts wires it, so a recovered race is one request.
    // This test builds its own chain: it does not check the composition root itself.
    const clock = new FixedClock(new Date('2026-11-21T10:00:00Z'));
    const logger = new SpyLogger();
    const inner = new FlakyUseCase([new ConcurrentUpdateError()]);
    const chain = new LoggingUseCaseDecorator(
      new RetryOnConflictUseCaseDecorator(inner),
      'SyncProgress',
      logger,
      clock,
    );

    // Act
    const result = await chain.execute('input');

    // Assert
    expect(result).toBe('done');
    expect(inner.calls).toBe(2);
    expect(logger.entries).toHaveLength(1);
    expect(logger.entries[0]).toMatchObject({ level: 'info', fields: { useCase: 'SyncProgress' } });
  });
});
